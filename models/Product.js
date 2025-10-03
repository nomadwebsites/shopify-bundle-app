const mongoose = require('mongoose');

const ProductSchema = new mongoose.Schema({
  shopifyId: {
    type: String,
    required: true,
    unique: true
  },
  title: {
    type: String,
    required: true
  },
  handle: String,
  description: String,
  price: Number,
  inventoryQuantity: {
    type: Number,
    default: 0
  },
  inventoryManagement: {
    type: String,
    enum: ['shopify', 'bundle_app'],
    default: 'shopify'
  },
  shopDomain: {
    type: String,
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Product', ProductSchema);