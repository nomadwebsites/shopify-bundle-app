#!/bin/bash

# Exit on error
set -e

# Check if environment variables are set
if [ -z "$SHOPIFY_API_KEY" ] || [ -z "$SHOPIFY_API_SECRET" ] || [ -z "$HOST" ]; then
  echo "Error: Environment variables SHOPIFY_API_KEY, SHOPIFY_API_SECRET, and HOST must be set."
  exit 1
fi

# Build the client
echo "Building client..."
cd client
npm install
npm run build
cd ..

# Install server dependencies
echo "Installing server dependencies..."
npm install

# Start the server with PM2
echo "Starting server with PM2..."
if command -v pm2 &> /dev/null; then
  pm2 stop shopify-bundle-app || true
  pm2 delete shopify-bundle-app || true
  pm2 start server.js --name shopify-bundle-app
  pm2 save
  echo "Server started successfully with PM2."
else
  echo "PM2 not found. Installing PM2..."
  npm install -g pm2
  pm2 start server.js --name shopify-bundle-app
  pm2 save
  echo "Server started successfully with PM2."
fi

echo "Deployment completed successfully!"