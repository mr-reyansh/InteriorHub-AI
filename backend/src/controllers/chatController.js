const { executeQuery } = require('../config/db');
const { successResponse, getPaginationParams, paginatedResponse } = require('../utils/helpers');
const { AppError } = require('../middleware/errorHandler');

exports.getOrCreateChat = async (req, res) => {
  const userId = req.user.id;
  const { designer_id, appointment_id } = req.body;
  
  let chat = await executeQuery('SELECT * FROM Chats WHERE user_id = @uid AND designer_id = @did', { uid: userId, did: designer_id });
  
  if (chat.recordset.length === 0) {
    chat = await executeQuery(
      'INSERT INTO Chats (user_id, designer_id, appointment_id) OUTPUT INSERTED.* VALUES (@uid, @did, @aid)',
      { uid: userId, did: designer_id, aid: appointment_id || null }
    );
  }
  
  return successResponse(res, { chat: chat.recordset[0] }, 'Chat retrieved');
};

exports.getUserChats = async (req, res) => {
  const userId = req.user.id;
  const isDesigner = req.user.role === 'designer';
  
  let query = '';
  if (isDesigner) {
    const designerRes = await executeQuery('SELECT id FROM Designers WHERE user_id = @uid', { uid: userId });
    const designerId = designerRes.recordset[0].id;
    query = `
      SELECT c.*, u.name as other_name, u.avatar_url as other_avatar
      FROM Chats c
      JOIN Users u ON c.user_id = u.id
      WHERE c.designer_id = @did ORDER BY c.last_message_at DESC
    `;
    const chats = await executeQuery(query, { did: designerId });
    return successResponse(res, { chats: chats.recordset }, 'Chats retrieved');
  } else {
    query = `
      SELECT c.*, du.name as other_name, du.avatar_url as other_avatar
      FROM Chats c
      JOIN Designers d ON c.designer_id = d.id
      JOIN Users du ON d.user_id = du.id
      WHERE c.user_id = @uid ORDER BY c.last_message_at DESC
    `;
    const chats = await executeQuery(query, { uid: userId });
    return successResponse(res, { chats: chats.recordset }, 'Chats retrieved');
  }
};

exports.getChatById = async (req, res) => {
  const { id } = req.params;
  const chat = await executeQuery('SELECT * FROM Chats WHERE id = @id', { id });
  if (chat.recordset.length === 0) throw new AppError('Chat not found', 404);
  return successResponse(res, { chat: chat.recordset[0] }, 'Chat retrieved');
};

exports.getChatMessages = async (req, res) => {
  const { id } = req.params;
  const { page, limit, offset } = getPaginationParams(req.query.page, req.query.limit);
  
  const data = await executeQuery(
    'SELECT * FROM Messages WHERE chat_id = @id ORDER BY sent_at DESC OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY',
    { id, offset, limit }
  );
  
  // Mark as read based on role
  const userId = req.user.id;
  await executeQuery('UPDATE Messages SET is_read = 1, read_at = GETUTCDATE() WHERE chat_id = @id AND sender_id != @uid AND is_read = 0', { id, uid: userId });
  
  return successResponse(res, { messages: data.recordset }, 'Messages retrieved');
};

exports.sendMessage = async (req, res) => {
  const { id } = req.params;
  const { content } = req.body;
  const senderId = req.user.id;
  
  const msg = await executeQuery(
    'INSERT INTO Messages (chat_id, sender_id, content) OUTPUT INSERTED.* VALUES (@chatId, @senderId, @content)',
    { chatId: id, senderId, content }
  );
  
  await executeQuery('UPDATE Chats SET last_message = @content, last_message_at = GETUTCDATE() WHERE id = @id', { content, id });
  
  const io = req.app.get('io');
  if (io) {
    io.to(`chat:${id}`).emit('chat:message:new', msg.recordset[0]);
  }
  
  return successResponse(res, { message: msg.recordset[0] }, 'Message sent', 201);
};

exports.markMessagesRead = async (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;
  await executeQuery('UPDATE Messages SET is_read = 1, read_at = GETUTCDATE() WHERE chat_id = @id AND sender_id != @uid AND is_read = 0', { id, uid: userId });
  return successResponse(res, null, 'Marked as read');
};

exports.sendFileMessage = async (req, res) => {
  if (!req.uploadedFile) throw new AppError('No file uploaded', 400);
  const { id } = req.params;
  const senderId = req.user.id;
  const { url } = req.uploadedFile;
  
  const msg = await executeQuery(
    "INSERT INTO Messages (chat_id, sender_id, content, message_type, attachment_url) OUTPUT INSERTED.* VALUES (@chatId, @senderId, @content, 'image', @url)",
    { chatId: id, senderId, content: 'Sent an image', url }
  );
  
  await executeQuery('UPDATE Chats SET last_message = @content, last_message_at = GETUTCDATE() WHERE id = @id', { content: 'Sent an image', id });
  
  return successResponse(res, { message: msg.recordset[0] }, 'File sent', 201);
};
