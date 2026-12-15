# Architecture

```mermaid
flowchart LR
  Browser[Admin dashboard] -->|JWT / REST| API[Express API :5000]
  API --> Auth[Human auth + role permissions]
  API --> Data[(backend/db.json)]
  API --> Prompt[Prompt parser + dashboard aggregates]
  Agent[AI agent] -->|API key + scopes / JSON| AgentAPI[/api/agent]
  AgentAPI --> Data
  MCP[MCP client] -->|JSON-RPC / HTTP :4000/mcp| Tools[MCP inventory tools]
  Tools --> Data
  Seed[CSV seed/import] --> Data
```

The demo stores catalog data in a JSON file for zero-configuration local use. Admin and agent interfaces share the same validated product records. `npm start` launches the dashboard/API and MCP JSON-RPC endpoint together; `npm run mcp` can launch MCP by itself.
