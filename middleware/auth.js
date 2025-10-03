const { Shop } = require('../models');
const shopify = require('../config/shopify');

// Middleware to verify Shopify webhook requests
const verifyWebhook = async (req, res, next) => {
  try {
    const hmac = req.headers['x-shopify-hmac-sha256'];
    const topic = req.headers['x-shopify-topic'];
    const shop = req.headers['x-shopify-shop-domain'];
    
    if (!hmac || !topic || !shop) {
      return res.status(401).json({ error: 'Missing required headers' });
    }

    const valid = await shopify.webhooks.validate({
      rawBody: req.rawBody,
      hmac,
      secret: process.env.SHOPIFY_API_SECRET
    });

    if (!valid) {
      return res.status(401).json({ error: 'Invalid webhook signature' });
    }

    req.shopDomain = shop;
    next();
  } catch (error) {
    console.error('Webhook validation error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Middleware to verify Shopify app requests
const verifyShopifyRequest = async (req, res, next) => {
  try {
    const { shop } = req.query;
    
    if (!shop) {
      return res.status(400).json({ error: 'Shop parameter is required' });
    }

    // Check if the shop exists in our database
    const shopData = await Shop.findOne({ shopDomain: shop });
    
    if (!shopData || !shopData.isActive) {
      return res.status(401).json({ error: 'Shop not found or inactive' });
    }

    req.shop = shopData;
    next();
  } catch (error) {
    console.error('Auth error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = {
  verifyWebhook,
  verifyShopifyRequest
};