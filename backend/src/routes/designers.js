const express = require('express');
const router = express.Router();
const designerController = require('../controllers/designerController');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/roleGuard');
const { uploadSingleImage } = require('../middleware/upload');

// Public routes
router.get('/', designerController.getAllDesigners);
router.get('/:id', designerController.getDesignerById);
router.get('/:id/portfolio', designerController.getPortfolio);
router.get('/:id/availability', designerController.getAvailability);

// Authenticated Designer Routes
router.use(authenticate);
router.use(authorize('designer'));

router.get('/me/profile', designerController.getDesignerProfile);
router.put('/me/profile', designerController.updateDesignerProfile);
router.post('/me/portfolio-cover', uploadSingleImage('cover', 'portfolios'), designerController.updatePortfolioCover);

router.post('/me/portfolio', uploadSingleImage('image', 'portfolios'), designerController.addPortfolioItem);
router.put('/me/portfolio/:id', designerController.updatePortfolioItem);
router.delete('/me/portfolio/:id', designerController.deletePortfolioItem);

router.put('/me/availability', designerController.updateAvailability);

router.get('/me/dashboard', designerController.getDesignerDashboard);
router.get('/me/earnings', designerController.getDesignerEarnings);
router.get('/me/analytics', designerController.getDesignerAnalytics);
router.get('/me/appointments', designerController.getDesignerAppointments);

router.patch('/me/appointments/:id/accept', designerController.acceptAppointment);
router.patch('/me/appointments/:id/reject', designerController.rejectAppointment);
router.patch('/me/appointments/:id/complete', designerController.completeAppointment);

module.exports = router;
