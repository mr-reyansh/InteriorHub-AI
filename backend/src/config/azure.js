/**
 * Azure Services Configuration
 * Centralizes initialization of Azure Blob Storage and
 * Azure Communication Services clients.
 */

const { BlobServiceClient } = require('@azure/storage-blob');
const logger = require('../utils/logger');

let blobServiceClient = null;
let containerClient = null;

/**
 * Initialize Azure Blob Storage client.
 */
const initializeBlobStorage = () => {
  const connectionString = process.env.AZURE_STORAGE_CONNECTION_STRING;
  const containerName = process.env.AZURE_STORAGE_CONTAINER_NAME || 'interiorrhub-media';

  if (!connectionString) {
    logger.warn('Azure Blob Storage connection string not provided. File uploads will be unavailable.');
    return null;
  }

  try {
    blobServiceClient = BlobServiceClient.fromConnectionString(connectionString);
    containerClient = blobServiceClient.getContainerClient(containerName);
    logger.info(`Azure Blob Storage initialized: container "${containerName}"`);
    return containerClient;
  } catch (error) {
    logger.error('Failed to initialize Azure Blob Storage:', error.message);
    return null;
  }
};

/**
 * Get the active container client.
 */
const getContainerClient = () => {
  if (!containerClient) {
    return initializeBlobStorage();
  }
  return containerClient;
};

/**
 * Get Azure Communication Services endpoint and key.
 */
const getACSConfig = () => ({
  connectionString: process.env.AZURE_COMMUNICATION_CONNECTION_STRING,
  endpoint: process.env.AZURE_COMMUNICATION_ENDPOINT,
});

/**
 * Get Azure Notification Hub config.
 */
const getNotificationHubConfig = () => ({
  connectionString: process.env.AZURE_NOTIFICATION_HUB_CONNECTION_STRING,
  hubName: process.env.AZURE_NOTIFICATION_HUB_NAME,
});

// Initialize on module load
initializeBlobStorage();

module.exports = {
  blobServiceClient: () => blobServiceClient,
  getContainerClient,
  getACSConfig,
  getNotificationHubConfig,
  initializeBlobStorage,
};
