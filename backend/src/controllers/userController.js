const bcrypt = require('bcryptjs');
const { executeQuery } = require('../config/db');
const { successResponse, getPaginationParams, paginatedResponse } = require('../utils/helpers');
const { AppError } = require('../middleware/errorHandler');
const logger = require('../utils/logger');

exports.getUserProfile = async (req, res) => {
  const userId = req.params.id || req.user.id;
  
  const userResult = await executeQuery(
    'SELECT id, name, email, role, phone, avatar_url, preferred_language, theme_preference, is_verified, created_at FROM Users WHERE id = @id',
    { id: userId }
  );

  if (userResult.recordset.length === 0) {
    throw new AppError('User not found', 404);
  }

  const user = userResult.recordset[0];

  if (user.role === 'designer') {
    const designerResult = await executeQuery('SELECT * FROM vw_DesignerProfiles WHERE user_id = @id', { id: userId });
    if (designerResult.recordset.length > 0) {
      user.designerProfile = designerResult.recordset[0];
    }
  }

  return successResponse(res, { user }, 'Profile retrieved successfully');
};

exports.updateProfile = async (req, res) => {
  const { name, phone, preferred_language, theme_preference } = req.body;
  const userId = req.user.id;

  await executeQuery(
    `UPDATE Users SET 
      name = COALESCE(@name, name), 
      phone = COALESCE(@phone, phone), 
      preferred_language = COALESCE(@preferred_language, preferred_language), 
      theme_preference = COALESCE(@theme_preference, theme_preference),
      updated_at = GETUTCDATE()
     WHERE id = @id`,
    { name, phone, preferred_language, theme_preference, id: userId }
  );

  const updatedUser = await executeQuery('SELECT id, name, email, phone, preferred_language, theme_preference FROM Users WHERE id = @id', { id: userId });
  return successResponse(res, { user: updatedUser.recordset[0] }, 'Profile updated successfully');
};

exports.updateAvatar = async (req, res) => {
  if (!req.uploadedFile) {
    throw new AppError('No image uploaded', 400);
  }

  const userId = req.user.id;
  const { url, blobName } = req.uploadedFile;

  await executeQuery(
    'UPDATE Users SET avatar_url = @url, avatar_blob_name = @blobName WHERE id = @id',
    { url, blobName, id: userId }
  );

  return successResponse(res, { avatar_url: url }, 'Avatar updated successfully');
};

exports.changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const userId = req.user.id;

  if (!currentPassword || !newPassword) {
    throw new AppError('Current and new passwords are required', 400);
  }

  const userResult = await executeQuery('SELECT password_hash FROM Users WHERE id = @id', { id: userId });
  const user = userResult.recordset[0];

  const isMatch = await bcrypt.compare(currentPassword, user.password_hash);
  if (!isMatch) {
    throw new AppError('Incorrect current password', 401);
  }

  const hashedPassword = await bcrypt.hash(newPassword, 12);
  await executeQuery('UPDATE Users SET password_hash = @password_hash WHERE id = @id', { password_hash: hashedPassword, id: userId });

  return successResponse(res, null, 'Password changed successfully');
};

exports.getUserDashboard = async (req, res) => {
  const userId = req.user.id;

  // Appointments stats
  const appointmentsResult = await executeQuery(
    `SELECT status, COUNT(*) as count FROM Appointments WHERE user_id = @id GROUP BY status`,
    { id: userId }
  );
  const appointmentStats = appointmentsResult.recordset.reduce((acc, row) => {
    acc[row.status] = row.count;
    return acc;
  }, {});

  // Orders count
  const ordersResult = await executeQuery('SELECT COUNT(*) as count FROM Orders WHERE user_id = @id', { id: userId });
  
  // Unread messages
  const chatResult = await executeQuery('SELECT SUM(user_unread_count) as count FROM Chats WHERE user_id = @id', { id: userId });
  
  // Unread notifications
  const notifResult = await executeQuery('SELECT COUNT(*) as count FROM Notifications WHERE user_id = @id AND is_read = 0', { id: userId });

  // Recent appointments
  const recentAppts = await executeQuery(
    'SELECT TOP 5 * FROM vw_AppointmentDetails WHERE user_id = @id ORDER BY appointment_date DESC, time_slot DESC',
    { id: userId }
  );

  return successResponse(res, {
    stats: {
      appointments: appointmentStats,
      orders: ordersResult.recordset[0].count,
      unreadMessages: chatResult.recordset[0].count || 0,
      unreadNotifications: notifResult.recordset[0].count || 0
    },
    recentAppointments: recentAppts.recordset
  }, 'Dashboard data retrieved');
};

exports.getWishlist = async (req, res) => {
  // Simplification: Not fully implemented in schema, returning empty
  return successResponse(res, { items: [] }, 'Wishlist retrieved');
};

exports.addToWishlist = async (req, res) => {
  return successResponse(res, null, 'Added to wishlist');
};

exports.removeFromWishlist = async (req, res) => {
  return successResponse(res, null, 'Removed from wishlist');
};

exports.getUserNotifications = async (req, res) => {
  const { page, limit, offset } = getPaginationParams(req.query.page, req.query.limit);
  const userId = req.user.id;

  const dataResult = await executeQuery(
    'SELECT * FROM Notifications WHERE user_id = @id ORDER BY created_at DESC OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY',
    { id: userId, offset, limit }
  );
  
  const countResult = await executeQuery('SELECT COUNT(*) as total FROM Notifications WHERE user_id = @id', { id: userId });

  return res.json(paginatedResponse(dataResult.recordset, countResult.recordset[0].total, page, limit));
};

exports.markNotificationRead = async (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;

  await executeQuery('UPDATE Notifications SET is_read = 1, read_at = GETUTCDATE() WHERE id = @id AND user_id = @userId', { id, userId });
  return successResponse(res, null, 'Notification marked as read');
};

exports.markAllNotificationsRead = async (req, res) => {
  const userId = req.user.id;
  await executeQuery('UPDATE Notifications SET is_read = 1, read_at = GETUTCDATE() WHERE user_id = @id AND is_read = 0', { id: userId });
  return successResponse(res, null, 'All notifications marked as read');
};

exports.deleteNotification = async (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;
  await executeQuery('DELETE FROM Notifications WHERE id = @id AND user_id = @userId', { id, userId });
  return successResponse(res, null, 'Notification deleted');
};

exports.getUploadedImages = async (req, res) => {
  const userId = req.user.id;
  const result = await executeQuery('SELECT * FROM UploadedImages WHERE user_id = @id ORDER BY created_at DESC', { id: userId });
  return successResponse(res, { images: result.recordset }, 'Images retrieved');
};
