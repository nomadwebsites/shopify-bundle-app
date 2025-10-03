import React, { useState, useEffect } from 'react';
import { Page, Card, Layout, TextContainer, SkeletonBodyText, Button, Banner } from '@shopify/polaris';
import { getBundles, getBundleInventory } from '../services/api';

const Dashboard = () => {
  const [bundles, setBundles] = useState([]);
  const [bundleInventory, setBundleInventory] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const bundlesData = await getBundles();
        setBundles(bundlesData);
        
        // Fetch inventory for each bundle
        const inventoryData = {};
        for (const bundle of bundlesData) {
          try {
            const inventory = await getBundleInventory(bundle._id);
            inventoryData[bundle._id] = inventory;
          } catch (err) {
            console.error(`Error fetching inventory for bundle ${bundle._id}:`, err);
          }
        }
        
        setBundleInventory(inventoryData);
        setLoading(false);
      } catch (err) {
        console.error('Error fetching dashboard data:', err);
        setError('Failed to load dashboard data. Please try again.');
        setLoading(false);
      }
    };
    
    fetchData();
  }, []);

  return (
    <Page title="Dashboard">
      {error && (
        <Banner status="critical">
          <p>{error}</p>
        </Banner>
      )}
      
      <Layout>
        <Layout.Section>
          <Card title="Bundle Inventory Summary" sectioned>
            {loading ? (
              <SkeletonBodyText lines={3} />
            ) : bundles.length === 0 ? (
              <TextContainer>
                <p>No bundles found. Create your first bundle to get started.</p>
                <Button primary url="/bundles/new">Create Bundle</Button>
              </TextContainer>
            ) : (
              <div>
                {bundles.map((bundle) => {
                  const inventory = bundleInventory[bundle._id];
                  return (
                    <Card key={bundle._id} sectioned>
                      <TextContainer>
                        <h3>{bundle.mainProduct?.title || 'Unknown Product'}</h3>
                        {inventory ? (
                          <>
                            <p>Available Quantity: {inventory.availableQuantity}</p>
                            <p>Components:</p>
                            <ul>
                              {inventory.components.map((component, index) => (
                                <li key={index}>
                                  {component.product}: {component.availableQuantity} available 
                                  (requires {component.requiredQuantity} per bundle)
                                </li>
                              ))}
                            </ul>
                          </>
                        ) : (
                          <p>Loading inventory data...</p>
                        )}
                      </TextContainer>
                    </Card>
                  );
                })}
              </div>
            )}
          </Card>
        </Layout.Section>
        
        <Layout.Section secondary>
          <Card title="Quick Actions" sectioned>
            <Button primary fullWidth url="/bundles/new">Create New Bundle</Button>
            <div style={{ marginTop: '1rem' }}>
              <Button fullWidth url="/products">Manage Products</Button>
            </div>
            <div style={{ marginTop: '1rem' }}>
              <Button fullWidth url="/bundles">View All Bundles</Button>
            </div>
          </Card>
        </Layout.Section>
      </Layout>
    </Page>
  );
};

export default Dashboard;