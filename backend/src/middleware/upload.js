/**
 * File Upload Middleware
 * Multer configuration for memory storage + Azure Blob upload pipeline.
 * Supports images (JPEG, PNG, WEBP) and PDFs with size limits.
 */

const multer = require('multer');
const sharp = require('sharp');
const { v4: uuidv4 } = require('uuid');
const { getContainerClient } = require('../config/azure');
const { AppError } = require('./errorHandler');
const logger = require('../utils/logger');

// Max file sizes
const MAX_IMAGE_SIZE = 20 * 1024 * 1024; // 20 MB
const MAX_PDF_SIZE = 10 * 1024 * 1024;  // 10 MB

// Allowed MIME types
const IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const PDF_MIME_TYPES = ['application/pdf'];

// ─── Multer Config: Memory Storage ──────────────────────────────────────────
const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_SIZE },
  fileFilter: (req, file, cb) => {
    if (IMAGE_MIME_TYPES.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new AppError('Only JPEG, PNG, and WEBP images are allowed', 400));
    }
  },
});

const pdfUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_PDF_SIZE },
  fileFilter: (req, file, cb) => {
    if (PDF_MIME_TYPES.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new AppError('Only PDF files are allowed', 400));
    }
  },
});

const anyUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_SIZE },
  fileFilter: (req, file, cb) => {
    const allowed = [...IMAGE_MIME_TYPES, ...PDF_MIME_TYPES];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new AppError('File type not supported', 400));
    }
  },
});

// ─── Azure Blob Upload Helper ────────────────────────────────────────────────
/**
 * Upload a file buffer to Azure Blob Storage.
 * @param {Buffer} buffer - File buffer
 * @param {string} originalName - Original filename
 * @param {string} mimeType - MIME type
 * @param {string} folder - Blob container folder prefix
 * @returns {{ url: string, blobName: string, size: number }}
 */
const uploadToAzureBlob = async (buffer, originalName, mimeType, folder = 'uploads') => {
  const containerClient = getContainerClient();

  if (!containerClient) {
    throw new AppError('File storage service is unavailable', 503);
  }

  const ext = originalName.split('.').pop().toLowerCase();
  const blobName = `${folder}/${uuidv4()}.${ext}`;
  const blockBlobClient = containerClient.getBlockBlobClient(blobName);

  // Compress images before upload
  let uploadBuffer = buffer;
  if (IMAGE_MIME_TYPES.includes(mimeType)) {
    uploadBuffer = await sharp(buffer)
      .resize({ width: 2048, withoutEnlargement: true })
      .toFormat(ext === 'webp' ? 'webp' : 'jpeg', { quality: 85 })
      .toBuffer();
  }

  await blockBlobClient.upload(uploadBuffer, uploadBuffer.length, {
    blobHTTPHeaders: { blobContentType: mimeType },
    metadata: { originalName: encodeURIComponent(originalName) },
  });

  const url = blockBlobClient.url;
  logger.info(`File uploaded to Azure Blob: ${blobName} (${uploadBuffer.length} bytes)`);

  return {
    url,
    blobName,
    size: uploadBuffer.length,
    originalSize: buffer.length,
  };
};

/**
 * Delete a blob from Azure Blob Storage.
 */
const deleteFromAzureBlob = async (blobName) => {
  const containerClient = getContainerClient();
  if (!containerClient) return;

  try {
    await containerClient.getBlockBlobClient(blobName).deleteIfExists();
    logger.info(`Deleted blob: ${blobName}`);
  } catch (error) {
    logger.error(`Failed to delete blob ${blobName}:`, error.message);
  }
};

/**
 * Express middleware: Upload single image to Azure Blob and attach result to req.uploadedFile.
 */
const uploadSingleImage = (fieldName = 'image', folder = 'uploads') => {
  return [
    imageUpload.single(fieldName),
    async (req, res, next) => {
      if (!req.file) return next();
      try {
        req.uploadedFile = await uploadToAzureBlob(
          req.file.buffer,
          req.file.originalname,
          req.file.mimetype,
          folder
        );
        next();
      } catch (error) {
        next(error);
      }
    },
  ];
};

/**
 * Express middleware: Upload multiple images to Azure Blob.
 */
const uploadMultipleImages = (fieldName = 'images', maxCount = 10, folder = 'uploads') => {
  return [
    imageUpload.array(fieldName, maxCount),
    async (req, res, next) => {
      if (!req.files?.length) return next();
      try {
        req.uploadedFiles = await Promise.all(
          req.files.map((file) =>
            uploadToAzureBlob(file.buffer, file.originalname, file.mimetype, folder)
          )
        );
        next();
      } catch (error) {
        next(error);
      }
    },
  ];
};

module.exports = {
  imageUpload,
  pdfUpload,
  anyUpload,
  uploadToAzureBlob,
  deleteFromAzureBlob,
  uploadSingleImage,
  uploadMultipleImages,
};
