/**
 * Azure Blob Storage Service
 * Centralized service for all file operations with Azure Blob Storage.
 */

const { BlobServiceClient } = require('@azure/storage-blob');
const { v4: uuidv4 } = require('uuid');
const sharp = require('sharp');
const logger = require('../utils/logger');

let containerClient = null;

const getContainerClient = () => {
  if (containerClient) return containerClient;

  const connectionString = process.env.AZURE_STORAGE_CONNECTION_STRING;
  if (!connectionString) {
    logger.warn('Azure Blob Storage not configured. Using placeholder URLs.');
    return null;
  }

  const blobServiceClient = BlobServiceClient.fromConnectionString(connectionString);
  const containerName = process.env.AZURE_STORAGE_CONTAINER_NAME || 'interiorrhub-media';
  containerClient = blobServiceClient.getContainerClient(containerName);
  return containerClient;
};

/**
 * Upload a file buffer to Azure Blob Storage.
 * @param {Buffer} buffer - File data
 * @param {string} folder - Virtual folder prefix (e.g., 'rooms', 'portfolios')
 * @param {string} originalName - Original filename for extension extraction
 * @param {string} mimeType - MIME type for Content-Type header
 * @param {boolean} compress - Whether to compress images with Sharp
 */
const uploadFile = async (buffer, folder, originalName, mimeType, compress = true) => {
  const client = getContainerClient();

  // Fallback for unconfigured Azure
  if (!client) {
    const fakeId = uuidv4();
    const ext = originalName.split('.').pop();
    const fakeUrl = `https://placeholder.blob.core.windows.net/${folder}/${fakeId}.${ext}`;
    return { url: fakeUrl, blobName: `${folder}/${fakeId}.${ext}`, size: buffer.length };
  }

  const ext = originalName.split('.').pop().toLowerCase();
  const blobName = `${folder}/${uuidv4()}.${ext === 'jpg' ? 'jpeg' : ext}`;
  const blockBlobClient = client.getBlockBlobClient(blobName);

  let uploadBuffer = buffer;

  // Compress and resize images
  if (compress && ['image/jpeg', 'image/png', 'image/webp'].includes(mimeType)) {
    uploadBuffer = await sharp(buffer)
      .resize({ width: 2048, height: 2048, fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 85 })
      .toBuffer();
    mimeType = 'image/jpeg';
  }

  await blockBlobClient.upload(uploadBuffer, uploadBuffer.length, {
    blobHTTPHeaders: {
      blobContentType: mimeType,
      blobCacheControl: 'public, max-age=31536000',
    },
    metadata: { originalName: encodeURIComponent(originalName) },
  });

  logger.info(`Uploaded blob: ${blobName} (${uploadBuffer.length} bytes)`);
  return { url: blockBlobClient.url, blobName, size: uploadBuffer.length };
};

/**
 * Delete a blob from Azure Blob Storage.
 */
const deleteFile = async (blobName) => {
  if (!blobName) return;
  const client = getContainerClient();
  if (!client) return;

  try {
    const blockBlobClient = client.getBlockBlobClient(blobName);
    await blockBlobClient.deleteIfExists({ deleteSnapshots: 'include' });
    logger.info(`Deleted blob: ${blobName}`);
  } catch (error) {
    logger.error(`Failed to delete blob ${blobName}:`, error.message);
  }
};

/**
 * Generate a SAS URL for temporary private blob access.
 * @param {string} blobName
 * @param {number} expiryMinutes
 */
const generateSasUrl = async (blobName, expiryMinutes = 60) => {
  const client = getContainerClient();
  if (!client) return null;

  const { generateBlobSASQueryParameters, BlobSASPermissions, StorageSharedKeyCredential } = require('@azure/storage-blob');
  const startsOn = new Date();
  const expiresOn = new Date(startsOn.getTime() + expiryMinutes * 60 * 1000);

  const blockBlobClient = client.getBlockBlobClient(blobName);
  return await blockBlobClient.generateSasUrl({
    permissions: BlobSASPermissions.parse('r'),
    expiresOn,
  });
};

module.exports = { uploadFile, deleteFile, generateSasUrl };
