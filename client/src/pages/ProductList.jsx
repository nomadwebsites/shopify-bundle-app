import React, { useState, useEffect, useCallback } from 'react';
import { 
  Page, 
  Card, 
  ResourceList, 
  ResourceItem, 
  TextStyle, 
  Button, 
  ButtonGroup,
  Badge,
  Banner,
  TextField,
  Stack,
  Modal,
  TextContainer,
  Pagination
} from '@shopify/polaris';
import { getProducts, syncProducts, updateProductInventory } from '../services/api';

const ProductList = () => {
  const [products, setProducts] = useState([]);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);
  const [searchValue, setSearchValue] = useState('');
  const [inventoryModalOpen, setInventoryModalOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [newQuantity, setNewQuantity] = useState('');
  const [updatingInventory, setUpdatingInventory] = useState(false);
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 20;

  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getProducts();
      setProducts(data);
      setFilteredProducts(data);
      setLoading(false);
    } catch (err) {
      console.error('Error fetching products:', err);
      setError('Failed to load products. Please try again.');
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  useEffect(() => {
    if (searchValue) {
      const filtered = products.filter(product => 
        product.title.toLowerCase().includes(searchValue.toLowerCase())
      );
      setFilteredProducts(filtered);
      setCurrentPage(1);
    } else {
      setFilteredProducts(products);
    }
  }, [searchValue, products]);

  const handleSyncProducts = async () => {
    try {
      setSyncing(true);
      await syncProducts();
      await fetchProducts();
      setSuccessMessage('Products synced successfully');
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err) {
      console.error('Error syncing products:', err);
      setError('Failed to sync products. Please try again.');
    } finally {
      setSyncing(false);
    }
  };

  const handleSearchChange = useCallback((value) => {
    setSearchValue(value);
  }, []);

  const handleInventoryClick = useCallback((product) => {
    setSelectedProduct(product);
    setNewQuantity(product.inventoryQuantity.toString());
    setInventoryModalOpen(true);
  }, []);

  const handleInventoryModalClose = useCallback(() => {
    setInventoryModalOpen(false);
    setSelectedProduct(null);
    setNewQuantity('');
  }, []);

  const handleQuantityChange = useCallback((value) => {
    setNewQuantity(value);
  }, []);

  const handleUpdateInventory = useCallback(async () => {
    try {
      if (!selectedProduct) return;
      
      const quantity = parseInt(newQuantity);
      if (isNaN(quantity) || quantity < 0) {
        setError('Please enter a valid quantity');
        return;
      }
      
      setUpdatingInventory(true);
      await updateProductInventory(selectedProduct.shopifyId, quantity);
      
      // Update local state
      const updatedProducts = products.map(p => 
        p._id === selectedProduct._id ? { ...p, inventoryQuantity: quantity } : p
      );
      setProducts(updatedProducts);
      setFilteredProducts(updatedProducts);
      
      setSuccessMessage('Inventory updated successfully');
      setTimeout(() => setSuccessMessage(null), 3000);
      
      handleInventoryModalClose();
    } catch (err) {
      console.error('Error updating inventory:', err);
      setError('Failed to update inventory. Please try again.');
    } finally {
      setUpdatingInventory(false);
    }
  }, [selectedProduct, newQuantity, products, handleInventoryModalClose]);

  // Calculate pagination
  const totalPages = Math.ceil(filteredProducts.length / itemsPerPage);
  const currentItems = filteredProducts.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  return (
    <Page
      title="Products"
      primaryAction={{
        content: 'Sync Products',
        onAction: handleSyncProducts,
        loading: syncing,
        disabled: syncing,
      }}
    >
      {error && (
        <Banner status="critical" onDismiss={() => setError(null)}>
          <p>{error}</p>
        </Banner>
      )}
      
      {successMessage && (
        <Banner status="success" onDismiss={() => setSuccessMessage(null)}>
          <p>{successMessage}</p>
        </Banner>
      )}
      
      <Card sectioned>
        <div style={{ marginBottom: '1rem' }}>
          <TextField
            label="Search products"
            value={searchValue}
            onChange={handleSearchChange}
            placeholder="Search by product name"
            clearButton
            onClearButtonClick={() => setSearchValue('')}
          />
        </div>
        
        <ResourceList
          loading={loading}
          resourceName={{ singular: 'product', plural: 'products' }}
          items={currentItems}
          renderItem={(product) => {
            const { _id, title, inventoryQuantity, inventoryManagement } = product;
            
            return (
              <ResourceItem id={_id}>
                <Stack distribution="equalSpacing" alignment="center">
                  <Stack vertical spacing="tight">
                    <TextStyle variation="strong">{title}</TextStyle>
                    <div>
                      {inventoryManagement === 'bundle_app' ? (
                        <Badge status="info">Bundle Managed</Badge>
                      ) : (
                        <Badge>Shopify Managed</Badge>
                      )}
                    </div>
                  </Stack>
                  
                  <Stack alignment="center" spacing="tight">
                    <TextStyle>Inventory: {inventoryQuantity}</TextStyle>
                    <ButtonGroup>
                      <Button 
                        onClick={() => handleInventoryClick(product)}
                        disabled={inventoryManagement === 'bundle_app'}
                      >
                        Update Inventory
                      </Button>
                    </ButtonGroup>
                  </Stack>
                </Stack>
              </ResourceItem>
            );
          }}
          emptyState={
            <div style={{ padding: '2rem', textAlign: 'center' }}>
              <TextContainer>
                <p>No products found. Sync your products from Shopify to get started.</p>
                <Button primary onClick={handleSyncProducts} loading={syncing}>
                  Sync Products
                </Button>
              </TextContainer>
            </div>
          }
        />
        
        {totalPages > 1 && (
          <div style={{ marginTop: '1rem' }}>
            <Pagination
              hasPrevious={currentPage > 1}
              onPrevious={() => setCurrentPage(currentPage - 1)}
              hasNext={currentPage < totalPages}
              onNext={() => setCurrentPage(currentPage + 1)}
            />
          </div>
        )}
      </Card>
      
      <Modal
        open={inventoryModalOpen}
        onClose={handleInventoryModalClose}
        title="Update Inventory"
        primaryAction={{
          content: 'Update',
          onAction: handleUpdateInventory,
          loading: updatingInventory,
          disabled: updatingInventory,
        }}
        secondaryActions={[
          {
            content: 'Cancel',
            onAction: handleInventoryModalClose,
          },
        ]}
      >
        <Modal.Section>
          <TextContainer>
            <p>
              Update inventory quantity for{' '}
              <strong>{selectedProduct?.title}</strong>
            </p>
            <TextField
              label="Quantity"
              type="number"
              value={newQuantity}
              onChange={handleQuantityChange}
              min="0"
              autoComplete="off"
            />
          </TextContainer>
        </Modal.Section>
      </Modal>
    </Page>
  );
};

export default ProductList;