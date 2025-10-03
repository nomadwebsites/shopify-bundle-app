import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Bundle API
export const getBundles = async () => {
  const response = await api.get('/bundles');
  return response.data;
};

export const getBundleById = async (id) => {
  const response = await api.get(`/bundles/${id}`);
  return response.data;
};

export const createBundle = async (bundleData) => {
  const response = await api.post('/bundles', bundleData);
  return response.data;
};

export const updateBundle = async (id, bundleData) => {
  const response = await api.put(`/bundles/${id}`, bundleData);
  return response.data;
};

export const deleteBundle = async (id) => {
  const response = await api.delete(`/bundles/${id}`);
  return response.data;
};

export const getBundleInventory = async (id) => {
  const response = await api.get(`/bundles/${id}/inventory`);
  return response.data;
};

export const syncBundleInventory = async (id) => {
  const response = await api.post(`/bundles/${id}/sync-inventory`);
  return response.data;
};

// Product API
export const getProducts = async () => {
  const response = await api.get('/products');
  return response.data;
};

export const getProductById = async (id) => {
  const response = await api.get(`/products/${id}`);
  return response.data;
};

export const syncProducts = async () => {
  const response = await api.post('/products/sync');
  return response.data;
};

export const updateProductInventory = async (id, quantity) => {
  const response = await api.put(`/products/${id}/inventory`, { quantity });
  return response.data;
};

export default {
  getBundles,
  getBundleById,
  createBundle,
  updateBundle,
  deleteBundle,
  getBundleInventory,
  syncBundleInventory,
  getProducts,
  getProductById,
  syncProducts,
  updateProductInventory,
};