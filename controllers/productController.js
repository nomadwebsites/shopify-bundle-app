const { Product } = require('../models');
const shopify = require('../config/shopify');

// Sync products from Shopify to our database
const syncProducts = async (req, res) => {
  try {
    const { shop } = req;
    const session = {
      shop: shop.shopDomain,
      accessToken: shop.accessToken
    };

    // Fetch products from Shopify
    const client = new shopify.clients.Rest({ session });
    const response = await client.get({
      path: 'products',
      query: { limit: 250 }
    });

    const shopifyProducts = response.body.products;
    
    // Process each product
    for (const shopifyProduct of shopifyProducts) {
      // Process each variant
      for (const variant of shopifyProduct.variants) {
        // Check if the product variant already exists in our database
        let product = await Product.findOne({ 
          shopifyId: variant.id.toString(),
          shopDomain: shop.shopDomain
        });
        
        if (product) {
          // Update existing product
          product.title = `${shopifyProduct.title} - ${variant.title}`;
          product.handle = shopifyProduct.handle;
          product.description = shopifyProduct.body_html;
          product.price = variant.price;
          product.inventoryQuantity = variant.inventory_quantity;
          product.updatedAt = new Date();
        } else {
          // Create new product
          product = new Product({
            shopifyId: variant.id.toString(),
            title: `${shopifyProduct.title} - ${variant.title}`,
            handle: shopifyProduct.handle,
            description: shopifyProduct.body_html,
            price: variant.price,
            inventoryQuantity: variant.inventory_quantity,
            shopDomain: shop.shopDomain
          });
        }
        
        await product.save();
      }
    }
    
    res.json({ message: 'Products synced successfully' });
  } catch (error) {
    console.error('Error syncing products:', error);
    res.status(500).json({ error: 'Failed to sync products' });
  }
};

// Get all products for a shop
const getProducts = async (req, res) => {
  try {
    const { shop } = req;
    
    const products = await Product.find({ shopDomain: shop.shopDomain });
    
    res.json(products);
  } catch (error) {
    console.error('Error fetching products:', error);
    res.status(500).json({ error: 'Failed to fetch products' });
  }
};

// Get a single product by ID
const getProductById = async (req, res) => {
  try {
    const { id } = req.params;
    const { shop } = req;
    
    const product = await Product.findOne({ 
      shopifyId: id, 
      shopDomain: shop.shopDomain 
    });
    
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }
    
    res.json(product);
  } catch (error) {
    console.error('Error fetching product:', error);
    res.status(500).json({ error: 'Failed to fetch product' });
  }
};

// Update product inventory in Shopify
const updateInventory = async (req, res) => {
  try {
    const { id } = req.params;
    const { shop } = req;
    const { quantity } = req.body;
    
    if (typeof quantity !== 'number') {
      return res.status(400).json({ error: 'Quantity must be a number' });
    }
    
    // Find the product in our database
    const product = await Product.findOne({ 
      shopifyId: id, 
      shopDomain: shop.shopDomain 
    });
    
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }
    
    // Update inventory in Shopify
    const session = {
      shop: shop.shopDomain,
      accessToken: shop.accessToken
    };
    
    const client = new shopify.clients.Rest({ session });
    
    // Get inventory item ID for the variant
    const variantResponse = await client.get({
      path: `variants/${id}`
    });
    
    const inventoryItemId = variantResponse.body.variant.inventory_item_id;
    
    // Get inventory levels for the inventory item
    const inventoryLevelsResponse = await client.get({
      path: `inventory_levels`,
      query: { inventory_item_ids: inventoryItemId }
    });
    
    const inventoryLevel = inventoryLevelsResponse.body.inventory_levels[0];
    
    if (!inventoryLevel) {
      return res.status(404).json({ error: 'Inventory level not found' });
    }
    
    // Update inventory level
    await client.post({
      path: `inventory_levels/set`,
      data: {
        inventory_item_id: inventoryItemId,
        location_id: inventoryLevel.location_id,
        available: quantity
      }
    });
    
    // Update our database
    product.inventoryQuantity = quantity;
    await product.save();
    
    res.json({ message: 'Inventory updated successfully', product });
  } catch (error) {
    console.error('Error updating inventory:', error);
    res.status(500).json({ error: 'Failed to update inventory' });
  }
};

module.exports = {
  syncProducts,
  getProducts,
  getProductById,
  updateInventory
};