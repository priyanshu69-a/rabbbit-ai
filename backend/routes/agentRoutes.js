const express = require('express');
const { catalog, updateStock } = require('../controllers/agentController');
const { authenticateAgent } = require('../middleware/agentAuthMiddleware');

const router = express.Router();
router.get('/catalog', authenticateAgent('inventory:read'), catalog);
router.post('/inventory/update', authenticateAgent('inventory:write'), updateStock);

module.exports = router;
