import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  Page, 
  Card, 
  Form, 
  FormLayout, 
  Select, 
  Button, 
  Banner, 
  ResourceList,
  ResourceItem,
  TextStyle,
  TextField,
  Stack,
  ButtonGroup,
  SkeletonBodyText,
  Toggle
} from '@shopify/polaris';
import { getProducts, getBundleById, updateBundle, getBundleInventory } from '../services/api';

const BundleEdit = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  
  const [bundle, setBundle] = useState(null);
  const [products, setProducts] = useState([]);
  const [bundleInventory, setBundleInventory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  
  const [components, setComponents] = useState([]);
  const [selectedProductId, setSelectedProductId] = useState('');
  const [selectedQuantity, setSelectedQuantity] = useState('1');
  const [active, setActive] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      
      // Fetch bundle details
      const bundleData = await getBundleById(id);
      setBundle(bundleData);
      setActive(bundleData.active);
      
      // Set components from bundle data
      const bundleComponents = bundleData.components.map(component => ({
        productId: component.product.shopifyId,
        productTitle: component.product.title,
        quantity: component.quantity
      }));
      setComponents(bundleComponents);
      
      // Fetch all products
      const productsData = await getProducts();
      setProducts(productsData);
      
      // Fetch bundle inventory
      const inventoryData = await getBundleInventory(id);
      setBundleInventory(inventoryData);
      
      setLoading(false);
    } catch (err) {
      console.error('Error fetching bundle data:', err);
      setError('Failed to load bundle data. Please try again.');
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSelectedProductChange = useCallback((value) => {
    setSelectedProductId(value);
  }, []);

  const handleQuantityChange = useCallback((value) => {
    setSelectedQuantity(value);
  }, []);

  const handleActiveChange = useCallback((value) => {
    setActive(value);
  }, []);

  const handleAddComponent = useCallback(() => {
    if (!selectedProductId || parseInt(selectedQuantity) < 1) {
      return;
    }

    const selectedProduct = products.find(p => p.shopifyId === selectedProductId);
    if (!selectedProduct) {
      return;
    }

    // Check if product is already in components
    const existingIndex = components.findIndex(c => c.productId === selectedProductId);
    
    if (existingIndex >= 0) {
      // Update existing component
      const updatedComponents = [...components];
      updatedComponents[existingIndex].quantity = parseInt(selectedQuantity);
      setComponents(updatedComponents);
    } else {
      // Add new component
      setComponents([
        ...components,
        {
          productId: selectedProductId,
          productTitle: selectedProduct.title,
          quantity: parseInt(selectedQuantity)
        }
      ]);
    }

    // Reset selection
    setSelectedProductId('');
    setSelectedQuantity('1');
  }, [selectedProductId, selectedQuantity, components, products]);

  const handleRemoveComponent = useCallback((index) => {
    const updatedComponents = [...components];
    updatedComponents.splice(index, 1);
    setComponents(updatedComponents);
  }, [components]);

  const handleSubmit = useCallback(async () => {
    try {
      if (components.length === 0) {
        setError('Please add at least one component product');
        return;
      }

      setSubmitting(true);
      
      const bundleData = {
        components: components.map(c => ({
          productId: c.productId,
          quantity: c.quantity
        })),
        active
      };

      await updateBundle(id, bundleData);
      navigate('/bundles');
    } catch (err) {
      console.error('Error updating bundle:', err);
      setError('Failed to update bundle. Please try again.');
      setSubmitting(false);
    }
  }, [id, components, active, navigate]);

  // Prepare product options for select fields
  const productOptions = products.map(product => ({
    label: product.title,
    value: product.shopifyId
  }));

  // Filter out the main product from component options
  const componentOptions = bundle && productOptions.filter(
    option => option.value !== bundle.mainProduct.shopifyId
  );

  if (loading) {
    return (
      <Page title="Edit Bundle">
        <Card sectioned>
          <SkeletonBodyText lines={6} />
        </Card>
      </Page>
    );
  }

  return (
    <Page
      title={`Edit Bundle: ${bundle?.mainProduct?.title || 'Loading...'}`}
      breadcrumbs={[{ content: 'Bundles', url: '/bundles' }]}
    >
      {error && (
        <Banner status="critical" onDismiss={() => setError(null)}>
          <p>{error}</p>
        </Banner>
      )}
      
      <Form onSubmit={handleSubmit}>
        <Card sectioned title="Bundle Status">
          <FormLayout>
            <Toggle
              label="Bundle Active"
              checked={active}
              onChange={handleActiveChange}
              disabled={submitting}
            />
          </FormLayout>
        </Card>
        
        {bundleInventory && (
          <Card sectioned title="Inventory Summary">
            <p>Available Quantity: {bundleInventory.availableQuantity}</p>
            <ResourceList
              resourceName={{ singular: 'component', plural: 'components' }}
              items={bundleInventory.components.map((component, index) => ({ ...component, id: index }))}
              renderItem={(item) => {
                const { id, product, requiredQuantity, availableQuantity, maxBundlesPossible } = item;
                
                return (
                  <ResourceItem id={id}>
                    <Stack distribution="equalSpacing">
                      <TextStyle variation="strong">{product}</TextStyle>
                      <div>Required: {requiredQuantity} per bundle</div>
                      <div>Available: {availableQuantity}</div>
                      <div>Can make: {maxBundlesPossible} bundles</div>
                    </Stack>
                  </ResourceItem>
                );
              }}
            />
          </Card>
        )}

        <Card sectioned title="Component Products">
          <FormLayout>
            <Stack distribution="fill">
              <Select
                label="Product"
                options={componentOptions || []}
                value={selectedProductId}
                onChange={handleSelectedProductChange}
                disabled={loading || submitting}
              />
              <TextField
                label="Quantity"
                type="number"
                value={selectedQuantity}
                onChange={handleQuantityChange}
                min="1"
                disabled={submitting}
              />
              <div style={{ marginTop: '2rem' }}>
                <Button onClick={handleAddComponent} disabled={!selectedProductId || submitting}>
                  Add Component
                </Button>
              </div>
            </Stack>
          </FormLayout>

          <div style={{ marginTop: '1rem' }}>
            <ResourceList
              resourceName={{ singular: 'component', plural: 'components' }}
              items={components.map((component, index) => ({ ...component, id: index }))}
              renderItem={(item) => {
                const { id, productTitle, quantity } = item;
                
                return (
                  <ResourceItem id={id}>
                    <Stack distribution="equalSpacing">
                      <TextStyle variation="strong">{productTitle}</TextStyle>
                      <div>Quantity: {quantity}</div>
                      <ButtonGroup>
                        <Button 
                          destructive 
                          onClick={() => handleRemoveComponent(id)}
                          disabled={submitting}
                        >
                          Remove
                        </Button>
                      </ButtonGroup>
                    </Stack>
                  </ResourceItem>
                );
              }}
              emptyState={
                <div style={{ padding: '1rem', textAlign: 'center' }}>
                  <p>No component products added yet</p>
                </div>
              }
            />
          </div>
        </Card>

        <div style={{ marginTop: '1rem' }}>
          <Stack distribution="trailing">
            <ButtonGroup>
              <Button onClick={() => navigate('/bundles')} disabled={submitting}>
                Cancel
              </Button>
              <Button primary submit loading={submitting}>
                Save Bundle
              </Button>
            </ButtonGroup>
          </Stack>
        </div>
      </Form>
    </Page>
  );
};

export default BundleEdit;