const express = require('express');
const router = express.Router();
const appointmentController = require('../controllers/appointmentController');
const { authenticate } = require('../middleware/auth');
const { uploadMultipleImages } = require('../middleware/upload');

router.use(authenticate);

router.post('/', appointmentController.bookAppointment);
router.get('/', appointmentController.getUserAppointments); // base route alias
router.get('/my', appointmentController.getUserAppointments);
router.get('/available-slots', appointmentController.getAvailableSlots);
router.get('/:id', appointmentController.getAppointmentById);
router.patch('/:id/cancel', appointmentController.cancelAppointment);
router.patch('/:id/reschedule', appointmentController.rescheduleAppointment);
router.patch('/:id/notes', appointmentController.updateNotes);

router.post('/:id/images', uploadMultipleImages('images', 10, 'rooms'), appointmentController.uploadRoomImages);
router.get('/:id/images', appointmentController.getAppointmentImages);

router.post('/:id/meeting', appointmentController.generateMeetingLink);

module.exports = router;
