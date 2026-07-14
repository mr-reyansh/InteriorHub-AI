const express = require('express');
const router = express.Router();
const chatController = require('../controllers/chatController');
const { authenticate } = require('../middleware/auth');
const { uploadSingleImage } = require('../middleware/upload');

router.use(authenticate);

router.post('/', chatController.getOrCreateChat);
router.get('/', chatController.getUserChats);
router.get('/:id', chatController.getChatById);
router.get('/:id/messages', chatController.getChatMessages);
router.post('/:id/messages', chatController.sendMessage);
router.post('/:id/messages/file', uploadSingleImage('file', 'chats'), chatController.sendFileMessage);
router.patch('/:id/read', chatController.markMessagesRead);

module.exports = router;
