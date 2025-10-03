import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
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
  ButtonGroup
} from '@shopify/polaris';
import { getProducts, createBundle } from '../services/api';

const BundleCreate = () => {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  
  const [mainProductId, setMainProductId] = useState('');
  const [components, setComponents] = useState([]);
  const [selectedProductId, setSelectedProductId] = useState('');
  const [selectedQuantity, setSelectedQuantity] = useState('1');

  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getProducts();
      setProducts(data);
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

  const handleMainProductChange = useCallback((value) => {
    setMainProductId(value);
  }, []);

  const handleSelectedProductChange = useCallback((value) => {
    setSelectedProductId(value);
  }, []);

  const handleQuantityChange = useCallback((value) => {
    setSelectedQuantity(value);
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
      if (!mainProductId) {
        setError('Please select a main product');
        return;
      }

      if (components.length === 0) {
        setError('Please add at least one component product');
        return;
      }

      setSubmitting(true);
      
      const bundleData = {
        mainProductId,
        components: components.map(c => ({
          productId: c.productId,
          quantity: c.quantity
        }))
      };

      await createBundle(bundleData);
      navigate('/bundles');
    } catch (err) {
      console.error('Error creating bundle:', err);
      setError('Failed to create bundle. Please try again.');
      setSubmitting(false);
    }
  }, [mainProductId, components, navigate]);

  // Prepare product options for select fields
  const productOptions = products.map(product => ({
    label: product.title,
    value: product.shopifyId
  }));

  // Filter out the main product from component options
  const componentOptions = productOptions.filter(option => option.value !== mainProductId);

  return (
    <Page
      title="Create Bundle"
      breadcrumbs={[{ content: 'Bundles', url: '/bundles' }]}
    >
      {error && (
        <Banner status="critical" onDismiss={() => setError(null)}>
          <p>{error}</p>
        </Banner>
      )}
      
      <Form onSubmit={handleSubmit}>
        <Card sectioned title="Main Product">
          <FormLayout>
            <Select
              label="Select the main product"
              options={productOptions}
              value={mainProductId}
              onChange={handleMainProductChange}
              disabled={loading || submitting}
              helpText="This is the product that customers will purchase"
            />
          </FormLayout>
        </Card>

        <Card sectioned title="Component Products">
          <FormLayout>
            <Stack distribution="fill">
              <Select
                label="Product"
                options={componentOptions}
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
                Create Bundle
              </Button>
            </ButtonGroup>
          </Stack>
        </div>
      </Form>
    </Page>
  );
};

export default BundleCreate;