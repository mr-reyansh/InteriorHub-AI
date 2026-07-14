/**
 * Socket.IO Configuration
 * Real-time chat with JWT authentication, room-based messaging,
 * typing indicators, read receipts, and online presence tracking.
 */

const jwt = require('jsonwebtoken');
const logger = require('../utils/logger');

// Track online users: { userId: socketId }
const onlineUsers = new Map();

/**
 * Initialize Socket.IO with authentication middleware and event handlers.
 * @param {import('socket.io').Server} io - Socket.IO server instance
 */
const initializeSocketIO = (io) => {
  // ─── JWT Authentication Middleware ─────────────────────────────────────────
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token || socket.handshake.headers?.authorization?.split(' ')[1];

    if (!token) {
      return next(new Error('Authentication token required'));
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.id;
      socket.userRole = decoded.role;
      socket.userName = decoded.name;
      next();
    } catch (error) {
      next(new Error('Invalid or expired token'));
    }
  });

  // ─── Connection Handler ───────────────────────────────────────────────────
  io.on('connection', (socket) => {
    const userId = socket.userId;
    logger.info(`Socket connected: User ${userId} (${socket.id})`);

    // Register user as online
    onlineUsers.set(String(userId), socket.id);
    io.emit('user:online', { userId, timestamp: new Date() });

    // ─── Chat Room Events ───────────────────────────────────────────────────
    socket.on('chat:join', ({ chatId }) => {
      socket.join(`chat:${chatId}`);
      logger.debug(`User ${userId} joined chat room: ${chatId}`);
    });

    socket.on('chat:leave', ({ chatId }) => {
      socket.leave(`chat:${chatId}`);
    });

    socket.on('chat:message', async ({ chatId, content, tempId }) => {
      try {
        // Broadcast to chat room (sender gets it back for confirmation)
        io.to(`chat:${chatId}`).emit('chat:message:new', {
          chatId,
          senderId: userId,
          senderName: socket.userName,
          content,
          tempId,
          sentAt: new Date(),
        });
      } catch (error) {
        socket.emit('chat:error', { message: 'Failed to send message' });
      }
    });

    socket.on('chat:typing:start', ({ chatId }) => {
      socket.to(`chat:${chatId}`).emit('chat:typing', {
        chatId,
        userId,
        userName: socket.userName,
        isTyping: true,
      });
    });

    socket.on('chat:typing:stop', ({ chatId }) => {
      socket.to(`chat:${chatId}`).emit('chat:typing', {
        chatId,
        userId,
        isTyping: false,
      });
    });

    socket.on('chat:read', ({ chatId, messageIds }) => {
      socket.to(`chat:${chatId}`).emit('chat:message:read', {
        chatId,
        readBy: userId,
        messageIds,
        readAt: new Date(),
      });
    });

    // ─── Notification Events ────────────────────────────────────────────────
    socket.on('notification:subscribe', () => {
      socket.join(`notifications:${userId}`);
    });

    // ─── Video Call Events ──────────────────────────────────────────────────
    socket.on('video:call:invite', ({ targetUserId, roomId, callerName }) => {
      const targetSocketId = onlineUsers.get(String(targetUserId));
      if (targetSocketId) {
        io.to(targetSocketId).emit('video:call:incoming', {
          roomId,
          callerId: userId,
          callerName: socket.userName,
        });
      }
    });

    socket.on('video:call:accept', ({ targetUserId, roomId }) => {
      const targetSocketId = onlineUsers.get(String(targetUserId));
      if (targetSocketId) {
        io.to(targetSocketId).emit('video:call:accepted', { roomId });
      }
    });

    socket.on('video:call:reject', ({ targetUserId, roomId }) => {
      const targetSocketId = onlineUsers.get(String(targetUserId));
      if (targetSocketId) {
        io.to(targetSocketId).emit('video:call:rejected', { roomId });
      }
    });

    socket.on('video:call:end', ({ targetUserId, roomId }) => {
      const targetSocketId = onlineUsers.get(String(targetUserId));
      if (targetSocketId) {
        io.to(targetSocketId).emit('video:call:ended', { roomId });
      }
    });

    // ─── Appointment Events ─────────────────────────────────────────────────
    socket.on('appointment:status:update', ({ targetUserId, appointmentId, status }) => {
      const targetSocketId = onlineUsers.get(String(targetUserId));
      if (targetSocketId) {
        io.to(targetSocketId).emit('appointment:updated', { appointmentId, status });
      }
    });

    // ─── Disconnect ─────────────────────────────────────────────────────────
    socket.on('disconnect', (reason) => {
      onlineUsers.delete(String(userId));
      io.emit('user:offline', { userId, timestamp: new Date() });
      logger.info(`Socket disconnected: User ${userId} (${reason})`);
    });
  });

  logger.info('Socket.IO initialized with real-time chat, video, and notification support');
};

/**
 * Emit a notification to a specific user via Socket.IO.
 */
const emitToUser = (io, userId, event, data) => {
  io.to(`notifications:${userId}`).emit(event, data);
};

/**
 * Get list of currently online user IDs.
 */
const getOnlineUsers = () => Array.from(onlineUsers.keys());

module.exports = { initializeSocketIO, emitToUser, getOnlineUsers };
