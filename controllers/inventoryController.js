const { Product, Bundle, InventoryChange } = require('../models');
const shopify = require('../config/shopify');

// Process order creation webhook to update bundle component inventory
const processOrderCreation = async (req, res) => {
  try {
    const { shopDomain } = req;
    const order = req.body;
    
    // Find the shop
    const Shop = require('../models/Shop');
    const shop = await Shop.findOne({ shopDomain });
    
    if (!shop) {
      console.error(`Shop not found: ${shopDomain}`);
      return res.status(200).end(); // Return 200 to acknowledge webhook
    }
    
    console.log(`Processing order #${order.order_number} for shop ${shopDomain}`);
    
    // Process each line item in the order
    for (const lineItem of order.line_items) {
      const variantId = lineItem.variant_id.toString();
      const quantity = lineItem.quantity;
      
      console.log(`Processing line item: ${lineItem.name}, variant ID: ${variantId}, quantity: ${quantity}`);
      
      // Find the product in our database
      const product = await Product.findOne({ 
        shopifyId: variantId,
        shopDomain
      });
      
      if (!product) {
        console.log(`Product not found for variant ID: ${variantId}`);
        continue;
      }
      
      // Check if this product is a bundle main product
      const bundle = await Bundle.findOne({ 
        mainProduct: product._id,
        active: true,
        shopDomain
      }).populate('components.product');
      
      if (!bundle) {
        console.log(`No active bundle found for product: ${product.title}`);
        continue;
      }
      
      console.log(`Found bundle for product ${product.title} with ${bundle.components.length} components`);
      
      // Update inventory for each component product
      for (const component of bundle.components) {
        const componentProduct = component.product;
        const componentQuantity = component.quantity * quantity;
        
        console.log(`Updating inventory for component ${componentProduct.title}, reducing by ${componentQuantity}`);
        
        // Calculate new inventory level
        const previousQuantity = componentProduct.inventoryQuantity;
        const newQuantity = Math.max(0, previousQuantity - componentQuantity);
        
        console.log(`${componentProduct.title}: ${previousQuantity} -> ${newQuantity}`);
        
        // Update component product inventory in our database
        componentProduct.inventoryQuantity = newQuantity;
        await componentProduct.save();
        
        // Update inventory in Shopify
        const session = {
          shop: shopDomain,
          accessToken: shop.accessToken
        };
        
        const client = new shopify.clients.Rest({ session });
        
        try {
          // Get inventory item ID for the variant
          const variantResponse = await client.get({
            path: `variants/${componentProduct.shopifyId}`
          });
          
          const inventoryItemId = variantResponse.body.variant.inventory_item_id;
          
          // Get inventory levels for the inventory item
          const inventoryLevelsResponse = await client.get({
            path: `inventory_levels`,
            query: { inventory_item_ids: inventoryItemId }
          });
          
          const inventoryLevel = inventoryLevelsResponse.body.inventory_levels[0];
          
          if (inventoryLevel) {
            console.log(`Updating Shopify inventory for ${componentProduct.title} to ${newQuantity}`);
            
            // Update inventory level in Shopify
            await client.post({
              path: `inventory_levels/set`,
              data: {
                inventory_item_id: inventoryItemId,
                location_id: inventoryLevel.location_id,
                available: newQuantity
              }
            });
          } else {
            console.log(`No inventory level found for ${componentProduct.title}`);
          }
        } catch (error) {
          console.error(`Error updating Shopify inventory for ${componentProduct.title}:`, error);
        }
        
        // Record inventory change
        const inventoryChange = new InventoryChange({
          product: componentProduct._id,
          bundle: bundle._id,
          orderId: order.id.toString(),
          quantityChange: -componentQuantity,
          previousQuantity,
          newQuantity,
          shopDomain
        });
        
        await inventoryChange.save();
        console.log(`Recorded inventory change for ${componentProduct.title}`);
      }
      
      // After updating all components, sync the bundle inventory
      await syncBundleInventoryInternal(bundle._id, shop);
    }
    
    console.log(`Finished processing order #${order.order_number}`);
    res.status(200).end(); // Return 200 to acknowledge webhook
  } catch (error) {
    console.error('Error processing order creation:', error);
    res.status(200).end(); // Return 200 to acknowledge webhook even on error
  }
};

// Process order cancellation webhook to restore bundle component inventory
const processOrderCancellation = async (req, res) => {
  try {
    const { shopDomain } = req;
    const order = req.body;
    
    // Find the shop
    const Shop = require('../models/Shop');
    const shop = await Shop.findOne({ shopDomain });
    
    if (!shop) {
      console.error(`Shop not found: ${shopDomain}`);
      return res.status(200).end(); // Return 200 to acknowledge webhook
    }
    
    console.log(`Processing order cancellation #${order.order_number} for shop ${shopDomain}`);
    
    // Find inventory changes for this order
    const inventoryChanges = await InventoryChange.find({
      orderId: order.id.toString(),
      shopDomain
    }).populate('product bundle');
    
    if (inventoryChanges.length === 0) {
      console.log(`No inventory changes found for order #${order.order_number}`);
      return res.status(200).end();
    }
    
    console.log(`Found ${inventoryChanges.length} inventory changes to revert`);
    
    // Group inventory changes by bundle
    const bundleChanges = {};
    
    for (const change of inventoryChanges) {
      if (!change.bundle) continue;
      
      const bundleId = change.bundle._id.toString();
      if (!bundleChanges[bundleId]) {
        bundleChanges[bundleId] = {
          bundle: change.bundle,
          changes: []
        };
      }
      
      bundleChanges[bundleId].changes.push(change);
    }
    
    // Process each bundle's inventory changes
    for (const bundleId in bundleChanges) {
      const { bundle, changes } = bundleChanges[bundleId];
      
      console.log(`Reverting changes for bundle ${bundle._id}`);
      
      // Revert each inventory change
      for (const change of changes) {
        const product = change.product;
        if (!product) continue;
        
        // The change was negative, so we add the absolute value back
        const quantityToAdd = Math.abs(change.quantityChange);
        
        console.log(`Restoring ${quantityToAdd} units to ${product.title}`);
        
        // Update product inventory in our database
        const currentQuantity = product.inventoryQuantity;
        const newQuantity = currentQuantity + quantityToAdd;
        
        product.inventoryQuantity = newQuantity;
        await product.save();
        
        // Update inventory in Shopify
        const session = {
          shop: shopDomain,
          accessToken: shop.accessToken
        };
        
        const client = new shopify.clients.Rest({ session });
        
        try {
          // Get inventory item ID for the variant
          const variantResponse = await client.get({
            path: `variants/${product.shopifyId}`
          });
          
          const inventoryItemId = variantResponse.body.variant.inventory_item_id;
          
          // Get inventory levels for the inventory item
          const inventoryLevelsResponse = await client.get({
            path: `inventory_levels`,
            query: { inventory_item_ids: inventoryItemId }
          });
          
          const inventoryLevel = inventoryLevelsResponse.body.inventory_levels[0];
          
          if (inventoryLevel) {
            console.log(`Updating Shopify inventory for ${product.title} to ${newQuantity}`);
            
            // Update inventory level in Shopify
            await client.post({
              path: `inventory_levels/set`,
              data: {
                inventory_item_id: inventoryItemId,
                location_id: inventoryLevel.location_id,
                available: newQuantity
              }
            });
          }
        } catch (error) {
          console.error(`Error updating Shopify inventory for ${product.title}:`, error);
        }
        
        // Record the inventory restoration
        const inventoryChange = new InventoryChange({
          product: product._id,
          bundle: bundle._id,
          orderId: order.id.toString(),
          quantityChange: quantityToAdd,
          previousQuantity: currentQuantity,
          newQuantity,
          shopDomain,
          reason: 'order_cancelled'
        });
        
        await inventoryChange.save();
      }
      
      // After restoring all components, sync the bundle inventory
      await syncBundleInventoryInternal(bundle._id, shop);
    }
    
    console.log(`Finished processing order cancellation #${order.order_number}`);
    res.status(200).end();
  } catch (error) {
    console.error('Error processing order cancellation:', error);
    res.status(200).end(); // Return 200 to acknowledge webhook even on error
  }
};

// Process inventory update webhook
const processInventoryUpdate = async (req, res) => {
  try {
    const { shopDomain } = req;
    const inventoryLevel = req.body;
    
    // Find the shop
    const Shop = require('../models/Shop');
    const shop = await Shop.findOne({ shopDomain });
    
    if (!shop) {
      console.error(`Shop not found: ${shopDomain}`);
      return res.status(200).end(); // Return 200 to acknowledge webhook
    }
    
    console.log(`Processing inventory update for shop ${shopDomain}`);
    
    // Get the inventory item ID
    const inventoryItemId = inventoryLevel.inventory_item_id;
    
    // Find the variant with this inventory item ID
    const session = {
      shop: shopDomain,
      accessToken: shop.accessToken
    };
    
    const client = new shopify.clients.Rest({ session });
    
    // Find the variant with this inventory item
    const inventoryItemResponse = await client.get({
      path: `inventory_items/${inventoryItemId}`
    });
    
    const variantId = inventoryItemResponse.body.inventory_item.variant_id;
    
    console.log(`Inventory update for variant ID: ${variantId}`);
    
    // Find the product in our database
    const product = await Product.findOne({ 
      shopifyId: variantId.toString(),
      shopDomain
    });
    
    if (!product) {
      console.log(`Product not found for variant ID: ${variantId}`);
      return res.status(200).end();
    }
    
    // Update our database with the new inventory quantity
    const previousQuantity = product.inventoryQuantity;
    const newQuantity = inventoryLevel.available;
    
    console.log(`Updating inventory for ${product.title}: ${previousQuantity} -> ${newQuantity}`);
    
    product.inventoryQuantity = newQuantity;
    await product.save();
    
    // Check if this product is a component in any bundles
    const bundles = await Bundle.find({
      'components.product': product._id,
      active: true,
      shopDomain
    });
    
    console.log(`Found ${bundles.length} bundles that use this product as a component`);
    
    // Sync inventory for each affected bundle
    for (const bundle of bundles) {
      await syncBundleInventoryInternal(bundle._id, shop);
    }
    
    res.status(200).end();
  } catch (error) {
    console.error('Error processing inventory update:', error);
    res.status(200).end(); // Return 200 to acknowledge webhook even on error
  }
};

// Calculate available inventory for a bundle
const calculateBundleInventory = async (req, res) => {
  try {
    const { id } = req.params;
    const { shop } = req;
    
    const bundle = await Bundle.findOne({ 
      _id: id, 
      shopDomain: shop.shopDomain 
    }).populate('components.product');
    
    if (!bundle) {
      return res.status(404).json({ error: 'Bundle not found' });
    }
    
    // Calculate how many complete bundles can be made based on component inventory
    let maxBundles = Infinity;
    
    for (const component of bundle.components) {
      const componentProduct = component.product;
      const componentQuantity = component.quantity;
      
      // Calculate how many bundles can be made with this component
      const bundlesFromComponent = Math.floor(componentProduct.inventoryQuantity / componentQuantity);
      
      // Update max bundles if this component is more limiting
      maxBundles = Math.min(maxBundles, bundlesFromComponent);
    }
    
    // Get the main product
    const mainProduct = await Product.findById(bundle.mainProduct);
    
    res.json({
      bundleId: bundle._id,
      mainProduct: mainProduct ? mainProduct.title : 'Unknown',
      availableQuantity: maxBundles,
      components: bundle.components.map(component => ({
        product: component.product.title,
        requiredQuantity: component.quantity,
        availableQuantity: component.product.inventoryQuantity,
        maxBundlesPossible: Math.floor(component.product.inventoryQuantity / component.quantity)
      }))
    });
  } catch (error) {
    console.error('Error calculating bundle inventory:', error);
    res.status(500).json({ error: 'Failed to calculate bundle inventory' });
  }
};

// Internal function to sync bundle inventory
const syncBundleInventoryInternal = async (bundleId, shop) => {
  try {
    const bundle = await Bundle.findOne({ 
      _id: bundleId,
      shopDomain: shop.shopDomain 
    }).populate('components.product');
    
    if (!bundle) {
      console.error(`Bundle not found: ${bundleId}`);
      return null;
    }
    
    // Calculate available bundle quantity
    let maxBundles = Infinity;
    
    for (const component of bundle.components) {
      const componentProduct = component.product;
      const componentQuantity = component.quantity;
      
      // Calculate how many bundles can be made with this component
      const bundlesFromComponent = Math.floor(componentProduct.inventoryQuantity / componentQuantity);
      
      // Update max bundles if this component is more limiting
      maxBundles = Math.min(maxBundles, bundlesFromComponent);
    }
    
    console.log(`Bundle ${bundleId} calculated available quantity: ${maxBundles}`);
    
    // Get the main product
    const mainProduct = await Product.findById(bundle.mainProduct);
    
    if (!mainProduct) {
      console.error(`Main product not found for bundle: ${bundleId}`);
      return null;
    }
    
    // Update main product inventory in our database
    mainProduct.inventoryQuantity = maxBundles;
    await mainProduct.save();
    
    // Update inventory in Shopify
    const session = {
      shop: shop.shopDomain,
      accessToken: shop.accessToken
    };
    
    const client = new shopify.clients.Rest({ session });
    
    // Get inventory item ID for the variant
    const variantResponse = await client.get({
      path: `variants/${mainProduct.shopifyId}`
    });
    
    const inventoryItemId = variantResponse.body.variant.inventory_item_id;
    
    // Get inventory levels for the inventory item
    const inventoryLevelsResponse = await client.get({
      path: `inventory_levels`,
      query: { inventory_item_ids: inventoryItemId }
    });
    
    const inventoryLevel = inventoryLevelsResponse.body.inventory_levels[0];
    
    if (!inventoryLevel) {
      console.error(`Inventory level not found for main product: ${mainProduct.title}`);
      return null;
    }
    
    console.log(`Updating Shopify inventory for bundle main product ${mainProduct.title} to ${maxBundles}`);
    
    // Update inventory level in Shopify
    await client.post({
      path: `inventory_levels/set`,
      data: {
        inventory_item_id: inventoryItemId,
        location_id: inventoryLevel.location_id,
        available: maxBundles
      }
    });
    
    return {
      bundleId: bundle._id,
      mainProduct: mainProduct.title,
      availableQuantity: maxBundles,
      components: bundle.components.map(component => ({
        product: component.product.title,
        requiredQuantity: component.quantity,
        availableQuantity: component.product.inventoryQuantity,
        maxBundlesPossible: Math.floor(component.product.inventoryQuantity / component.quantity)
      }))
    };
  } catch (error) {
    console.error(`Error in syncBundleInventoryInternal for bundle ${bundleId}:`, error);
    return null;
  }
};

// Sync bundle inventory with Shopify (API endpoint)
const syncBundleInventory = async (req, res) => {
  try {
    const { id } = req.params;
    const { shop } = req;
    
    const result = await syncBundleInventoryInternal(id, shop);
    
    if (!result) {
      return res.status(500).json({ error: 'Failed to sync bundle inventory' });
    }
    
    res.json(result);
  } catch (error) {
    console.error('Error syncing bundle inventory:', error);
    res.status(500).json({ error: 'Failed to sync bundle inventory' });
  }
};

// Sync all bundles for a shop
const syncAllBundles = async (req, res) => {
  try {
    const { shop } = req;
    
    const bundles = await Bundle.find({ 
      active: true,
      shopDomain: shop.shopDomain 
    });
    
    console.log(`Syncing ${bundles.length} bundles for shop ${shop.shopDomain}`);
    
    const results = [];
    
    for (const bundle of bundles) {
      const result = await syncBundleInventoryInternal(bundle._id, shop);
      if (result) {
        results.push(result);
      }
    }
    
    res.json({
      message: `Synced ${results.length} bundles successfully`,
      bundles: results
    });
  } catch (error) {
    console.error('Error syncing all bundles:', error);
    res.status(500).json({ error: 'Failed to sync all bundles' });
  }
};

// Get inventory change history for a bundle
const getBundleInventoryHistory = async (req, res) => {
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
    
    // Get inventory changes for this bundle
    const inventoryChanges = await InventoryChange.find({
      bundle: bundle._id,
      shopDomain: shop.shopDomain
    })
      .populate('product')
      .sort({ createdAt: -1 })
      .limit(100);
    
    res.json({
      bundleId: bundle._id,
      changes: inventoryChanges.map(change => ({
        id: change._id,
        product: change.product ? change.product.title : 'Unknown',
        orderId: change.orderId,
        quantityChange: change.quantityChange,
        previousQuantity: change.previousQuantity,
        newQuantity: change.newQuantity,
        reason: change.reason || 'order_created',
        timestamp: change.createdAt
      }))
    });
  } catch (error) {
    console.error('Error fetching bundle inventory history:', error);
    res.status(500).json({ error: 'Failed to fetch bundle inventory history' });
  }
};

module.exports = {
  processOrderCreation,
  processOrderCancellation,
  processInventoryUpdate,
  calculateBundleInventory,
  syncBundleInventory,
  syncAllBundles,
  getBundleInventoryHistory
};