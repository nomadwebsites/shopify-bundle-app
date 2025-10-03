const express = require('express');
const router = express.Router();
const { verifyShopifyRequest } = require('../middleware/auth');
const bundleController = require('../controllers/bundleController');
const inventoryController = require('../controllers/inventoryController');

// Apply auth middleware to all routes
router.use(verifyShopifyRequest);

// Bundle routes
router.get('/', bundleController.getBundles);
router.get('/:id', bundleController.getBundleById);
router.post('/', bundleController.createBundle);
router.put('/:id', bundleController.updateBundle);
router.delete('/:id', bundleController.deleteBundle);

// Bundle inventory routes
router.get('/:id/inventory', inventoryController.calculateBundleInventory);
router.post('/:id/sync-inventory', inventoryController.syncBundleInventory);
router.get('/:id/inventory-history', inventoryController.getBundleInventoryHistory);
router.post('/sync-all', inventoryController.syncAllBundles);

module.exports = router;