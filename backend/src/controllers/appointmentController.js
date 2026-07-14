const { executeQuery } = require('../config/db');
const { successResponse, getPaginationParams, paginatedResponse } = require('../utils/helpers');
const { AppError } = require('../middleware/errorHandler');
const acsService = require('../services/acsService');
const emailService = require('../services/emailService');

const ALL_SLOTS = [
  '09:00-10:00', '10:00-11:00', '11:00-12:00', 
  '13:00-14:00', '14:00-15:00', '15:00-16:00', '16:00-17:00'
];

exports.bookAppointment = async (req, res) => {
  const userId = req.user.id;
  const { designer_id, appointment_date, time_slot, consultation_type, notes, room_type, budget_range } = req.body;

  // Check slot availability
  const slotCheck = await executeQuery(
    "SELECT id FROM Appointments WHERE designer_id = @did AND appointment_date = @date AND time_slot = @slot AND status != 'cancelled'",
    { did: designer_id, date: appointment_date, slot: time_slot }
  );

  if (slotCheck.recordset.length > 0) {
    throw new AppError('Time slot is already booked', 400);
  }

  const designerRes = await executeQuery('SELECT hourly_rate FROM Designers WHERE id = @id', { id: designer_id });
  const fee = designerRes.recordset[0]?.hourly_rate || 0;

  const result = await executeQuery(
    `INSERT INTO Appointments (user_id, designer_id, appointment_date, time_slot, consultation_type, notes, room_type, budget_range, fee)
     OUTPUT INSERTED.id
     VALUES (@user_id, @designer_id, @appointment_date, @time_slot, @consultation_type, @notes, @room_type, @budget_range, @fee)`,
    { user_id: userId, designer_id, appointment_date, time_slot, consultation_type, notes, room_type, budget_range, fee }
  );

  return successResponse(res, { appointment_id: result.recordset[0].id }, 'Appointment booked successfully', 201);
};

exports.getUserAppointments = async (req, res) => {
  const userId = req.user.id;
  const { page, limit, offset } = getPaginationParams(req.query.page, req.query.limit);

  const data = await executeQuery(
    'SELECT * FROM vw_AppointmentDetails WHERE user_id = @id ORDER BY appointment_date DESC OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY',
    { id: userId, offset, limit }
  );
  const count = await executeQuery('SELECT COUNT(*) as total FROM Appointments WHERE user_id = @id', { id: userId });

  return res.json(paginatedResponse(data.recordset, count.recordset[0].total, page, limit));
};

exports.getAppointmentById = async (req, res) => {
  const { id } = req.params;
  const result = await executeQuery('SELECT * FROM vw_AppointmentDetails WHERE id = @id', { id });
  if (result.recordset.length === 0) throw new AppError('Not found', 404);
  return successResponse(res, { appointment: result.recordset[0] }, 'Appointment retrieved');
};

exports.cancelAppointment = async (req, res) => {
  const { id } = req.params;
  const { reason } = req.body;
  await executeQuery("UPDATE Appointments SET status = 'cancelled', cancellation_reason = @reason WHERE id = @id", { id, reason });
  return successResponse(res, null, 'Cancelled');
};

exports.rescheduleAppointment = async (req, res) => {
  const { id } = req.params;
  const { appointment_date, time_slot } = req.body;
  await executeQuery('UPDATE Appointments SET appointment_date = @d, time_slot = @s WHERE id = @id', { d: appointment_date, s: time_slot, id });
  return successResponse(res, null, 'Rescheduled');
};

exports.getAvailableSlots = async (req, res) => {
  const { designerId, date } = req.query;
  const booked = await executeQuery(
    "SELECT time_slot FROM Appointments WHERE designer_id = @did AND appointment_date = @date AND status != 'cancelled'",
    { did: designerId, date }
  );
  const bookedSlots = booked.recordset.map(r => r.time_slot);
  const availableSlots = ALL_SLOTS.filter(s => !bookedSlots.includes(s));
  return successResponse(res, { availableSlots }, 'Slots retrieved');
};

exports.uploadRoomImages = async (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;
  if (!req.uploadedFiles || req.uploadedFiles.length === 0) throw new AppError('No images', 400);

  for (const file of req.uploadedFiles) {
    await executeQuery(
      `INSERT INTO UploadedImages (user_id, appointment_id, image_url, blob_name, file_size) 
       VALUES (@uid, @aid, @url, @name, @size)`,
      { uid: userId, aid: id, url: file.url, name: file.blobName, size: file.size }
    );
  }
  return successResponse(res, null, 'Images uploaded');
};

exports.getAppointmentImages = async (req, res) => {
  const { id } = req.params;
  const images = await executeQuery('SELECT * FROM UploadedImages WHERE appointment_id = @id', { id });
  return successResponse(res, { images: images.recordset }, 'Images retrieved');
};

exports.updateNotes = async (req, res) => {
  const { id } = req.params;
  const { notes } = req.body;
  await executeQuery('UPDATE Appointments SET user_notes = @notes WHERE id = @id', { notes, id });
  return successResponse(res, null, 'Notes updated');
};

exports.generateMeetingLink = async (req, res) => {
  const { id } = req.params;
  const meetingData = await acsService.createMeetingRoom(id);
  
  await executeQuery('UPDATE Appointments SET meeting_link = @link, acs_room_id = @roomId WHERE id = @id', 
    { link: meetingData.joinUrl, roomId: meetingData.roomId, id });
    
  return successResponse(res, { link: meetingData.joinUrl }, 'Meeting generated');
};
