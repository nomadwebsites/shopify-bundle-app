const express = require('express');
const router = express.Router();
const { verifyWebhook } = require('../middleware/auth');
const inventoryController = require('../controllers/inventoryController');

// Order webhooks
router.post('/orders/create', verifyWebhook, inventoryController.processOrderCreation);
router.post('/orders/cancelled', verifyWebhook, inventoryController.processOrderCancellation);

// Inventory webhooks
router.post('/inventory_levels/update', verifyWebhook, inventoryController.processInventoryUpdate);

module.exports = router;