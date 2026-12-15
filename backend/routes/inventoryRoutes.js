const express = require('express');
const multer = require('multer');
const controller = require('../controllers/inventoryController');
const { authenticateHuman } = require('../middleware/authMiddleware');
const { requirePermission } = require('../middleware/rbacMiddleware');

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024 } });
router.use(authenticateHuman);
router.get('/', requirePermission('inventory:read'), controller.list);
router.get('/export', requirePermission('inventory:read'), controller.exportCsv);
router.post('/upload', requirePermission('inventory:write'), upload.single('file'), controller.upload);
router.post('/', requirePermission('inventory:write'), controller.create);
router.put('/:id', requirePermission('inventory:stock:write'), controller.update);
router.delete('/:id', requirePermission('inventory:delete'), controller.remove);

module.exports = router;
