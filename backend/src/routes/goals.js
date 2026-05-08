import express from 'express';
import {
  getGoals, createGoal, updateGoal, deleteGoal,
  getAchievements, getReminders,
} from '../controllers/goalsController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);

// Health goals CRUD
router.get('/',          getGoals);
router.post('/',         createGoal);
router.put('/:id',       updateGoal);
router.delete('/:id',    deleteGoal);

// Achievements (computed)
router.get('/achievements', getAchievements);

// Habit reminders (computed)
router.get('/reminders',    getReminders);

export default router;
