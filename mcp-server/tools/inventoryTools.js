const { getProducts, saveProducts } = require('../../backend/db');

const tools = [
  {
    name: 'list_inventory',
    description: 'List inventory products, optionally filtered by category or search text.',
    inputSchema: {
      type: 'object',
      properties: {
        search: { type: 'string', description: 'Match product name, SKU, or category' },
        category: { type: 'string', description: 'Filter by exact category' }
      }
    }
  },
  {
    name: 'update_stock',
    description: 'Set a product stock count or adjust it by a positive delta.',
    inputSchema: {
      type: 'object',
      properties: {
        sku: { type: 'string' },
        stock: { type: 'integer', minimum: 0 },
        delta: { type: 'integer', minimum: 1 }
      },
      required: ['sku']
    }
  },
  {
    name: 'get_low_stock_alerts',
    description: 'Return products whose stock is at or below their reorder level.',
    inputSchema: { type: 'object', properties: {} }
  }
];

function callTool(name, args = {}) {
  const products = getProducts();
  if (name === 'list_inventory') {
    const search = String(args.search || '').toLowerCase();
    const category = String(args.category || '').toLowerCase();
    return products.filter((product) => (!search || [product.sku, product.name, product.category]
      .some((value) => value.toLowerCase().includes(search)))
      && (!category || product.category.toLowerCase() === category));
  }
  if (name === 'get_low_stock_alerts') {
    return products.filter((product) => product.stock <= product.reorder_level);
  }
  if (name === 'update_stock') {
    const hasStock = Number.isInteger(args.stock);
    const hasDelta = Number.isInteger(args.delta);
    if (!args.sku || hasStock === hasDelta || (hasStock && args.stock < 0) || (hasDelta && args.delta < 1)) {
      throw new Error('Provide sku and exactly one of non-negative stock or positive delta');
    }
    const product = products.find((item) => item.sku.toLowerCase() === String(args.sku).toLowerCase());
    if (!product) throw new Error(`SKU ${args.sku} was not found`);
    const nextStock = hasDelta ? product.stock + args.delta : args.stock;
    if (!Number.isSafeInteger(nextStock)) throw new Error('Updated stock must be a safe integer');
    product.stock = nextStock;
    saveProducts(products);
    return product;
  }
  throw new Error(`Unknown tool: ${name}`);
}

module.exports = { tools, callTool };
