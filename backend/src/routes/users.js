const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { authenticate } = require('../middleware/auth');
const { uploadSingleImage } = require('../middleware/upload');

router.use(authenticate); // Require authentication for all user routes

router.get('/dashboard', userController.getUserDashboard);
router.get('/profile', userController.getUserProfile);
router.put('/profile', userController.updateProfile);
router.post('/avatar', uploadSingleImage('avatar', 'avatars'), userController.updateAvatar);
router.post('/change-password', userController.changePassword);

router.get('/wishlist', userController.getWishlist);
router.post('/wishlist/:productId', userController.addToWishlist);
router.delete('/wishlist/:productId', userController.removeFromWishlist);

router.get('/notifications', userController.getUserNotifications);
router.patch('/notifications/read-all', userController.markAllNotificationsRead);
router.patch('/notifications/:id/read', userController.markNotificationRead);
router.delete('/notifications/:id', userController.deleteNotification);

router.get('/images', userController.getUploadedImages);

// Keep this last so it doesn't match specific paths like /dashboard
router.get('/:id', userController.getUserProfile); 

module.exports = router;
