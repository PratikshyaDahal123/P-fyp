import express from 'express';
import {
  getSleepMood, logSleep, logMood, deleteMood, getSleepMoodHistory,
} from '../controllers/sleepMoodController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);

router.get('/',                             getSleepMood);
router.post('/sleep',                       logSleep);
router.post('/mood',                        logMood);
router.delete('/:date/moods/:moodId',       deleteMood);
router.get('/history',                       getSleepMoodHistory);

export default router;
