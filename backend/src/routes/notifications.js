const express = require('express');
const router = express.Router();
const { executeQuery } = require('../config/db');
const { authenticate } = require('../middleware/auth');
const logger = require('../utils/logger');

/**
 * GET /api/notifications
 * Get notifications for authenticated user
 */
router.get('/', authenticate, async (req, res) => {
  try {
    const userId = req.user.id;
    let notifications = [];
    try {
      const result = await executeQuery(
        `SELECT * FROM Notifications WHERE user_id = @userId ORDER BY created_at DESC`,
        { userId }
      );
      notifications = result.recordset || [];
    } catch (e) {
      // Table might not exist
    }
    res.json({ success: true, notifications });
  } catch (error) {
    logger.error('Error fetching notifications:', error);
    res.json({ success: true, notifications: [] });
  }
});

/**
 * PATCH /api/notifications/:id/read
 */
router.patch('/:id/read', authenticate, async (req, res) => {
  try {
    const { id } = req.params;
    try {
      await executeQuery(
        'UPDATE Notifications SET is_read = 1 WHERE id = @id AND user_id = @userId',
        { id: parseInt(id), userId: req.user.id }
      );
    } catch (e) { /* ignore */ }
    res.json({ success: true, message: 'Notification marked as read' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to update notification' });
  }
});

module.exports = router;
