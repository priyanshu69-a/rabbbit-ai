const { getProducts, saveProducts } = require('../db');
const { normalizeProduct } = require('../seed');
const { parseCsv, toCsv } = require('../utils/csv');

function publicProduct(product) {
  return {
    id: product.id,
    sku: product.sku,
    name: product.name,
    category: product.category,
    price: product.price,
    stock: product.stock,
    reorder_level: product.reorder_level
  };
}

function validateProduct(product, index = 0) {
  try {
    return normalizeProduct(product, index);
  } catch (error) {
    const validationError = new Error(error.message);
    validationError.status = 400;
    throw validationError;
  }
}

function list(req, res) {
  let products = getProducts();
  const search = String(req.query.search || '').toLowerCase();
  if (search) {
    products = products.filter((product) => [product.sku, product.name, product.category]
      .some((value) => value.toLowerCase().includes(search)));
  }
  res.json(products.map(publicProduct));
}

function create(req, res) {
  const products = getProducts();
  const product = validateProduct({ ...req.body, id: req.body?.id || String(Date.now()) }, products.length);
  if (products.some((item) => item.id === product.id || item.sku.toLowerCase() === product.sku.toLowerCase())) {
    return res.status(409).json({ error: 'A product with this id or SKU already exists' });
  }
  products.push(product);
  saveProducts(products);
  return res.status(201).json(publicProduct(product));
}

function update(req, res) {
  const products = getProducts();
  const index = products.findIndex((product) => product.id === req.params.id);
  if (index < 0) return res.status(404).json({ error: 'Product not found' });
  const changes = req.body || {};
  if (req.user.role === 'Inventory Manager'
      && Object.keys(changes).some((key) => key !== 'stock')) {
    return res.status(403).json({ error: 'Inventory Managers may only edit stock' });
  }
  const candidate = validateProduct({ ...products[index], ...changes, id: products[index].id }, index);
  if (products.some((product, productIndex) => productIndex !== index
      && product.sku.toLowerCase() === candidate.sku.toLowerCase())) {
    return res.status(409).json({ error: 'SKU already exists' });
  }
  products[index] = candidate;
  saveProducts(products);
  return res.json(publicProduct(candidate));
}

function remove(req, res) {
  const products = getProducts();
  const remaining = products.filter((product) => product.id !== req.params.id);
  if (remaining.length === products.length) return res.status(404).json({ error: 'Product not found' });
  saveProducts(remaining);
  return res.status(204).end();
}

function upload(req, res) {
  if (!req.file) return res.status(400).json({ error: 'Upload a CSV file using the file field' });
  let imported;
  try {
    imported = parseCsv(req.file.buffer.toString('utf8')).map(validateProduct);
    if (!imported.length) throw new Error('CSV contains no product rows');
    const seenIds = new Set();
    const seenSkus = new Set();
    for (const product of imported) {
      if (seenIds.has(product.id) || seenSkus.has(product.sku.toLowerCase())) {
        throw new Error(`Duplicate product id or SKU in uploaded file: ${product.sku}`);
      }
      seenIds.add(product.id);
      seenSkus.add(product.sku.toLowerCase());
    }
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
  saveProducts(imported);
  return res.json({ imported: imported.length, products: imported.map(publicProduct) });
}

function exportCsv(req, res) {
  res.type('text/csv').attachment('inventory.csv').send(toCsv(getProducts()));
}

module.exports = { list, create, update, remove, upload, exportCsv, publicProduct, validateProduct };
