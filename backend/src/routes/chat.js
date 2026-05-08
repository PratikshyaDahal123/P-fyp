import express from 'express';
import { getMessages, sendMessage, getUnreadCounts, aiAssistant } from '../controllers/chatController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();
router.use(protect);

router.post('/ai-assistant',                   aiAssistant);
router.get('/unread-counts',                   getUnreadCounts);
router.get('/:consultationId/messages',        getMessages);
router.post('/:consultationId/messages',       sendMessage);

export default router;
