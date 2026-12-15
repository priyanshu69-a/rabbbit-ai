const { getProducts, saveProducts } = require('../db');
const { publicProduct, validateProduct } = require('./inventoryController');

function execute(req, res) {
  const prompt = String(req.body?.prompt || '').trim();
  if (!prompt) return res.status(400).json({ error: 'Prompt is required' });
  const products = getProducts();
  let match;

  match = prompt.match(/^(?:add|increase|raise)\s+(\d+)\s+(?:units?\s+of\s+)?stock\s+(?:to|for)\s+(?:sku\s+)?([A-Za-z0-9_-]+)$/i);
  if (match) {
    const product = products.find((item) => item.sku.toLowerCase() === match[2].toLowerCase());
    if (!product) return res.status(404).json({ error: `SKU ${match[2]} was not found` });
    product.stock += Number(match[1]);
    saveProducts(products);
    return res.json({ action: 'stock_increased', product: publicProduct(product) });
  }

  match = prompt.match(/^(?:set|change|update)\s+price\s+(?:of\s+)?(.+?)\s+to\s+\$?(\d+(?:\.\d{1,2})?)$/i);
  if (match) {
    const product = products.find((item) => item.name.toLowerCase() === match[1].trim().toLowerCase()
      || item.sku.toLowerCase() === match[1].trim().toLowerCase());
    if (!product) return res.status(404).json({ error: `Product ${match[1].trim()} was not found` });
    product.price = Number(match[2]);
    saveProducts(products);
    return res.json({ action: 'price_updated', product: publicProduct(product) });
  }

  if (/^delete\s+(?:all\s+)?out[- ]of[- ]stock(?:\s+items|\s+products)?$/i.test(prompt)) {
    const remaining = products.filter((product) => product.stock > 0);
    const deleted = products.length - remaining.length;
    saveProducts(remaining);
    return res.json({ action: 'out_of_stock_deleted', deleted });
  }

  match = prompt.match(/^add\s+product\s+(.+)$/i);
  if (match) {
    const fields = match[1].split('|').map((value) => value.trim());
    if (fields.length !== 6) {
      return res.status(400).json({ error: 'Use: Add product SKU | Name | Category | Price | Stock | Reorder level' });
    }
    let product;
    try {
      product = validateProduct({
        id: String(Date.now()), sku: fields[0], name: fields[1], category: fields[2],
        price: fields[3], stock: fields[4], reorder_level: fields[5]
      }, products.length);
    } catch (error) {
      return res.status(400).json({ error: error.message });
    }
    if (products.some((item) => item.sku.toLowerCase() === product.sku.toLowerCase())) {
      return res.status(409).json({ error: `SKU ${product.sku} already exists` });
    }
    products.push(product);
    saveProducts(products);
    return res.status(201).json({ action: 'product_added', product: publicProduct(product) });
  }

  return res.status(400).json({
    error: 'Unsupported prompt',
    supported: [
      'Add 50 stock to SKU NK-PEG-01',
      'Set price of Nike Pegasus 41 to 120',
      'Delete out of stock items',
      'Add product SKU | Name | Category | Price | Stock | Reorder level'
    ]
  });
}

function dashboard(req, res) {
  const products = getProducts();
  const byCategory = {};
  for (const product of products) {
    byCategory[product.category] ||= { category: product.category, products: 0, stock: 0, value: 0 };
    byCategory[product.category].products += 1;
    byCategory[product.category].stock += product.stock;
    byCategory[product.category].value += product.price * product.stock;
  }
  const lowStock = products.filter((product) => product.stock <= product.reorder_level);
  res.json({
    totalProducts: products.length,
    totalUnits: products.reduce((sum, product) => sum + product.stock, 0),
    inventoryValue: products.reduce((sum, product) => sum + product.price * product.stock, 0),
    lowStockCount: lowStock.length,
    lowStock: lowStock.map(publicProduct),
    byCategory: Object.values(byCategory)
  });
}

function queryDashboard(req, res) {
  const prompt = String(req.body?.prompt || '').trim();
  if (/^show\s+(?:the\s+)?low[- ]stock(?:\s+products|\s+items)?$/i.test(prompt)) {
    const products = getProducts();
    const lowStock = products.filter((product) => product.stock <= product.reorder_level);
    return res.json({
      query: 'low_stock',
      count: lowStock.length,
      products: lowStock.map(publicProduct)
    });
  }
  if (/^(?:summarize|summary)\s+(?:the\s+)?(?:inventory|stock)\s+by\s+(?:category|categories)$/i.test(prompt)) {
    const products = getProducts();
    const byCategory = {};
    for (const product of products) {
      byCategory[product.category] ||= { category: product.category, products: 0, stock: 0, value: 0 };
      byCategory[product.category].products += 1;
      byCategory[product.category].stock += product.stock;
      byCategory[product.category].value += product.price * product.stock;
    }
    return res.json({ query: 'category_summary', categories: Object.values(byCategory) });
  }
  return res.status(400).json({
    error: 'Unsupported dashboard query',
    supported: ['Show low stock products', 'Summarize inventory by category']
  });
}

module.exports = { execute, dashboard, queryDashboard };
