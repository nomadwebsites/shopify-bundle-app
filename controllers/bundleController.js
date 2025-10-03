const { Bundle, Product } = require('../models');

// Get all bundles for a shop
const getBundles = async (req, res) => {
  try {
    const { shop } = req;
    
    const bundles = await Bundle.find({ shopDomain: shop.shopDomain })
      .populate('mainProduct')
      .populate('components.product');
    
    res.json(bundles);
  } catch (error) {
    console.error('Error fetching bundles:', error);
    res.status(500).json({ error: 'Failed to fetch bundles' });
  }
};

// Get a single bundle by ID
const getBundleById = async (req, res) => {
  try {
    const { id } = req.params;
    const { shop } = req;
    
    const bundle = await Bundle.findOne({ 
      _id: id, 
      shopDomain: shop.shopDomain 
    })
      .populate('mainProduct')
      .populate('components.product');
    
    if (!bundle) {
      return res.status(404).json({ error: 'Bundle not found' });
    }
    
    res.json(bundle);
  } catch (error) {
    console.error('Error fetching bundle:', error);
    res.status(500).json({ error: 'Failed to fetch bundle' });
  }
};

// Create a new bundle
const createBundle = async (req, res) => {
  try {
    const { shop } = req;
    const { mainProductId, components } = req.body;
    
    if (!mainProductId || !components || !Array.isArray(components) || components.length === 0) {
      return res.status(400).json({ error: 'Invalid bundle data' });
    }
    
    // Check if the main product exists
    const mainProduct = await Product.findOne({ 
      shopifyId: mainProductId, 
      shopDomain: shop.shopDomain 
    });
    
    if (!mainProduct) {
      return res.status(404).json({ error: 'Main product not found' });
    }
    
    // Check if a bundle already exists for this product
    const existingBundle = await Bundle.findOne({ 
      mainProduct: mainProduct._id,
      shopDomain: shop.shopDomain
    });
    
    if (existingBundle) {
      return res.status(400).json({ error: 'A bundle already exists for this product' });
    }
    
    // Validate and find all component products
    const componentProducts = [];
    for (const component of components) {
      if (!component.productId || !component.quantity || component.quantity < 1) {
        return res.status(400).json({ error: 'Invalid component data' });
      }
      
      const product = await Product.findOne({ 
        shopifyId: component.productId, 
        shopDomain: shop.shopDomain 
      });
      
      if (!product) {
        return res.status(404).json({ error: `Component product ${component.productId} not found` });
      }
      
      componentProducts.push({
        product: product._id,
        quantity: component.quantity
      });
    }
    
    // Create the bundle
    const bundle = new Bundle({
      mainProduct: mainProduct._id,
      components: componentProducts,
      shopDomain: shop.shopDomain
    });
    
    await bundle.save();
    
    // Update the main product to use bundle_app inventory management
    mainProduct.inventoryManagement = 'bundle_app';
    await mainProduct.save();
    
    res.status(201).json(bundle);
  } catch (error) {
    console.error('Error creating bundle:', error);
    res.status(500).json({ error: 'Failed to create bundle' });
  }
};

// Update an existing bundle
const updateBundle = async (req, res) => {
  try {
    const { id } = req.params;
    const { shop } = req;
    const { components, active } = req.body;
    
    const bundle = await Bundle.findOne({ 
      _id: id, 
      shopDomain: shop.shopDomain 
    });
    
    if (!bundle) {
      return res.status(404).json({ error: 'Bundle not found' });
    }
    
    // Update components if provided
    if (components && Array.isArray(components) && components.length > 0) {
      // Validate and find all component products
      const componentProducts = [];
      for (const component of components) {
        if (!component.productId || !component.quantity || component.quantity < 1) {
          return res.status(400).json({ error: 'Invalid component data' });
        }
        
        const product = await Product.findOne({ 
          shopifyId: component.productId, 
          shopDomain: shop.shopDomain 
        });
        
        if (!product) {
          return res.status(404).json({ error: `Component product ${component.productId} not found` });
        }
        
        componentProducts.push({
          product: product._id,
          quantity: component.quantity
        });
      }
      
      bundle.components = componentProducts;
    }
    
    // Update active status if provided
    if (typeof active === 'boolean') {
      bundle.active = active;
    }
    
    await bundle.save();
    
    res.json(bundle);
  } catch (error) {
    console.error('Error updating bundle:', error);
    res.status(500).json({ error: 'Failed to update bundle' });
  }
};

// Delete a bundle
const deleteBundle = async (req, res) => {
  try {
    const { id } = req.params;
    const { shop } = req;
    
    const bundle = await Bundle.findOne({ 
      _id: id, 
      shopDomain: shop.shopDomain 
    });
    
    if (!bundle) {
      return res.status(404).json({ error: 'Bundle not found' });
    }
    
    // Get the main product and update its inventory management
    const mainProduct = await Product.findById(bundle.mainProduct);
    if (mainProduct) {
      mainProduct.inventoryManagement = 'shopify';
      await mainProduct.save();
    }
    
    await bundle.remove();
    
    res.json({ message: 'Bundle deleted successfully' });
  } catch (error) {
    console.error('Error deleting bundle:', error);
    res.status(500).json({ error: 'Failed to delete bundle' });
  }
};

module.exports = {
  getBundles,
  getBundleById,
  createBundle,
  updateBundle,
  deleteBundle
};