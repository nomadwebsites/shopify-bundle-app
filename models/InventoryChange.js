const mongoose = require('mongoose');

const InventoryChangeSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true
  },
  bundle: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Bundle'
  },
  orderId: {
    type: String,
    required: true
  },
  quantityChange: {
    type: Number,
    required: true
  },
  previousQuantity: {
    type: Number,
    required: true
  },
  newQuantity: {
    type: Number,
    required: true
  },
  shopDomain: {
    type: String,
    required: true
  },
  timestamp: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('InventoryChange', InventoryChangeSchema);