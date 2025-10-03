# Developer Guide

This guide provides detailed information for developers working on the Shopify Bundle App.

## Project Structure

```
shopify-bundle-app/
├── client/                 # React frontend
│   ├── public/             # Static files
│   ├── src/                # React source code
│   │   ├── components/     # Reusable components
│   │   ├── pages/          # Page components
│   │   ├── services/       # API services
│   │   ├── App.jsx         # Main app component
│   │   └── index.jsx       # Entry point
│   ├── package.json        # Frontend dependencies
│   └── vite.config.js      # Vite configuration
├── config/                 # Backend configuration
│   ├── db.js               # Database configuration
│   └── shopify.js          # Shopify API configuration
├── controllers/            # API controllers
│   ├── bundleController.js # Bundle management
│   ├── inventoryController.js # Inventory management
│   └── productController.js # Product management
├── middleware/             # Express middleware
│   └── auth.js             # Authentication middleware
├── models/                 # Mongoose models
│   ├── Bundle.js           # Bundle model
│   ├── InventoryChange.js  # Inventory change model
│   ├── Product.js          # Product model
│   ├── Shop.js             # Shop model
│   └── index.js            # Model exports
├── routes/                 # Express routes
│   ├── bundleRoutes.js     # Bundle routes
│   ├── productRoutes.js    # Product routes
│   └── webhookRoutes.js    # Webhook routes
├── tests/                  # Test files
│   ├── integration/        # Integration tests
│   ├── unit/               # Unit tests
│   └── setup.js            # Test setup
├── .env.example            # Example environment variables
├── .gitignore              # Git ignore file
├── DEPLOYMENT.md           # Deployment guide
├── DEVELOPER.md            # This file
├── jest.config.js          # Jest configuration
├── LICENSE                 # License file
├── package.json            # Backend dependencies
├── README.md               # Project overview
└── server.js               # Express server
```

## Database Schema

### Shop

Stores information about Shopify shops that have installed the app.

```javascript
{
  shopDomain: String,       // Shopify shop domain
  accessToken: String,      // OAuth access token
  isActive: Boolean,        // Whether the shop is active
  createdAt: Date,          // When the shop was created
  updatedAt: Date           // When the shop was last updated
}
```

### Product

Stores information about products from Shopify.

```javascript
{
  shopifyId: String,        // Shopify variant ID
  title: String,            // Product title
  handle: String,           // Product handle
  description: String,      // Product description
  price: Number,            // Product price
  inventoryQuantity: Number, // Current inventory quantity
  inventoryManagement: String, // Inventory management type
  shopDomain: String,       // Shopify shop domain
  createdAt: Date,          // When the product was created
  updatedAt: Date           // When the product was last updated
}
```

### Bundle

Defines the relationship between a main product and its component products.

```javascript
{
  mainProduct: ObjectId,    // Reference to the main product
  components: [{
    product: ObjectId,      // Reference to a component product
    quantity: Number        // Quantity of the component required
  }],
  active: Boolean,          // Whether the bundle is active
  shopDomain: String,       // Shopify shop domain
  createdAt: Date,          // When the bundle was created
  updatedAt: Date           // When the bundle was last updated
}
```

### InventoryChange

Tracks changes to product inventory.

```javascript
{
  product: ObjectId,        // Reference to the product
  bundle: ObjectId,         // Reference to the bundle
  orderId: String,          // Shopify order ID
  quantityChange: Number,   // Change in quantity (positive or negative)
  previousQuantity: Number, // Quantity before the change
  newQuantity: Number,      // Quantity after the change
  reason: String,           // Reason for the change
  shopDomain: String,       // Shopify shop domain
  createdAt: Date           // When the change occurred
}
```

## API Endpoints

### Bundle API

#### GET /api/bundles

Get all bundles for the shop.

**Response:**
```json
[
  {
    "_id": "bundle_id",
    "mainProduct": {
      "_id": "product_id",
      "title": "Main Product",
      "shopifyId": "123456789"
    },
    "components": [
      {
        "product": {
          "_id": "component_id",
          "title": "Component Product",
          "shopifyId": "987654321"
        },
        "quantity": 2
      }
    ],
    "active": true,
    "shopDomain": "shop.myshopify.com",
    "createdAt": "2023-01-01T00:00:00.000Z",
    "updatedAt": "2023-01-01T00:00:00.000Z"
  }
]
```

#### GET /api/bundles/:id

Get a single bundle by ID.

**Response:**
```json
{
  "_id": "bundle_id",
  "mainProduct": {
    "_id": "product_id",
    "title": "Main Product",
    "shopifyId": "123456789"
  },
  "components": [
    {
      "product": {
        "_id": "component_id",
        "title": "Component Product",
        "shopifyId": "987654321"
      },
      "quantity": 2
    }
  ],
  "active": true,
  "shopDomain": "shop.myshopify.com",
  "createdAt": "2023-01-01T00:00:00.000Z",
  "updatedAt": "2023-01-01T00:00:00.000Z"
}
```

#### POST /api/bundles

Create a new bundle.

**Request:**
```json
{
  "mainProductId": "123456789",
  "components": [
    {
      "productId": "987654321",
      "quantity": 2
    }
  ]
}
```

**Response:**
```json
{
  "_id": "bundle_id",
  "mainProduct": "product_id",
  "components": [
    {
      "product": "component_id",
      "quantity": 2
    }
  ],
  "active": true,
  "shopDomain": "shop.myshopify.com",
  "createdAt": "2023-01-01T00:00:00.000Z",
  "updatedAt": "2023-01-01T00:00:00.000Z"
}
```

#### PUT /api/bundles/:id

Update an existing bundle.

**Request:**
```json
{
  "components": [
    {
      "productId": "987654321",
      "quantity": 3
    }
  ],
  "active": false
}
```

**Response:**
```json
{
  "_id": "bundle_id",
  "mainProduct": "product_id",
  "components": [
    {
      "product": "component_id",
      "quantity": 3
    }
  ],
  "active": false,
  "shopDomain": "shop.myshopify.com",
  "createdAt": "2023-01-01T00:00:00.000Z",
  "updatedAt": "2023-01-01T00:00:00.000Z"
}
```

#### DELETE /api/bundles/:id

Delete a bundle.

**Response:**
```json
{
  "message": "Bundle deleted successfully"
}
```

#### GET /api/bundles/:id/inventory

Get inventory information for a bundle.

**Response:**
```json
{
  "bundleId": "bundle_id",
  "mainProduct": "Main Product",
  "availableQuantity": 10,
  "components": [
    {
      "product": "Component Product",
      "requiredQuantity": 2,
      "availableQuantity": 20,
      "maxBundlesPossible": 10
    }
  ]
}
```

#### POST /api/bundles/:id/sync-inventory

Sync bundle inventory with Shopify.

**Response:**
```json
{
  "bundleId": "bundle_id",
  "mainProduct": "Main Product",
  "availableQuantity": 10,
  "components": [
    {
      "product": "Component Product",
      "requiredQuantity": 2,
      "availableQuantity": 20,
      "maxBundlesPossible": 10
    }
  ]
}
```

#### GET /api/bundles/:id/inventory-history

Get inventory change history for a bundle.

**Response:**
```json
{
  "bundleId": "bundle_id",
  "changes": [
    {
      "id": "change_id",
      "product": "Component Product",
      "orderId": "order_id",
      "quantityChange": -2,
      "previousQuantity": 20,
      "newQuantity": 18,
      "reason": "order_created",
      "timestamp": "2023-01-01T00:00:00.000Z"
    }
  ]
}
```

#### POST /api/bundles/sync-all

Sync all bundles for the shop.

**Response:**
```json
{
  "message": "Synced 2 bundles successfully",
  "bundles": [
    {
      "bundleId": "bundle_id_1",
      "mainProduct": "Main Product 1",
      "availableQuantity": 10,
      "components": []
    },
    {
      "bundleId": "bundle_id_2",
      "mainProduct": "Main Product 2",
      "availableQuantity": 5,
      "components": []
    }
  ]
}
```

### Product API

#### GET /api/products

Get all products for the shop.

**Response:**
```json
[
  {
    "_id": "product_id",
    "shopifyId": "123456789",
    "title": "Product Title",
    "handle": "product-handle",
    "price": 29.99,
    "inventoryQuantity": 10,
    "shopDomain": "shop.myshopify.com",
    "createdAt": "2023-01-01T00:00:00.000Z",
    "updatedAt": "2023-01-01T00:00:00.000Z"
  }
]
```

#### GET /api/products/:id

Get a single product by ID.

**Response:**
```json
{
  "_id": "product_id",
  "shopifyId": "123456789",
  "title": "Product Title",
  "handle": "product-handle",
  "price": 29.99,
  "inventoryQuantity": 10,
  "shopDomain": "shop.myshopify.com",
  "createdAt": "2023-01-01T00:00:00.000Z",
  "updatedAt": "2023-01-01T00:00:00.000Z"
}
```

#### POST /api/products/sync

Sync products from Shopify.

**Response:**
```json
{
  "message": "Products synced successfully"
}
```

#### PUT /api/products/:id/inventory

Update product inventory.

**Request:**
```json
{
  "quantity": 15
}
```

**Response:**
```json
{
  "message": "Inventory updated successfully",
  "product": {
    "_id": "product_id",
    "shopifyId": "123456789",
    "title": "Product Title",
    "inventoryQuantity": 15,
    "shopDomain": "shop.myshopify.com"
  }
}
```

### Webhooks

#### POST /api/webhooks/orders/create

Process order creation.

**Request:**
Shopify order creation webhook payload

**Response:**
HTTP 200 OK

#### POST /api/webhooks/orders/cancelled

Process order cancellation.

**Request:**
Shopify order cancellation webhook payload

**Response:**
HTTP 200 OK

#### POST /api/webhooks/inventory_levels/update

Process inventory updates.

**Request:**
Shopify inventory level update webhook payload

**Response:**
HTTP 200 OK

## Authentication

The app uses Shopify OAuth for authentication. The authentication flow is handled by the `@shopify/shopify-app-express` package.

## Inventory Sync Logic

The app uses the following logic to manage bundle inventory:

1. **Bundle Creation**:
   - When a bundle is created, the main product's inventory management is set to `bundle_app`
   - The bundle's available quantity is calculated based on component inventory

2. **Order Creation**:
   - When an order is created, the app checks if any line items are bundle main products
   - For each bundle, the app reduces the inventory of component products
   - The app records inventory changes for auditing purposes
   - The app syncs the bundle inventory to reflect the new component inventory levels

3. **Order Cancellation**:
   - When an order is cancelled, the app finds inventory changes related to the order
   - The app restores the inventory of component products
   - The app records inventory restoration for auditing purposes
   - The app syncs the bundle inventory to reflect the new component inventory levels

4. **Inventory Updates**:
   - When a component product's inventory is updated in Shopify, the app updates its local database
   - The app finds all bundles that use the component product
   - The app syncs the inventory of affected bundles

## Testing

The app uses Jest for testing. Tests are organized into unit tests and integration tests.

### Unit Tests

Unit tests test individual components in isolation. They are located in the `tests/unit` directory.

### Integration Tests

Integration tests test the interaction between components. They are located in the `tests/integration` directory.

### Running Tests

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage
```

## Development Workflow

1. **Clone the repository**:
   ```bash
   git clone https://github.com/yourusername/shopify-bundle-app.git
   cd shopify-bundle-app
   ```

2. **Install dependencies**:
   ```bash
   npm install
   cd client
   npm install
   cd ..
   ```

3. **Set up environment variables**:
   ```bash
   cp .env.example .env
   # Edit .env with your values
   ```

4. **Start the development server**:
   ```bash
   npm run dev
   ```

5. **Start the client**:
   ```bash
   cd client
   npm start
   ```

6. **Make changes and run tests**:
   ```bash
   npm test
   ```

7. **Commit your changes**:
   ```bash
   git add .
   git commit -m "Your commit message"
   git push
   ```

## Troubleshooting

### Common Issues

1. **MongoDB Connection Error**:
   - Check if MongoDB is running
   - Verify the connection string in `.env`

2. **Shopify API Error**:
   - Verify the API key and secret in `.env`
   - Check if the app is installed in the shop

3. **Webhook Verification Error**:
   - Ensure the webhook URL is correct
   - Verify the API secret in `.env`

### Debugging

1. **Server Logs**:
   - Check the server logs for errors
   - Use `console.log` for debugging

2. **Client Logs**:
   - Check the browser console for errors
   - Use React DevTools for debugging

3. **Database Inspection**:
   - Use MongoDB Compass to inspect the database
   - Check if documents are created correctly