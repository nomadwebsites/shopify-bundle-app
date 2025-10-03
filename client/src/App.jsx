import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { Frame, Navigation } from '@shopify/polaris';
import { HomeMinor, ProductsMinor, InventoryMinor, SettingsMinor } from '@shopify/polaris-icons';

// Import pages
import Dashboard from './pages/Dashboard';
import BundleList from './pages/BundleList';
import BundleCreate from './pages/BundleCreate';
import BundleEdit from './pages/BundleEdit';
import ProductList from './pages/ProductList';
import Settings from './pages/Settings';

const App = () => {
  const navigationMarkup = (
    <Navigation location="/">
      <Navigation.Section
        items={[
          {
            url: '/',
            label: 'Dashboard',
            icon: HomeMinor,
          },
          {
            url: '/bundles',
            label: 'Bundles',
            icon: ProductsMinor,
          },
          {
            url: '/products',
            label: 'Products',
            icon: InventoryMinor,
          },
          {
            url: '/settings',
            label: 'Settings',
            icon: SettingsMinor,
          },
        ]}
      />
    </Navigation>
  );

  return (
    <Frame navigation={navigationMarkup}>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/bundles" element={<BundleList />} />
        <Route path="/bundles/new" element={<BundleCreate />} />
        <Route path="/bundles/:id" element={<BundleEdit />} />
        <Route path="/products" element={<ProductList />} />
        <Route path="/settings" element={<Settings />} />
      </Routes>
    </Frame>
  );
};

export default App;