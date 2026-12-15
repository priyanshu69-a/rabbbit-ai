const test = require('node:test');
const assert = require('node:assert/strict');
const { parseCsv, toCsv } = require('../utils/csv');
const { callTool } = require('../../mcp-server/tools/inventoryTools');

test('CSV parser handles quoted commas, escaped quotes, and CRLF', () => {
  const rows = parseCsv('sku,name,category,price,stock,reorder_level\r\nA-1,"Shoe, ""Blue""",Footwear,20,3,2\r\n');
  assert.equal(rows[0].name, 'Shoe, "Blue"');
  assert.equal(rows[0].stock, '3');
});

test('CSV parser rejects malformed rows and unclosed quotes', () => {
  assert.throws(() => parseCsv('sku,name\nA-1'));
  assert.throws(() => parseCsv('sku,name\nA-1,"broken'));
});

test('CSV exporter quotes fields containing commas', () => {
  const csv = toCsv([{ id: '1', sku: 'A', name: 'Shoe, blue', category: 'Footwear', price: 20, stock: 3, reorder_level: 2 }]);
  assert.match(csv, /"Shoe, blue"/);
});

test('MCP tool definitions expose the required inventory operations', () => {
  const names = ['list_inventory', 'update_stock', 'get_low_stock_alerts'];
  for (const name of names) {
    assert.ok(require('../../mcp-server/tools/inventoryTools').tools.some((tool) => tool.name === name));
  }
  assert.throws(() => callTool('not_a_tool'));
});
