const express = require('express');
const { execute, dashboard, queryDashboard } = require('../controllers/promptController');
const { authenticateHuman } = require('../middleware/authMiddleware');
const { requirePermission } = require('../middleware/rbacMiddleware');

const router = express.Router();
router.use(authenticateHuman);
router.get('/dashboard', requirePermission('inventory:read'), dashboard);
router.post('/query', requirePermission('inventory:read'), queryDashboard);
router.post('/execute', requirePermission('prompt:execute'), execute);

module.exports = router;
