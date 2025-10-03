import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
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
  Modal,
  TextContainer
} from '@shopify/polaris';
import { getBundles, deleteBundle, syncBundleInventory } from '../services/api';

const BundleList = () => {
  const navigate = useNavigate();
  const [bundles, setBundles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [syncingBundle, setSyncingBundle] = useState(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [bundleToDelete, setBundleToDelete] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);

  const fetchBundles = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getBundles();
      setBundles(data);
      setLoading(false);
    } catch (err) {
      console.error('Error fetching bundles:', err);
      setError('Failed to load bundles. Please try again.');
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBundles();
  }, [fetchBundles]);

  const handleSyncInventory = async (bundleId) => {
    try {
      setSyncingBundle(bundleId);
      await syncBundleInventory(bundleId);
      setSuccessMessage('Bundle inventory synced successfully');
      fetchBundles();
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err) {
      console.error('Error syncing bundle inventory:', err);
      setError('Failed to sync bundle inventory. Please try again.');
    } finally {
      setSyncingBundle(null);
    }
  };

  const handleDeleteClick = (bundle) => {
    setBundleToDelete(bundle);
    setDeleteModalOpen(true);
  };

  const handleDeleteConfirm = async () => {
    try {
      await deleteBundle(bundleToDelete._id);
      setSuccessMessage('Bundle deleted successfully');
      fetchBundles();
      setDeleteModalOpen(false);
      setBundleToDelete(null);
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err) {
      console.error('Error deleting bundle:', err);
      setError('Failed to delete bundle. Please try again.');
      setDeleteModalOpen(false);
    }
  };

  const handleDeleteCancel = () => {
    setDeleteModalOpen(false);
    setBundleToDelete(null);
  };

  return (
    <Page
      title="Bundles"
      primaryAction={{
        content: 'Create Bundle',
        onAction: () => navigate('/bundles/new'),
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
      
      <Card>
        <ResourceList
          loading={loading}
          emptyState={
            <div style={{ padding: '2rem', textAlign: 'center' }}>
              <TextContainer>
                <p>No bundles found. Create your first bundle to get started.</p>
                <Button primary onClick={() => navigate('/bundles/new')}>Create Bundle</Button>
              </TextContainer>
            </div>
          }
          items={bundles}
          renderItem={(bundle) => {
            const { _id, mainProduct, components, active } = bundle;
            const mainProductTitle = mainProduct?.title || 'Unknown Product';
            
            return (
              <ResourceItem
                id={_id}
                onClick={() => navigate(`/bundles/${_id}`)}
                accessibilityLabel={`View details for ${mainProductTitle}`}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <h3>
                      <TextStyle variation="strong">{mainProductTitle}</TextStyle>
                    </h3>
                    <div>
                      {active ? (
                        <Badge status="success">Active</Badge>
                      ) : (
                        <Badge status="warning">Inactive</Badge>
                      )}
                      <span style={{ marginLeft: '1rem' }}>
                        {components?.length || 0} component{components?.length !== 1 ? 's' : ''}
                      </span>
                    </div>
                  </div>
                  <ButtonGroup>
                    <Button 
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSyncInventory(_id);
                      }}
                      loading={syncingBundle === _id}
                    >
                      Sync Inventory
                    </Button>
                    <Button 
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/bundles/${_id}`);
                      }}
                    >
                      Edit
                    </Button>
                    <Button 
                      destructive
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteClick(bundle);
                      }}
                    >
                      Delete
                    </Button>
                  </ButtonGroup>
                </div>
              </ResourceItem>
            );
          }}
        />
      </Card>
      
      <Modal
        open={deleteModalOpen}
        onClose={handleDeleteCancel}
        title="Delete Bundle"
        primaryAction={{
          content: 'Delete',
          onAction: handleDeleteConfirm,
          destructive: true,
        }}
        secondaryActions={[
          {
            content: 'Cancel',
            onAction: handleDeleteCancel,
          },
        ]}
      >
        <Modal.Section>
          <TextContainer>
            <p>
              Are you sure you want to delete the bundle for{' '}
              <strong>{bundleToDelete?.mainProduct?.title || 'this product'}</strong>?
              This action cannot be undone.
            </p>
          </TextContainer>
        </Modal.Section>
      </Modal>
    </Page>
  );
};

export default BundleList;