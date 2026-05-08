import Message from '../models/Message.js';
import Consultation from '../models/Consultation.js';
import { GoogleGenAI } from '@google/genai';

// The client reads GEMINI_API_KEY from the environment.
const ai = new GoogleGenAI({});

// Helper: verify the requester is part of the consultation
const verifyAccess = async (consultationId, userId, role) => {
  const c = await Consultation.findById(consultationId);
  if (!c) return null;
  const isParty =
    c.user.toString()      === userId.toString() ||
    c.dietitian.toString() === userId.toString() ||
    role === 'admin';
  return isParty ? c : null;
};

// @desc  Get all messages in a consultation
// @route GET /api/chat/:consultationId/messages
const getMessages = async (req, res, next) => {
  try {
    const { consultationId } = req.params;
    const consultation = await verifyAccess(consultationId, req.user._id, req.user.role);
    if (!consultation) return res.status(403).json({ success: false, message: 'Access denied or consultation not found' });

    const messages = await Message.find({ consultation: consultationId })
      .populate('sender', 'name role')
      .sort({ createdAt: 1 });

    // Mark unread messages as read for this user
    await Message.updateMany(
      { consultation: consultationId, sender: { $ne: req.user._id }, isRead: false },
      { isRead: true, readAt: new Date() }
    );

    res.json({ success: true, count: messages.length, data: messages });
  } catch (err) { next(err); }
};

// @desc  Send a message
// @route POST /api/chat/:consultationId/messages
const sendMessage = async (req, res, next) => {
  try {
    const { consultationId } = req.params;
    const { content, messageType, attachmentUrl } = req.body;

    const consultation = await verifyAccess(consultationId, req.user._id, req.user.role);
    if (!consultation) return res.status(403).json({ success: false, message: 'Access denied or consultation not found' });

    if (!['confirmed', 'completed'].includes(consultation.status)) {
      return res.status(400).json({ success: false, message: 'Chat is only available for confirmed or completed consultations' });
    }

    if (!content && !attachmentUrl) {
      return res.status(400).json({ success: false, message: 'Message content or attachment is required' });
    }

    const message = await Message.create({
      consultation: consultationId,
      sender:       req.user._id,
      senderRole:   req.user.role,
      content,
      messageType:  messageType || 'text',
      attachmentUrl,
    });

    const populated = await message.populate('sender', 'name role');
    res.status(201).json({ success: true, data: populated });
  } catch (err) { next(err); }
};

// @desc  Get unread message count per consultation for current user
// @route GET /api/chat/unread-counts
const getUnreadCounts = async (req, res, next) => {
  try {
    const counts = await Message.aggregate([
      { $match: { sender: { $ne: req.user._id }, isRead: false } },
      { $group: { _id: '$consultation', count: { $sum: 1 } } },
    ]);
    res.json({ success: true, data: counts });
  } catch (err) { next(err); }
};

// @desc  AI Nutrition Assistant Chat
// @route POST /api/chat/ai-assistant
const aiAssistant = async (req, res, next) => {
  try {
    const { message, conversationHistory } = req.body;

    if (!message) {
      return res.status(400).json({ success: false, message: 'Message is required' });
    }

    // Build conversation context
    const systemPrompt = `You are NutriTrack AI - a knowledgeable, friendly nutrition and wellness assistant. Your role is to:
- Provide evidence-based nutrition advice and meal suggestions
- Help users understand their calorie and macro needs
- Suggest healthy recipes and food alternatives
- Answer questions about nutrition, diet, and wellness
- Motivate and support users on their health journey
- Give practical tips for meal planning and healthy eating

User Profile: ${req.user.name} (${req.user.role})
${req.user.goal ? `Goal: ${req.user.goal}` : ''}
${req.user.dailyCalorieGoal ? `Daily Calorie Goal: ${req.user.dailyCalorieGoal} kcal` : ''}

Keep responses concise, practical, and encouraging. Always prioritize user safety and recommend consulting healthcare professionals for medical advice.`;

    // Build conversation history for context
    let prompt = systemPrompt + '\n\n';
    if (conversationHistory && conversationHistory.length > 0) {
      conversationHistory.forEach((msg) => {
        prompt += `${msg.role === 'user' ? 'User' : 'Assistant'}: ${msg.content}\n`;
      });
    }
    prompt += `User: ${message}\nAssistant:`;

    // Get AI response
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });
    const aiMessage = response.text || '';

    res.json({
      success: true,
      data: {
        message: aiMessage,
        timestamp: new Date(),
      },
    });
  } catch (err) {
    console.error('Gemini AI Error:', err);
    res.status(500).json({
      success: false,
      message: 'AI assistant is currently unavailable. Please try again later.',
    });
  }
};

export { getMessages, sendMessage, getUnreadCounts, aiAssistant };
