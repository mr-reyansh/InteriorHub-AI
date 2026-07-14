const express = require('express');
const router = express.Router();
const { query: validateQuery, validationResult } = require('express-validator');
const { executeQuery, getPool } = require('../config/db');
const { authenticate } = require('../middleware/auth');
const logger = require('../utils/logger');

// Helper: raw query via pool (for complex dynamic queries)
async function rawQuery(sql, inputs = {}) {
  const pool = getPool();
  const request = pool.request();
  for (const [key, val] of Object.entries(inputs)) {
    request.input(key, val);
  }
  return request.query(sql);
}

/**
 * GET /api/portfolios
 */
router.get('/', [
  validateQuery('limit').optional().isInt({ min: 1, max: 100 }),
  validateQuery('offset').optional().isInt({ min: 0 }),
  validateQuery('designer_id').optional().isInt(),
  validateQuery('style').optional().isString(),
  validateQuery('room_type').optional().isString(),
  validateQuery('sort').optional().isIn(['featured', 'newest', 'rating'])
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { limit = 20, offset = 0, designer_id, style, room_type, sort = 'newest' } = req.query;

    let sql = `
      SELECT 
        p.*,
        d.user_id as designer_user_id,
        u.name as designer_name,
        u.avatar_url as designer_avatar
      FROM Portfolios p
      JOIN Designers d ON p.designer_id = d.id
      JOIN Users u ON d.user_id = u.id
      WHERE 1=1
    `;

    const params = {};

    if (designer_id) {
      sql += ' AND p.designer_id = @designer_id';
      params.designer_id = parseInt(designer_id);
    }

    if (style) {
      sql += ' AND p.style_tags LIKE @style';
      params.style = `%"${style}"%`;
    }

    if (room_type) {
      sql += ' AND LOWER(p.room_type) = LOWER(@room_type)';
      params.room_type = room_type;
    }

    switch (sort) {
      case 'featured':
        sql += ' ORDER BY p.is_featured DESC, p.display_order ASC';
        break;
      case 'rating':
        sql += ' ORDER BY d.rating DESC';
        break;
      case 'newest':
      default:
        sql += ' ORDER BY p.created_at DESC';
    }

    sql += ' OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY';
    params.offset = parseInt(offset);
    params.limit = parseInt(limit);

    const result = await rawQuery(sql, params);
    const portfolios = result.recordset || [];

    // Count query
    let countSql = 'SELECT COUNT(*) as total FROM Portfolios WHERE 1=1';
    const countParams = {};

    if (designer_id) {
      countSql += ' AND designer_id = @designer_id';
      countParams.designer_id = parseInt(designer_id);
    }
    if (style) {
      countSql += ' AND style_tags LIKE @style';
      countParams.style = `%"${style}"%`;
    }
    if (room_type) {
      countSql += ' AND LOWER(room_type) = LOWER(@room_type)';
      countParams.room_type = room_type;
    }

    const countResult = await rawQuery(countSql, countParams);
    const total = countResult.recordset[0]?.total || 0;

    res.json({
      success: true,
      portfolios: portfolios.map(p => ({
        ...p,
        style_tags: p.style_tags
          ? (typeof p.style_tags === 'string' ? JSON.parse(p.style_tags) : p.style_tags)
          : []
      })),
      pagination: {
        total,
        limit: parseInt(limit),
        offset: parseInt(offset),
        hasMore: parseInt(offset) + parseInt(limit) < total
      }
    });
  } catch (error) {
    logger.error('Error fetching portfolios:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch portfolios' });
  }
});

/**
 * GET /api/portfolios/:id
 */
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await rawQuery(`
      SELECT 
        p.*,
        d.user_id as designer_user_id,
        u.name as designer_name,
        u.avatar_url as designer_avatar,
        d.rating as designer_rating,
        d.total_reviews as designer_reviews
      FROM Portfolios p
      JOIN Designers d ON p.designer_id = d.id
      JOIN Users u ON d.user_id = u.id
      WHERE p.id = @id
    `, { id: parseInt(id) });

    const portfolio = result.recordset[0];

    if (!portfolio) {
      return res.status(404).json({ success: false, message: 'Portfolio not found' });
    }

    res.json({
      success: true,
      portfolio: {
        ...portfolio,
        style_tags: portfolio.style_tags
          ? (typeof portfolio.style_tags === 'string' ? JSON.parse(portfolio.style_tags) : portfolio.style_tags)
          : []
      }
    });
  } catch (error) {
    logger.error('Error fetching portfolio:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch portfolio' });
  }
});

/**
 * POST /api/portfolios
 */
router.post('/', authenticate, async (req, res) => {
  try {
    const { title, description, image_url, blob_name, style_tags, room_type, project_cost, project_year } = req.body;
    const userId = req.user.id;

    const designerResult = await rawQuery(
      'SELECT id FROM Designers WHERE user_id = @userId',
      { userId }
    );

    if (!designerResult.recordset[0]) {
      return res.status(403).json({ success: false, message: 'Only designers can create portfolios' });
    }

    const designerId = designerResult.recordset[0].id;

    await rawQuery(`
      INSERT INTO Portfolios (designer_id, title, description, image_url, blob_name, style_tags, room_type, project_cost, project_year)
      VALUES (@designerId, @title, @description, @image_url, @blob_name, @style_tags, @room_type, @project_cost, @project_year)
    `, {
      designerId,
      title,
      description,
      image_url,
      blob_name,
      style_tags: JSON.stringify(style_tags || []),
      room_type,
      project_cost,
      project_year
    });

    res.status(201).json({ success: true, message: 'Portfolio created successfully' });
  } catch (error) {
    logger.error('Error creating portfolio:', error);
    res.status(500).json({ success: false, message: 'Failed to create portfolio' });
  }
});

/**
 * PUT /api/portfolios/:id
 */
router.put('/:id', authenticate, async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, style_tags, room_type, project_cost, project_year, is_featured } = req.body;
    const userId = req.user.id;

    const portfolioResult = await rawQuery(`
      SELECT p.* FROM Portfolios p
      JOIN Designers d ON p.designer_id = d.id
      WHERE p.id = @id AND d.user_id = @userId
    `, { id: parseInt(id), userId });

    if (!portfolioResult.recordset[0]) {
      return res.status(403).json({ success: false, message: 'Unauthorized' });
    }

    await rawQuery(`
      UPDATE Portfolios 
      SET title = @title, description = @description, style_tags = @style_tags,
          room_type = @room_type, project_cost = @project_cost, project_year = @project_year, is_featured = @is_featured
      WHERE id = @id
    `, {
      title, description,
      style_tags: JSON.stringify(style_tags || []),
      room_type, project_cost, project_year, is_featured,
      id: parseInt(id)
    });

    res.json({ success: true, message: 'Portfolio updated successfully' });
  } catch (error) {
    logger.error('Error updating portfolio:', error);
    res.status(500).json({ success: false, message: 'Failed to update portfolio' });
  }
});

/**
 * DELETE /api/portfolios/:id
 */
router.delete('/:id', authenticate, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const portfolioResult = await rawQuery(`
      SELECT p.* FROM Portfolios p
      JOIN Designers d ON p.designer_id = d.id
      WHERE p.id = @id AND d.user_id = @userId
    `, { id: parseInt(id), userId });

    if (!portfolioResult.recordset[0]) {
      return res.status(403).json({ success: false, message: 'Unauthorized' });
    }

    await rawQuery('DELETE FROM Portfolios WHERE id = @id', { id: parseInt(id) });
    res.json({ success: true, message: 'Portfolio deleted successfully' });
  } catch (error) {
    logger.error('Error deleting portfolio:', error);
    res.status(500).json({ success: false, message: 'Failed to delete portfolio' });
  }
});

module.exports = router;
