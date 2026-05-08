import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import Message from '../models/Message.js';
import Consultation from '../models/Consultation.js';
import User from '../models/User.js';
import Notification from '../models/Notification.js';

// Store active connections
const activeUsers = new Map(); // Map<userId, socketId>
const activeCalls = new Map(); // Map<consultationId, { caller, callee, status }>

let ioInstance = null;

export function getIO() {
  return ioInstance;
}

export function getActiveUsers() {
  return activeUsers;
}

export function initializeSocket(server) {
  const io = new Server(server, {
    cors: {
      origin: process.env.CLIENT_URL || 'http://localhost:5173',
      methods: ['GET', 'POST'],
      credentials: true
    }
  });
  
  ioInstance = io;

  // Authentication middleware
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      console.log('Socket auth - Token received:', token ? 'Yes' : 'No');
      
      if (!token) {
        return next(new Error('Authentication required'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      console.log('Socket auth - Token decoded, user ID:', decoded.id);
      
      const user = await User.findById(decoded.id).select('-password');
      
      if (!user) {
        console.log('Socket auth - User not found in database');
        return next(new Error('User not found'));
      }

      console.log('Socket auth - User authenticated:', user.name);
      socket.user = user;
      next();
    } catch (error) {
      console.error('Socket auth error:', error.message);
      next(new Error('Invalid token: ' + error.message));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.user._id.toString();
    console.log(`User connected: ${socket.user.name} (${userId})`);
    
    // Store user's socket
    activeUsers.set(userId, socket.id);

    // Broadcast online status
    io.emit('user:online', { userId, online: true });

    // Join consultation room
    socket.on('consultation:join', async (consultationId) => {
      try {
        const consultation = await Consultation.findById(consultationId);
        if (!consultation) {
          socket.emit('error', { message: 'Consultation not found' });
          return;
        }

        // Verify user is part of this consultation
        const isParticipant = 
          consultation.user.toString() === userId || 
          consultation.dietitian.toString() === userId;

        if (!isParticipant) {
          socket.emit('error', { message: 'Not authorized to join this consultation' });
          return;
        }

        socket.join(consultationId);
        socket.currentConsultation = consultationId;
        
        // Notify others in the room
        socket.to(consultationId).emit('user:joined', {
          userId,
          name: socket.user.name,
          role: socket.user.role
        });

        console.log(`${socket.user.name} joined consultation ${consultationId}`);
      } catch (error) {
        socket.emit('error', { message: 'Failed to join consultation' });
      }
    });

    // Leave consultation room
    socket.on('consultation:leave', (consultationId) => {
      socket.leave(consultationId);
      socket.to(consultationId).emit('user:left', {
        userId,
        name: socket.user.name
      });
      socket.currentConsultation = null;
    });

    // Handle chat messages
    socket.on('message:send', async (data) => {
      try {
        const { consultationId, content, messageType = 'text' } = data;

        // Verify user is part of consultation
        const consultation = await Consultation.findById(consultationId);
        if (!consultation) {
          socket.emit('error', { message: 'Consultation not found' });
          return;
        }

        const isParticipant = 
          consultation.user.toString() === userId || 
          consultation.dietitian.toString() === userId;

        if (!isParticipant) {
          socket.emit('error', { message: 'Not authorized' });
          return;
        }

        // Save message to database
        const message = await Message.create({
          consultation: consultationId,
          sender: userId,
          senderRole: socket.user.role,
          content,
          messageType
        });

        // Populate sender info
        await message.populate('sender', 'name role');

        // Broadcast to room including sender
        io.to(consultationId).emit('message:received', {
          _id: message._id,
          consultation: consultationId,
          sender: {
            _id: message.sender._id,
            name: message.sender.name,
            role: message.sender.role
          },
          senderRole: message.senderRole,
          content: message.content,
          messageType: message.messageType,
          isRead: false,
          createdAt: message.createdAt
        });

        // Create notification for the recipient
        const recipientId = consultation.user.toString() === userId 
          ? consultation.dietitian.toString() 
          : consultation.user.toString();
        
        // Only send notification if recipient is not in the room
        const recipientSocketId = activeUsers.get(recipientId);
        const recipientInRoom = recipientSocketId && io.sockets.adapter.rooms.get(consultationId)?.has(recipientSocketId);
        
        if (!recipientInRoom) {
          const notification = await Notification.create({
            user: recipientId,
            type: 'message',
            title: 'New Message',
            message: `${socket.user.name}: ${content.substring(0, 50)}${content.length > 50 ? '...' : ''}`,
            actionUrl: '/messages',
            metadata: { consultationId }
          });
          
          if (recipientSocketId) {
            io.to(recipientSocketId).emit('notification:new', notification);
          }
        }
      } catch (error) {
        console.error('Message send error:', error);
        socket.emit('error', { message: 'Failed to send message' });
      }
    });

    // Mark messages as read
    socket.on('message:read', async (data) => {
      try {
        const { consultationId, messageIds } = data;
        
        await Message.updateMany(
          { 
            _id: { $in: messageIds },
            consultation: consultationId,
            sender: { $ne: userId }
          },
          { isRead: true, readAt: new Date() }
        );

        socket.to(consultationId).emit('message:readReceipt', {
          messageIds,
          readBy: userId
        });
      } catch (error) {
        console.error('Read receipt error:', error);
      }
    });

    // Typing indicator
    socket.on('typing:start', (consultationId) => {
      socket.to(consultationId).emit('typing:update', {
        userId,
        name: socket.user.name,
        isTyping: true
      });
    });

    socket.on('typing:stop', (consultationId) => {
      socket.to(consultationId).emit('typing:update', {
        userId,
        name: socket.user.name,
        isTyping: false
      });
    });

    // ========== VOICE CALL (WebRTC Signaling) ==========

    // Initiate voice call
    socket.on('call:initiate', async (data) => {
      try {
        const { consultationId, calleeId, offer } = data;

        // Check if callee is online
        const calleeSocketId = activeUsers.get(calleeId);
        if (!calleeSocketId) {
          socket.emit('call:error', { message: 'User is offline' });
          return;
        }

        // Check if there's already an active call for this consultation
        if (activeCalls.has(consultationId)) {
          socket.emit('call:error', { message: 'Call already in progress' });
          return;
        }

        // Store call info including the offer
        activeCalls.set(consultationId, {
          callerId: userId,
          calleeId,
          status: 'ringing',
          offer, // Store the WebRTC offer
          startedAt: new Date()
        });

        // Notify callee with the offer included
        io.to(calleeSocketId).emit('call:incoming', {
          consultationId,
          callerId: userId,
          callerName: socket.user.name,
          callerRole: socket.user.role,
          offer // Include the offer so callee can use it when accepting
        });

        // Notify caller that call is ringing
        socket.emit('call:ringing', { consultationId });

        console.log(`Voice call initiated: ${socket.user.name} calling ${calleeId}`);
      } catch (error) {
        console.error('Call initiate error:', error);
        socket.emit('call:error', { message: 'Failed to initiate call' });
      }
    });

    // Accept voice call
    socket.on('call:accept', async (data) => {
      try {
        const { consultationId } = data;
        const call = activeCalls.get(consultationId);

        if (!call || call.calleeId !== userId) {
          socket.emit('call:error', { message: 'Invalid call' });
          return;
        }

        call.status = 'connected';
        call.connectedAt = new Date();

        // Notify caller
        const callerSocketId = activeUsers.get(call.callerId);
        if (callerSocketId) {
          io.to(callerSocketId).emit('call:accepted', {
            consultationId,
            acceptedBy: userId
          });
        }

        console.log(`Voice call accepted for consultation ${consultationId}`);
      } catch (error) {
        console.error('Call accept error:', error);
      }
    });

    // Reject or end voice call
    socket.on('call:end', async (data) => {
      try {
        const { consultationId, reason = 'ended' } = data;
        const call = activeCalls.get(consultationId);

        if (call) {
          // Notify all participants
          io.to(consultationId).emit('call:ended', {
            consultationId,
            endedBy: userId,
            reason
          });

          // Also notify specific users in case they're not in the room
          const callerSocketId = activeUsers.get(call.callerId);
          const calleeSocketId = activeUsers.get(call.calleeId);
          
          if (callerSocketId) {
            io.to(callerSocketId).emit('call:ended', { consultationId, reason });
          }
          if (calleeSocketId) {
            io.to(calleeSocketId).emit('call:ended', { consultationId, reason });
          }

          activeCalls.delete(consultationId);
          console.log(`Voice call ended: ${consultationId} - ${reason}`);
        }
      } catch (error) {
        console.error('Call end error:', error);
      }
    });

    // WebRTC signaling - Offer
    socket.on('webrtc:offer', (data) => {
      const { consultationId, offer, targetUserId } = data;
      const targetSocketId = activeUsers.get(targetUserId);
      
      if (targetSocketId) {
        io.to(targetSocketId).emit('webrtc:offer', {
          consultationId,
          offer,
          fromUserId: userId
        });
      }
    });

    // WebRTC signaling - Answer
    socket.on('webrtc:answer', (data) => {
      const { consultationId, answer, targetUserId } = data;
      const targetSocketId = activeUsers.get(targetUserId);
      
      if (targetSocketId) {
        io.to(targetSocketId).emit('webrtc:answer', {
          consultationId,
          answer,
          fromUserId: userId
        });
      }
    });

    // WebRTC signaling - ICE Candidate
    socket.on('webrtc:ice-candidate', (data) => {
      const { consultationId, candidate, targetUserId } = data;
      const targetSocketId = activeUsers.get(targetUserId);
      
      if (targetSocketId) {
        io.to(targetSocketId).emit('webrtc:ice-candidate', {
          consultationId,
          candidate,
          fromUserId: userId
        });
      }
    });

    // Handle disconnection
    socket.on('disconnect', () => {
      console.log(`User disconnected: ${socket.user.name}`);
      
      // Remove from active users
      activeUsers.delete(userId);

      // End any active calls
      for (const [consultationId, call] of activeCalls.entries()) {
        if (call.callerId === userId || call.calleeId === userId) {
          io.to(consultationId).emit('call:ended', {
            consultationId,
            reason: 'disconnected'
          });
          activeCalls.delete(consultationId);
        }
      }

      // Leave consultation room
      if (socket.currentConsultation) {
        socket.to(socket.currentConsultation).emit('user:left', {
          userId,
          name: socket.user.name
        });
      }

      // Broadcast offline status
      io.emit('user:online', { userId, online: false });
    });
  });

  return io;
}

export { activeUsers, activeCalls };
