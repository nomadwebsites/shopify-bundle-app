const express = require('express');
const router = express.Router();
const { verifyShopifyRequest } = require('../middleware/auth');
const productController = require('../controllers/productController');

// Apply auth middleware to all routes
router.use(verifyShopifyRequest);

// Product routes
router.get('/', productController.getProducts);
router.get('/:id', productController.getProductById);
router.post('/sync', productController.syncProducts);
router.put('/:id/inventory', productController.updateInventory);

module.exports = router;