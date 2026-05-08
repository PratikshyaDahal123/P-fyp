import express from 'express';
import {
  getWater, addWater, deleteWaterEntry,
  getActivity, addActivity, deleteActivity,
  getNotifications, getLifestyleSummary,
} from '../controllers/lifestyleController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);

// Water
router.get('/water',                                    getWater);
router.post('/water',                                   addWater);
router.delete('/water/:date/entries/:entryId',          deleteWaterEntry);

// Activity
router.get('/activity',                                 getActivity);
router.post('/activity',                                addActivity);
router.delete('/activity/:date/activities/:activityId', deleteActivity);

// Notifications & Summary
router.get('/notifications',                            getNotifications);
router.get('/summary',                                  getLifestyleSummary);

export default router;
