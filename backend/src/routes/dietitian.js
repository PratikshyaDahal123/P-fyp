import express from 'express';
import { getDietitians, getDietitian, updateProfile, myConsultations } from '../controllers/dietitianController.js';
import { protect } from '../middleware/auth.js';
import { authorize, requireApprovedDietitian } from '../middleware/role.js';

const router = express.Router();

// Public
router.get('/',    getDietitians);

// Dietitian-only
router.put('/profile',           protect, authorize('dietitian'), updateProfile);
router.get('/my-consultations',  protect, authorize('dietitian'), requireApprovedDietitian, myConsultations);
router.get('/:id', getDietitian);

export default router;
