# Authentication and authorization

## Human users

`POST /api/auth/login` accepts a demo username and password and returns a signed JWT. Send it as `Authorization: Bearer <token>` for protected dashboard APIs. The token contains the username and role and expires according to `JWT_EXPIRES_IN`.

| Role | Permissions |
| --- | --- |
| Admin | Read, create, edit, delete, import, and run modifying prompts |
| Inventory Manager | Read inventory and change stock only |
| Analyst | Read inventory, exports, and dashboard summaries |

The demo credentials are `admin/admin123`, `manager/manager123`, and `analyst/analyst123`. They are intentionally simple and must be replaced with real user storage/password hashing before production use.

## Agents

Agent endpoints accept either `x-agent-api-key: <API_KEY>` or `Authorization: Bearer <API_KEY>`. `AGENT_SCOPES` is a comma-separated allowlist. The default local setup supports `inventory:read` and `inventory:write`; catalog reads and stock updates require their respective scopes. This single-key local demo does not issue distinct per-agent credentials.

Human JWT and agent API-key authentication are separate. Do not expose demo secrets or use this configuration for a public deployment.
