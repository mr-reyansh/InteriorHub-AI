const express = require('express');
const router = express.Router();
const { executeQuery } = require('../config/db');
const { authenticate } = require('../middleware/auth');
const logger = require('../utils/logger');

/**
 * GET /api/products
 * Get all products with optional filters
 */
router.get('/', async (req, res) => {
  try {
    const { limit = 50, offset = 0, category_id, search, sort = 'newest' } = req.query;

    let query = `
      SELECT 
        p.*,
        c.name as category_name
      FROM Products p
      LEFT JOIN Categories c ON p.category_id = c.id
      WHERE p.is_active = 1
    `;

    const params = {};

    if (category_id && category_id !== 'all') {
      query += ' AND p.category_id = @category_id';
      params.category_id = parseInt(category_id);
    }

    if (search) {
      query += ' AND (p.name LIKE @search OR p.description LIKE @search)';
      params.search = `%${search}%`;
    }

    switch (sort) {
      case 'price-low':
        query += ' ORDER BY p.price ASC';
        break;
      case 'price-high':
        query += ' ORDER BY p.price DESC';
        break;
      case 'rating':
        query += ' ORDER BY p.rating DESC';
        break;
      case 'newest':
      default:
        query += ' ORDER BY p.created_at DESC';
    }

    query += ' OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY';
    params.offset = parseInt(offset);
    params.limit = parseInt(limit);

    const result = await executeQuery(query, params);
    const products = result.recordset || [];

    res.json({
      success: true,
      products,
      total: products.length,
    });
  } catch (error) {
    logger.error('Error fetching products:', error);
    // Return empty products if table doesn't exist yet
    res.json({ success: true, products: [], total: 0 });
  }
});

/**
 * GET /api/categories
 * Get all product categories
 */
router.get('/categories', async (req, res) => {
  try {
    const result = await executeQuery('SELECT * FROM Categories ORDER BY name');
    res.json({ success: true, categories: result.recordset || [] });
  } catch (error) {
    logger.error('Error fetching categories:', error);
    res.json({ success: true, categories: [] });
  }
});

/**
 * GET /api/products/:id
 */
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await executeQuery(
      `SELECT p.*, c.name as category_name FROM Products p
       LEFT JOIN Categories c ON p.category_id = c.id
       WHERE p.id = @id`,
      { id: parseInt(id) }
    );
    const product = result.recordset[0];
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
    res.json({ success: true, product });
  } catch (error) {
    logger.error('Error fetching product:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch product' });
  }
});

module.exports = router;
