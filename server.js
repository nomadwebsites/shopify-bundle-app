require('dotenv').config();
const express = require('express');
const { shopifyApp } = require('@shopify/shopify-app-express');
const { restResources } = require('@shopify/shopify-api/rest/admin/2023-10');
const connectDB = require('./config/db');
const bundleRoutes = require('./routes/bundleRoutes');
const productRoutes = require('./routes/productRoutes');
const webhookRoutes = require('./routes/webhookRoutes');

// Connect to MongoDB
connectDB();

const PORT = parseInt(process.env.PORT || '8081', 10);
const HOST = process.env.HOST || 'http://localhost:8081';

// Create the app
const app = express();

// Shopify app middleware
const shopify = shopifyApp({
  api: {
    apiKey: process.env.SHOPIFY_API_KEY,
    apiSecretKey: process.env.SHOPIFY_API_SECRET,
    scopes: [
      'read_products', 
      'write_products', 
      'read_inventory', 
      'write_inventory',
      'read_orders',
      'write_orders'
    ],
    hostName: HOST.replace(/https?:\/\//, ''),
    isEmbeddedApp: true,
    restResources
  },
  auth: {
    path: '/api/auth',
    callbackPath: '/api/auth/callback',
  },
  webhooks: {
    path: '/api/webhooks',
  }
});

// Raw body parser for webhooks
app.use(express.json({
  verify: (req, res, buf) => {
    req.rawBody = buf;
  }
}));

// Set up API routes
app.use('/api/bundles', bundleRoutes);
app.use('/api/products', productRoutes);
app.use('/api/webhooks', webhookRoutes);

// Set up Shopify auth routes
app.use(shopify.auth.begin());
app.use(shopify.auth.callback());
app.use(shopify.redirectToShopifyOrAppRoot());

// Register webhooks
app.use(shopify.processWebhooks({ webhookHandlers: {
  ORDERS_CREATE: {
    deliveryMethod: shopify.DeliveryMethod.Http,
    callbackUrl: '/api/webhooks/orders/create',
  },
  ORDERS_CANCELLED: {
    deliveryMethod: shopify.DeliveryMethod.Http,
    callbackUrl: '/api/webhooks/orders/cancelled',
  },
  INVENTORY_LEVELS_UPDATE: {
    deliveryMethod: shopify.DeliveryMethod.Http,
    callbackUrl: '/api/webhooks/inventory_levels/update',
  }
}}));

// Start the server
app.listen(PORT, () => {
  console.log(`Server running on ${HOST}`);
});