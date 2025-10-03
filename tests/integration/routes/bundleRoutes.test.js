const request = require('supertest');
const express = require('express');
const mongoose = require('mongoose');
const { Bundle, Product, Shop } = require('../../../models');
const bundleRoutes = require('../../../routes/bundleRoutes');

// Mock auth middleware
jest.mock('../../../middleware/auth', () => ({
  verifyShopifyRequest: (req, res, next) => {
    req.shop = {
      shopDomain: 'test-shop.myshopify.com',
      accessToken: 'mock-access-token'
    };
    next();
  }
}));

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
          }
          return { body: {} };
        }),
        post: jest.fn().mockResolvedValue({ body: {} })
      }))
    }
  };
});

// Create express app for testing
const app = express();
app.use(express.json());
app.use('/api/bundles', bundleRoutes);

// Mock data
const shopDomain = 'test-shop.myshopify.com';

describe('Bundle Routes', () => {
  let mainProduct;
  let componentProduct1;
  let componentProduct2;
  let bundle;
  
  beforeEach(async () => {
    // Create test shop
    await Shop.create({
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
  
  describe('GET /api/bundles', () => {
    it('should return all bundles for a shop', async () => {
      const response = await request(app)
        .get('/api/bundles')
        .expect('Content-Type', /json/)
        .expect(200);
      
      expect(response.body).toBeInstanceOf(Array);
      expect(response.body.length).toBe(1);
      expect(response.body[0]._id).toBe(bundle._id.toString());
    });
  });
  
  describe('GET /api/bundles/:id', () => {
    it('should return a single bundle by ID', async () => {
      const response = await request(app)
        .get(`/api/bundles/${bundle._id}`)
        .expect('Content-Type', /json/)
        .expect(200);
      
      expect(response.body._id).toBe(bundle._id.toString());
      expect(response.body.components.length).toBe(2);
    });
    
    it('should return 404 if bundle not found', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      
      await request(app)
        .get(`/api/bundles/${fakeId}`)
        .expect(404);
    });
  });
  
  describe('POST /api/bundles', () => {
    it('should create a new bundle', async () => {
      const newBundleData = {
        mainProductId: '123456789',
        components: [
          {
            productId: '987654321',
            quantity: 3
          }
        ]
      };
      
      const response = await request(app)
        .post('/api/bundles')
        .send(newBundleData)
        .expect('Content-Type', /json/)
        .expect(201);
      
      expect(response.body._id).toBeDefined();
      expect(response.body.components.length).toBe(1);
      expect(response.body.components[0].quantity).toBe(3);
      
      // Verify bundle was created in database
      const createdBundle = await Bundle.findById(response.body._id);
      expect(createdBundle).toBeDefined();
      expect(createdBundle.components.length).toBe(1);
      expect(createdBundle.components[0].quantity).toBe(3);
    });
    
    it('should return 400 if invalid data provided', async () => {
      const invalidData = {
        // Missing mainProductId
        components: [
          {
            productId: '987654321',
            quantity: 3
          }
        ]
      };
      
      await request(app)
        .post('/api/bundles')
        .send(invalidData)
        .expect(400);
    });
  });
  
  describe('PUT /api/bundles/:id', () => {
    it('should update an existing bundle', async () => {
      const updateData = {
        components: [
          {
            productId: '987654321',
            quantity: 4
          }
        ],
        active: false
      };
      
      const response = await request(app)
        .put(`/api/bundles/${bundle._id}`)
        .send(updateData)
        .expect('Content-Type', /json/)
        .expect(200);
      
      expect(response.body._id).toBe(bundle._id.toString());
      expect(response.body.components.length).toBe(1);
      expect(response.body.active).toBe(false);
      
      // Verify bundle was updated in database
      const updatedBundle = await Bundle.findById(bundle._id);
      expect(updatedBundle.components.length).toBe(1);
      expect(updatedBundle.components[0].quantity).toBe(4);
      expect(updatedBundle.active).toBe(false);
    });
    
    it('should return 404 if bundle not found', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      
      await request(app)
        .put(`/api/bundles/${fakeId}`)
        .send({ active: false })
        .expect(404);
    });
  });
  
  describe('DELETE /api/bundles/:id', () => {
    it('should delete a bundle', async () => {
      await request(app)
        .delete(`/api/bundles/${bundle._id}`)
        .expect(200);
      
      // Verify bundle was deleted from database
      const deletedBundle = await Bundle.findById(bundle._id);
      expect(deletedBundle).toBeNull();
    });
    
    it('should return 404 if bundle not found', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      
      await request(app)
        .delete(`/api/bundles/${fakeId}`)
        .expect(404);
    });
  });
  
  describe('GET /api/bundles/:id/inventory', () => {
    it('should return inventory information for a bundle', async () => {
      const response = await request(app)
        .get(`/api/bundles/${bundle._id}/inventory`)
        .expect('Content-Type', /json/)
        .expect(200);
      
      expect(response.body.bundleId).toBe(bundle._id.toString());
      expect(response.body.availableQuantity).toBeDefined();
      expect(response.body.components).toBeInstanceOf(Array);
      expect(response.body.components.length).toBe(2);
    });
  });
});