const mongoose = require('mongoose');
const { Bundle, Product } = require('../../../models');

// Mock data
const shopDomain = 'test-shop.myshopify.com';

describe('Bundle Model', () => {
  let mainProduct;
  let componentProduct1;
  let componentProduct2;
  
  beforeEach(async () => {
    // Create test products
    mainProduct = await Product.create({
      shopifyId: '123456789',
      title: 'Test Main Product',
      handle: 'test-main-product',
      price: 29.99,
      inventoryQuantity: 10,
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
  });
  
  it('should create a bundle successfully', async () => {
    const bundleData = {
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
    };
    
    const bundle = await Bundle.create(bundleData);
    
    expect(bundle).toBeDefined();
    expect(bundle.mainProduct.toString()).toBe(mainProduct._id.toString());
    expect(bundle.components.length).toBe(2);
    expect(bundle.components[0].product.toString()).toBe(componentProduct1._id.toString());
    expect(bundle.components[0].quantity).toBe(2);
    expect(bundle.components[1].product.toString()).toBe(componentProduct2._id.toString());
    expect(bundle.components[1].quantity).toBe(1);
    expect(bundle.active).toBe(true);
    expect(bundle.shopDomain).toBe(shopDomain);
  });
  
  it('should require a main product', async () => {
    const bundleData = {
      components: [
        {
          product: componentProduct1._id,
          quantity: 2
        }
      ],
      active: true,
      shopDomain
    };
    
    await expect(Bundle.create(bundleData)).rejects.toThrow();
  });
  
  it('should require at least one component', async () => {
    const bundleData = {
      mainProduct: mainProduct._id,
      components: [],
      active: true,
      shopDomain
    };
    
    await expect(Bundle.create(bundleData)).rejects.toThrow();
  });
  
  it('should require a shop domain', async () => {
    const bundleData = {
      mainProduct: mainProduct._id,
      components: [
        {
          product: componentProduct1._id,
          quantity: 2
        }
      ],
      active: true
    };
    
    await expect(Bundle.create(bundleData)).rejects.toThrow();
  });
  
  it('should require component quantities to be positive', async () => {
    const bundleData = {
      mainProduct: mainProduct._id,
      components: [
        {
          product: componentProduct1._id,
          quantity: -1
        }
      ],
      active: true,
      shopDomain
    };
    
    await expect(Bundle.create(bundleData)).rejects.toThrow();
  });
});