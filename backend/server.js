require('dotenv').config();
const express = require('express');
const path = require('node:path');
const { seedIfEmpty } = require('./seed');
const authRoutes = require('./routes/authRoutes');
const inventoryRoutes = require('./routes/inventoryRoutes');
const promptRoutes = require('./routes/promptRoutes');
const agentRoutes = require('./routes/agentRoutes');

seedIfEmpty();
const app = express();
app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, '..', 'frontend')));
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', authRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/prompt', promptRoutes);
app.use('/api/agent', agentRoutes);
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error instanceof SyntaxError && error.status === 400 && 'body' in error) {
    return res.status(400).json({ error: 'Request body contains invalid JSON' });
  }
  if (error.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ error: 'CSV file exceeds 2 MB limit' });
  console.error(error);
  return res.status(error.status || 500).json({ error: error.status ? error.message : 'Internal server error' });
});

const port = Number(process.env.PORT) || 5000;
app.listen(port, '127.0.0.1', () => console.log(`Admin API and UI listening on http://localhost:${port}`));
