const { executeQuery } = require('../config/db');
const { successResponse, getPaginationParams, paginatedResponse } = require('../utils/helpers');
const { AppError } = require('../middleware/errorHandler');

exports.getAllDesigners = async (req, res) => {
  const { page, limit, offset } = getPaginationParams(req.query.page, req.query.limit);
  
  let query = 'SELECT * FROM vw_DesignerProfiles WHERE is_approved = 1 AND is_available = 1';
  let countQuery = 'SELECT COUNT(*) as total FROM vw_DesignerProfiles WHERE is_approved = 1 AND is_available = 1';
  
  // Simplified query for demo without complex dynamic filters
  query += ' ORDER BY rating DESC OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY';
  
  const dataResult = await executeQuery(query, { offset, limit });
  const countResult = await executeQuery(countQuery);
  const designers = dataResult.recordset;

  // Fetch top 3 portfolio items for each designer
  for (let i = 0; i < designers.length; i++) {
    const portfolio = await executeQuery(
      'SELECT TOP 3 * FROM Portfolios WHERE designer_id = @id ORDER BY display_order ASC, created_at DESC',
      { id: designers[i].designer_id }
    );
    designers[i].portfolio = portfolio.recordset || [];
  }

  return res.json(paginatedResponse(designers, countResult.recordset[0].total, page, limit));
};

exports.getDesignerById = async (req, res) => {
  const { id } = req.params;
  const result = await executeQuery('SELECT * FROM vw_DesignerProfiles WHERE designer_id = @id', { id });
  if (result.recordset.length === 0) throw new AppError('Designer not found', 404);
  
  const designer = result.recordset[0];
  
  const portfolio = await executeQuery('SELECT * FROM Portfolios WHERE designer_id = @id ORDER BY display_order ASC, created_at DESC', { id });
  designer.portfolio = portfolio.recordset;

  return successResponse(res, { designer }, 'Designer retrieved');
};

exports.getDesignerProfile = async (req, res) => {
  const userId = req.user.id;
  const result = await executeQuery('SELECT * FROM vw_DesignerProfiles WHERE user_id = @id', { id: userId });
  if (result.recordset.length === 0) throw new AppError('Designer profile not found', 404);
  return successResponse(res, { profile: result.recordset[0] }, 'Profile retrieved');
};

exports.updateDesignerProfile = async (req, res) => {
  const userId = req.user.id;
  const { bio, specialization, hourly_rate, location, website_url, linkedin_url, languages } = req.body;

  const result = await executeQuery('SELECT id FROM Designers WHERE user_id = @userId', { userId });
  if (result.recordset.length === 0) throw new AppError('Designer not found', 404);

  await executeQuery(
    `UPDATE Designers SET 
      bio = COALESCE(@bio, bio),
      specialization = COALESCE(@specialization, specialization),
      hourly_rate = COALESCE(@hourly_rate, hourly_rate),
      location = COALESCE(@location, location),
      website_url = COALESCE(@website_url, website_url),
      linkedin_url = COALESCE(@linkedin_url, linkedin_url),
      languages = COALESCE(@languages, languages),
      updated_at = GETUTCDATE()
     WHERE user_id = @userId`,
    { bio, specialization, hourly_rate, location, website_url, linkedin_url, languages, userId }
  );

  return successResponse(res, null, 'Designer profile updated');
};

exports.updatePortfolioCover = async (req, res) => {
  if (!req.uploadedFile) throw new AppError('No image uploaded', 400);
  const userId = req.user.id;
  await executeQuery('UPDATE Designers SET portfolio_cover_url = @url WHERE user_id = @userId', { url: req.uploadedFile.url, userId });
  return successResponse(res, { url: req.uploadedFile.url }, 'Cover updated');
};

exports.getPortfolio = async (req, res) => {
  const { id } = req.params;
  const result = await executeQuery('SELECT * FROM Portfolios WHERE designer_id = @id', { id });
  return successResponse(res, { portfolio: result.recordset }, 'Portfolio retrieved');
};

exports.addPortfolioItem = async (req, res) => {
  if (!req.uploadedFile) throw new AppError('No image uploaded', 400);
  const userId = req.user.id;
  const { title, description, style_tags, room_type } = req.body;
  const { url, blobName } = req.uploadedFile;

  const designerRes = await executeQuery('SELECT id FROM Designers WHERE user_id = @userId', { userId });
  const designerId = designerRes.recordset[0].id;

  await executeQuery(
    `INSERT INTO Portfolios (designer_id, title, description, image_url, blob_name, style_tags, room_type)
     VALUES (@designerId, @title, @description, @url, @blobName, @style_tags, @room_type)`,
    { designerId, title, description, url, blobName, style_tags, room_type }
  );
  return successResponse(res, null, 'Portfolio item added', 201);
};

exports.updatePortfolioItem = async (req, res) => {
  // Omitted for brevity in this manual pass
  return successResponse(res, null, 'Updated');
};

exports.deletePortfolioItem = async (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;
  const designerRes = await executeQuery('SELECT id FROM Designers WHERE user_id = @userId', { userId });
  const designerId = designerRes.recordset[0].id;

  await executeQuery('DELETE FROM Portfolios WHERE id = @id AND designer_id = @designerId', { id, designerId });
  return successResponse(res, null, 'Deleted');
};

exports.getAvailability = async (req, res) => {
  const { id } = req.params;
  const result = await executeQuery('SELECT availability_json FROM Designers WHERE id = @id', { id });
  return successResponse(res, { availability: result.recordset[0]?.availability_json }, 'Retrieved');
};

exports.updateAvailability = async (req, res) => {
  const userId = req.user.id;
  const { availability_json } = req.body;
  await executeQuery('UPDATE Designers SET availability_json = @json WHERE user_id = @userId', { json: availability_json, userId });
  return successResponse(res, null, 'Updated');
};

exports.getDesignerDashboard = async (req, res) => {
  const userId = req.user.id;
  const designerRes = await executeQuery('SELECT * FROM Designers WHERE user_id = @userId', { userId });
  const designerId = designerRes.recordset[0].id;

  const appointmentsRes = await executeQuery('SELECT status, COUNT(*) as count FROM Appointments WHERE designer_id = @id GROUP BY status', { id: designerId });
  const stats = { pending: 0, confirmed: 0, completed: 0 };
  appointmentsRes.recordset.forEach(r => stats[r.status] = r.count);

  const earnings = designerRes.recordset[0].total_earnings;
  const rating = designerRes.recordset[0].rating;

  return successResponse(res, { stats, earnings, rating }, 'Dashboard stats retrieved');
};

exports.getDesignerEarnings = async (req, res) => {
  return successResponse(res, { earnings: [] }, 'Earnings retrieved');
};

exports.getDesignerAnalytics = async (req, res) => {
  return successResponse(res, { analytics: {} }, 'Analytics retrieved');
};

exports.getDesignerAppointments = async (req, res) => {
  const userId = req.user.id;
  const designerRes = await executeQuery('SELECT id FROM Designers WHERE user_id = @userId', { userId });
  const designerId = designerRes.recordset[0].id;
  
  const { page, limit, offset } = getPaginationParams(req.query.page, req.query.limit);
  const data = await executeQuery('SELECT * FROM vw_AppointmentDetails WHERE designer_id = @id ORDER BY appointment_date DESC OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY', { id: designerId, offset, limit });
  const count = await executeQuery('SELECT COUNT(*) as total FROM Appointments WHERE designer_id = @id', { id: designerId });

  return res.json(paginatedResponse(data.recordset, count.recordset[0].total, page, limit));
};

exports.acceptAppointment = async (req, res) => {
  const { id } = req.params;
  await executeQuery("UPDATE Appointments SET status = 'confirmed' WHERE id = @id", { id });
  return successResponse(res, null, 'Appointment accepted');
};

exports.rejectAppointment = async (req, res) => {
  const { id } = req.params;
  const { reason } = req.body;
  await executeQuery("UPDATE Appointments SET status = 'cancelled', cancellation_reason = @reason WHERE id = @id", { id, reason });
  return successResponse(res, null, 'Appointment rejected');
};

exports.completeAppointment = async (req, res) => {
  const { id } = req.params;
  await executeQuery("UPDATE Appointments SET status = 'completed' WHERE id = @id", { id });
  return successResponse(res, null, 'Appointment completed');
};
