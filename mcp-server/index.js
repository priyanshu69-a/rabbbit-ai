require('dotenv').config();
const express = require('express');
const { tools, callTool } = require('./tools/inventoryTools');

const app = express();
app.use(express.json({ limit: '1mb' }));

function rpcError(id, code, message) {
  return { jsonrpc: '2.0', id, error: { code, message } };
}

app.post('/mcp', (req, res) => {
  const message = req.body;
  if (!message || message.jsonrpc !== '2.0' || !Object.hasOwn(message, 'method')) {
    return res.status(400).json(rpcError(message?.id ?? null, -32600, 'Invalid JSON-RPC request'));
  }
  const { id = null, method, params = {} } = message;
  if (method === 'notifications/initialized' || method === 'notifications/cancelled') return res.status(202).end();
  if (method === 'initialize') {
    return res.json({
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: params.protocolVersion || '2024-11-05',
        capabilities: { tools: {} },
        serverInfo: { name: 'agentic-inventory-mcp', version: '1.0.0' }
      }
    });
  }
  if (method === 'ping') return res.json({ jsonrpc: '2.0', id, result: {} });
  if (method === 'tools/list') return res.json({ jsonrpc: '2.0', id, result: { tools } });
  if (method === 'tools/call') {
    try {
      const result = callTool(params.name, params.arguments || {});
      return res.json({
        jsonrpc: '2.0',
        id,
        result: { content: [{ type: 'text', text: JSON.stringify(result) }], structuredContent: result, isError: false }
      });
    } catch (error) {
      return res.json({
        jsonrpc: '2.0',
        id,
        result: { content: [{ type: 'text', text: error.message }], isError: true }
      });
    }
  }
  return res.json(rpcError(id, -32601, `Method not found: ${method}`));
});

app.get('/health', (req, res) => res.json({ status: 'ok', name: 'agentic-inventory-mcp' }));
const port = Number(process.env.MCP_PORT) || 4000;
app.listen(port, '127.0.0.1', () => console.log(`Inventory MCP JSON-RPC server listening on http://localhost:${port}/mcp`));
