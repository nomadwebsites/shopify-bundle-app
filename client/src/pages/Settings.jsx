import React from 'react';
import { Page, Card, Layout, TextContainer, Link } from '@shopify/polaris';

const Settings = () => {
  return (
    <Page title="Settings">
      <Layout>
        <Layout.Section>
          <Card sectioned title="About Bundle App">
            <TextContainer>
              <p>
                Bundle App helps you manage product kits and bundles by automatically tracking and updating 
                inventory of component products when a bundle is sold.
              </p>
              <p>
                When a customer purchases a bundle product, the app automatically reduces the inventory 
                of all component products based on the configured quantities.
              </p>
            </TextContainer>
          </Card>
        </Layout.Section>
        
        <Layout.Section>
          <Card sectioned title="How It Works">
            <TextContainer>
              <p><strong>1. Create a Bundle</strong></p>
              <p>
                Select a main product that customers will purchase, then add component products 
                with their respective quantities.
              </p>
              
              <p><strong>2. Inventory Management</strong></p>
              <p>
                The app calculates available inventory for the main product based on the available 
                inventory of all component products.
              </p>
              
              <p><strong>3. Order Processing</strong></p>
              <p>
                When a customer purchases the main product, the app automatically reduces the inventory 
                of all component products based on the configured quantities.
              </p>
            </TextContainer>
          </Card>
        </Layout.Section>
        
        <Layout.Section secondary>
          <Card sectioned title="Support">
            <TextContainer>
              <p>
                If you need help or have questions about the Bundle App, please contact our support team.
              </p>
              <p>
                <Link url="mailto:support@bundleapp.com">support@bundleapp.com</Link>
              </p>
            </TextContainer>
          </Card>
        </Layout.Section>
      </Layout>
    </Page>
  );
};

export default Settings;