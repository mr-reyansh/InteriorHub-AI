const express = require('express');
const router = express.Router();
const { executeQuery } = require('../config/db');
const logger = require('../utils/logger');

/**
 * GET /api/categories
 */
router.get('/', async (req, res) => {
  try {
    const result = await executeQuery('SELECT * FROM Categories ORDER BY name');
    res.json({ success: true, categories: result.recordset || [] });
  } catch (error) {
    logger.error('Error fetching categories:', error);
    res.json({ success: true, categories: [] });
  }
});

module.exports = router;
