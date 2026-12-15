# Agentic E-Commerce Admin & Inventory

A runnable local D2C inventory dashboard with role-based access, CSV import/export, natural-language command examples, scoped agent APIs, and an MCP JSON-RPC service.

## Requirements and startup

Requires Node.js 18 or newer.

```sh
npm install
cp .env.example .env
npm start
```

`npm start` starts both services: the HTTP API/dashboard at `http://localhost:5000` and the MCP JSON-RPC endpoint at `http://localhost:4000/mcp`. The first run seeds the JSON database from `sample-data/sample_inventory.csv` if no products exist. Open the dashboard and sign in with one of the credentials below. To run MCP separately, use `npm run mcp`.

To explicitly reload the catalog from the sample CSV, run `npm run seed`. This replaces current inventory data. `backend/db.json` is created at runtime and is not committed.

## Demo credentials

| User | Password | Role |
| --- | --- | --- |
| `admin` | `admin123` | Admin |
| `manager` | `manager123` | Inventory Manager |
| `analyst` | `analyst123` | Analyst |
| `agent` | Value of `API_KEY` (`sk_agent_demo_key` by default) | Agent API key |

The demo human accounts and agent key are for local testing only. Configure a long random `JWT_SECRET` and a private `API_KEY` in `.env` before use beyond a local demo.

## API

Human routes require `Authorization: Bearer <JWT>` except login and health. Manager access to `PUT /api/inventory/:id` is restricted to the `stock` field. Analyst is read-only.

| Method and path | Access | Purpose |
| --- | --- | --- |
| `POST /api/auth/login` | Public | Issue human JWT |
| `GET /api/health` | Public | HTTP service health |
| `GET /api/inventory?search=...` | All roles | Read and filter catalog |
| `POST /api/inventory` | Admin | Create a product |
| `PUT /api/inventory/:id` | Admin; Manager stock-only | Update a product |
| `DELETE /api/inventory/:id` | Admin | Delete a product |
| `POST /api/inventory/upload` | Admin | Validate and replace catalog from multipart CSV `file` |
| `GET /api/inventory/export` | All roles | Download catalog CSV |
| `GET /api/prompt/dashboard` | All roles | Inventory totals, low-stock records, category aggregates |
| `POST /api/prompt/query` | All roles | Natural-language low-stock or category-summary query |
| `POST /api/prompt/execute` | Admin | Execute supported inventory prompt |
| `GET /api/agent/catalog` | Agent `inventory:read` | Clean JSON catalog |
| `POST /api/agent/inventory/update` | Agent `inventory:write` | Set stock or increment by delta |

Agent authentication accepts `x-agent-api-key: <API_KEY>` or `Authorization: Bearer <API_KEY>`. `AGENT_SCOPES` defaults to `inventory:read,inventory:write`. Example:

```sh
curl -H "x-agent-api-key: sk_agent_demo_key" http://localhost:5000/api/agent/catalog
curl -X POST -H "x-agent-api-key: sk_agent_demo_key" -H "Content-Type: application/json" \
  -d '{"sku":"NK-PEG-01","delta":5}' http://localhost:5000/api/agent/inventory/update
```

Prompt examples:

- `Add 50 stock to SKU NK-PEG-01`
- `Set price of Nike Pegasus 41 to 120`
- `Delete out of stock items`
- `Add product SKU | Name | Category | Price | Stock | Reorder level`
- Dashboard questions: `Show low stock products`, `Summarize inventory by category`

Prompt execution deliberately supports a small, explicit grammar; unsupported wording is returned as an error rather than interpreted as arbitrary SQL or code.

## MCP

`npm run mcp` starts a JSON-RPC HTTP MCP endpoint at `http://localhost:4000/mcp`. It supports `initialize`, `ping`, `tools/list`, and `tools/call`, with tools `list_inventory`, `update_stock`, and `get_low_stock_alerts`. Tool calls read/write the same JSON catalog as the REST API.

Example list tools request:

```sh
curl -X POST http://localhost:4000/mcp -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```

See `mcp-server/mcp.json` for the local endpoint descriptor and `docs/architecture.md` for a component diagram.

## Development

```sh
npm test
npm run seed
```

The file-backed JSON store is intended for local demos. For production, use a transactional database, persistent user accounts with strong password hashing, per-agent credentials, rate limiting, TLS, audit logs, and strict deployment secrets.
# rabbbit-ai
