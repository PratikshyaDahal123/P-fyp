import 'dotenv/config';
import express from 'express';
import { createServer } from 'http';
import cors from 'cors';
import connectDB from './src/config/db.js';
import errorHandler from './src/middleware/errorHandler.js';
import authRoutes from './src/routes/auth.js';
import foodLogRoutes from './src/routes/foodLog.js';
import nutritionRoutes from './src/routes/nutrition.js';
import progressRoutes from './src/routes/progress.js';
import lifestyleRoutes from './src/routes/lifestyle.js';
import dietitianRoutes from './src/routes/dietitian.js';
import consultationRoutes from './src/routes/consultation.js';
import chatRoutes from './src/routes/chat.js';
import adminRoutes from './src/routes/admin.js';
import foodRecognitionRoutes from './src/routes/foodRecognition.js';
import sleepMoodRoutes from './src/routes/sleepMood.js';
import goalsRoutes from './src/routes/goals.js';
import aiInsightsRoutes from './src/routes/aiInsights.js';
import withdrawalRoutes from './src/routes/withdrawal.js';
import subscriptionRoutes from './src/routes/subscription.js';
import notificationRoutes from './src/routes/notification.js';
import { initializeSocket } from './src/config/socketServer.js';

connectDB();

const app = express();
const httpServer = createServer(app);

// Initialize Socket.IO
const io = initializeSocket(httpServer);
app.set('io', io);

app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }));
app.use(express.json());

// Routes
app.use('/api/auth',             authRoutes);
app.use('/api/food-logs',        foodLogRoutes);
app.use('/api/nutrition',        nutritionRoutes);
app.use('/api/progress',         progressRoutes);
app.use('/api/lifestyle',        lifestyleRoutes);
app.use('/api/dietitians',       dietitianRoutes);
app.use('/api/consultations',    consultationRoutes);
app.use('/api/chat',             chatRoutes);
app.use('/api/admin',            adminRoutes);
app.use('/api/food-recognition', foodRecognitionRoutes);
app.use('/api/sleep-mood',       sleepMoodRoutes);
app.use('/api/goals',            goalsRoutes);
app.use('/api/ai-insights',      aiInsightsRoutes);
app.use('/api/withdrawals',      withdrawalRoutes);
app.use('/api/subscriptions',    subscriptionRoutes);
app.use('/api/notifications',    notificationRoutes);


app.get('/', (req, res) => res.json({ message: 'NutriTrack API running' }));

app.use(errorHandler);

const PORT = process.env.PORT || 5000;
httpServer.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`)
    console.log(`Socket.IO enabled for real-time features`)
});
