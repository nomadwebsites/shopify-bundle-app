const mongoose = require('mongoose');
const { Bundle, Product, InventoryChange, Shop } = require('../../../models');
const inventoryController = require('../../../controllers/inventoryController');

// Mock Shopify API
jest.mock('../../../config/shopify', () => {
  return {
    clients: {
      Rest: jest.fn().mockImplementation(() => ({
        get: jest.fn().mockImplementation(({ path }) => {
          if (path.includes('variants/')) {
            return {
              body: {
                variant: {
                  inventory_item_id: 'mock-inventory-item-id'
                }
              }
            };
          } else if (path.includes('inventory_levels')) {
            return {
              body: {
                inventory_levels: [
                  {
                    location_id: 'mock-location-id',
                    available: 10
                  }
                ]
              }
            };
          } else if (path.includes('inventory_items/')) {
            return {
              body: {
                inventory_item: {
                  variant_id: 'mock-variant-id'
                }
              }
            };
          }
          return { body: {} };
        }),
        post: jest.fn().mockResolvedValue({ body: {} })
      }))
    }
  };
});

// Mock data
const shopDomain = 'test-shop.myshopify.com';

describe('Inventory Controller', () => {
  let mainProduct;
  let componentProduct1;
  let componentProduct2;
  let bundle;
  let shop;
  
  beforeEach(async () => {
    // Create test shop
    shop = await Shop.create({
      shopDomain,
      accessToken: 'mock-access-token',
      isActive: true
    });
    
    // Create test products
    mainProduct = await Product.create({
      shopifyId: '123456789',
      title: 'Test Main Product',
      handle: 'test-main-product',
      price: 29.99,
      inventoryQuantity: 5,
      shopDomain
    });
    
    componentProduct1 = await Product.create({
      shopifyId: '987654321',
      title: 'Test Component 1',
      handle: 'test-component-1',
      price: 9.99,
      inventoryQuantity: 20,
      shopDomain
    });
    
    componentProduct2 = await Product.create({
      shopifyId: '456789123',
      title: 'Test Component 2',
      handle: 'test-component-2',
      price: 14.99,
      inventoryQuantity: 15,
      shopDomain
    });
    
    // Create test bundle
    bundle = await Bundle.create({
      mainProduct: mainProduct._id,
      components: [
        {
          product: componentProduct1._id,
          quantity: 2
        },
        {
          product: componentProduct2._id,
          quantity: 1
        }
      ],
      active: true,
      shopDomain
    });
  });
  
  describe('calculateBundleInventory', () => {
    it('should calculate the correct available inventory for a bundle', async () => {
      // Mock request and response
      const req = {
        params: { id: bundle._id },
        shop: { shopDomain }
      };
      
      const res = {
        json: jest.fn(),
        status: jest.fn().mockReturnThis()
      };
      
      await inventoryController.calculateBundleInventory(req, res);
      
      // Verify response
      expect(res.json).toHaveBeenCalled();
      const response = res.json.mock.calls[0][0];
      
      // Component 1: 20 units / 2 per bundle = 10 bundles
      // Component 2: 15 units / 1 per bundle = 15 bundles
      // Min(10, 15) = 10 bundles available
      expect(response.availableQuantity).toBe(10);
      expect(response.components.length).toBe(2);
      expect(response.components[0].maxBundlesPossible).toBe(10); // 20 / 2
      expect(response.components[1].maxBundlesPossible).toBe(15); // 15 / 1
    });
    
    it('should return 404 if bundle not found', async () => {
      // Mock request and response
      const req = {
        params: { id: new mongoose.Types.ObjectId() },
        shop: { shopDomain }
      };
      
      const res = {
        json: jest.fn(),
        status: jest.fn().mockReturnThis()
      };
      
      await inventoryController.calculateBundleInventory(req, res);
      
      // Verify response
      expect(res.status).toHaveBeenCalledWith(404);
    });
  });
  
  describe('syncBundleInventory', () => {
    it('should sync bundle inventory with Shopify', async () => {
      // Mock internal function
      const originalSyncFunction = inventoryController.syncBundleInventoryInternal;
      inventoryController.syncBundleInventoryInternal = jest.fn().mockResolvedValue({
        bundleId: bundle._id,
        mainProduct: mainProduct.title,
        availableQuantity: 10,
        components: []
      });
      
      // Mock request and response
      const req = {
        params: { id: bundle._id },
        shop
      };
      
      const res = {
        json: jest.fn(),
        status: jest.fn().mockReturnThis()
      };
      
      await inventoryController.syncBundleInventory(req, res);
      
      // Verify response
      expect(res.json).toHaveBeenCalled();
      expect(inventoryController.syncBundleInventoryInternal).toHaveBeenCalledWith(
        bundle._id.toString(),
        shop
      );
      
      // Restore original function
      inventoryController.syncBundleInventoryInternal = originalSyncFunction;
    });
  });
});