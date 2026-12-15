const fs = require('node:fs');
const path = require('node:path');
const { getProducts, saveProducts } = require('./db');
const { parseCsv } = require('./utils/csv');

const CSV_PATH = path.join(__dirname, '..', 'sample-data', 'sample_inventory.csv');

function normalizeProduct(row, index) {
  const product = {
    id: String(row.id || index + 1),
    sku: String(row.sku || '').trim(),
    name: String(row.name || '').trim(),
    category: String(row.category || '').trim(),
    price: Number(row.price),
    stock: Number(row.stock),
    reorder_level: Number(row.reorder_level)
  };
  if (!product.sku || !product.name || !product.category
      || !Number.isFinite(product.price) || product.price < 0
      || !Number.isInteger(product.stock) || product.stock < 0
      || !Number.isInteger(product.reorder_level) || product.reorder_level < 0) {
    throw new Error(`Invalid product data at CSV row ${index + 2}`);
  }
  return product;
}

function loadCsv() {
  return parseCsv(fs.readFileSync(CSV_PATH, 'utf8')).map(normalizeProduct);
}

function seedIfEmpty() {
  if (getProducts().length) return false;
  saveProducts(loadCsv());
  return true;
}

if (require.main === module) {
  saveProducts(loadCsv());
  console.log(`Seeded ${getProducts().length} products into backend/db.json`);
}

module.exports = { loadCsv, normalizeProduct, seedIfEmpty };
