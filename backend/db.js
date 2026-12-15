const fs = require('node:fs');
const path = require('node:path');

const DB_PATH = path.join(__dirname, 'db.json');

function readDatabase() {
  try {
    const data = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
    if (!Array.isArray(data.products)) throw new Error('Database products must be an array');
    return { products: data.products };
  } catch (error) {
    if (error.code === 'ENOENT') return { products: [] };
    throw error;
  }
}

function writeDatabase(database) {
  const temporaryPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(temporaryPath, `${JSON.stringify(database, null, 2)}\n`, { mode: 0o600 });
  fs.renameSync(temporaryPath, DB_PATH);
}

function getProducts() {
  return readDatabase().products;
}

function saveProducts(products) {
  writeDatabase({ products });
}

module.exports = { DB_PATH, getProducts, saveProducts, readDatabase };
