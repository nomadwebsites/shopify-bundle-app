# Shopify Bundle App

A Shopify app that allows merchants to create product bundles/kits and automatically manage inventory of component products.

## Features

- **Bundle/Kit Management**: Link component products to a main product
- **Automatic Inventory Sync**: When a bundle is sold, component product inventory is automatically reduced
- **Real-time Inventory Updates**: Bundle inventory is calculated based on available component inventory
- **Order Cancellation Handling**: Component inventory is restored when orders are cancelled
- **Inventory Change Tracking**: All inventory changes are tracked for auditing purposes

## Tech Stack

- **Backend**: Node.js, Express.js
- **Frontend**: React.js, Shopify Polaris
- **Database**: MongoDB
- **Authentication**: Shopify OAuth
- **API**: Shopify Admin API

## Installation

### Prerequisites

- Node.js (v16 or higher)
- npm (v7 or higher)
- MongoDB
- Shopify Partner Account

### Setup

1. Clone the repository:
   ```
   git clone https://github.com/yourusername/shopify-bundle-app.git
   cd shopify-bundle-app
   ```

2. Install dependencies:
   ```
   npm install
   ```

3. Create a `.env` file in the root directory with the following variables:
   ```
   SHOPIFY_API_KEY=your_shopify_api_key
   SHOPIFY_API_SECRET=your_shopify_api_secret
   MONGODB_URI=mongodb://localhost:27017/shopify-bundle-app
   PORT=8081
   HOST=http://localhost:8081
   ```

4. Start the development server:
   ```
   npm run dev
   ```

5. Install client dependencies and start the client:
   ```
   cd client
   npm install
   npm start
   ```

## Usage

### Creating a Bundle

1. Navigate to the "Bundles" section in the app
2. Click "Create Bundle"
3. Select a main product (the product that customers will purchase)
4. Add component products and specify quantities
5. Save the bundle

### Managing Inventory

- The app automatically calculates how many bundles can be created based on component inventory
- When a bundle is sold, component inventory is automatically reduced
- When component inventory changes, bundle inventory is automatically updated
- When an order is cancelled, component inventory is restored

## API Documentation

### Bundle API

- `GET /api/bundles`: Get all bundles for the shop
- `GET /api/bundles/:id`: Get a single bundle by ID
- `POST /api/bundles`: Create a new bundle
- `PUT /api/bundles/:id`: Update an existing bundle
- `DELETE /api/bundles/:id`: Delete a bundle
- `GET /api/bundles/:id/inventory`: Get inventory information for a bundle
- `POST /api/bundles/:id/sync-inventory`: Sync bundle inventory with Shopify
- `GET /api/bundles/:id/inventory-history`: Get inventory change history for a bundle
- `POST /api/bundles/sync-all`: Sync all bundles for the shop

### Product API

- `GET /api/products`: Get all products for the shop
- `GET /api/products/:id`: Get a single product by ID
- `POST /api/products/sync`: Sync products from Shopify
- `PUT /api/products/:id/inventory`: Update product inventory

### Webhooks

- `/api/webhooks/orders/create`: Process order creation
- `/api/webhooks/orders/cancelled`: Process order cancellation
- `/api/webhooks/inventory_levels/update`: Process inventory updates

## Testing

Run tests with:

```
npm test
```

Run tests with coverage:

```
npm run test:coverage
```

## Deployment

### Heroku

1. Create a new Heroku app
2. Add MongoDB add-on or connect to your MongoDB instance
3. Set environment variables in Heroku dashboard
4. Deploy the app:
   ```
   git push heroku main
   ```

### AWS

1. Create an EC2 instance
2. Install Node.js and MongoDB
3. Clone the repository
4. Set up environment variables
5. Use PM2 to run the app:
   ```
   npm install -g pm2
   pm2 start server.js
   ```

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Open a pull request