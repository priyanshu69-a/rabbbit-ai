# Catalog setup prompt

Use the following as a reusable checklist for a new D2C catalog:

> Set up an e-commerce administration and inventory workspace for **[brand]** using **[brand URL]** and the supplied product catalog **[CSV file]**. Treat the URL as reference material, not as permission to scrape restricted content. Map the source fields to SKU, product name, category, price, stock, and reorder level; report missing or ambiguous values before import. Validate unique SKUs, non-negative prices and stock, and integer reorder levels. Preserve the source catalog and produce a reviewable CSV mapping. Configure human roles (Admin, Inventory Manager, Analyst), protect every modifying operation, and expose documented JSON agent endpoints for scoped catalog reads and stock updates. Add MCP tools for listing inventory, updating stock, and low-stock alerts. Provide a local run guide, seeded test records, example API calls, and tests for validation and authorization. Never place production credentials in source code.

For this demo, replace the sample rows in `sample-data/sample_inventory.csv`, run `npm run seed`, then start the admin API and MCP service separately. Importing a CSV through the dashboard replaces the current catalog after validating all rows.
