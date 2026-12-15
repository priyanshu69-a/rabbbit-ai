const { getProducts, saveProducts } = require('../db');
const { publicProduct } = require('./inventoryController');

function catalog(req, res) {
  res.json({ products: getProducts().map(publicProduct) });
}

function updateStock(req, res) {
  const sku = String(req.body?.sku || '').trim();
  const hasDelta = Number.isInteger(req.body?.delta);
  const hasStock = Number.isInteger(req.body?.stock);
  if (!sku || hasDelta === hasStock || (hasDelta && req.body.delta === 0)
      || (hasStock && req.body.stock < 0) || (hasDelta && req.body.delta < 0)) {
    return res.status(400).json({ error: 'Provide sku and exactly one of a positive delta or non-negative stock value' });
  }
  const products = getProducts();
  const product = products.find((item) => item.sku.toLowerCase() === sku.toLowerCase());
  if (!product) return res.status(404).json({ error: `SKU ${sku} was not found` });
  const nextStock = hasDelta ? product.stock + req.body.delta : req.body.stock;
  if (!Number.isSafeInteger(nextStock) || nextStock < 0) {
    return res.status(400).json({ error: 'Updated stock must be a non-negative safe integer' });
  }
  product.stock = nextStock;
  saveProducts(products);
  return res.json({ product: publicProduct(product) });
}

module.exports = { catalog, updateStock };
