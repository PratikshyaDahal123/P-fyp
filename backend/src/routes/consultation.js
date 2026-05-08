import express from 'express';
import {
  bookConsultation,
  getUserConsultations,
  getConsultation,
  respondToBooking,
  completeConsultation,
  cancelConsultation,
  submitReview,
} from '../controllers/consultationController.js';
import { protect } from '../middleware/auth.js';
import { authorize, requireApprovedDietitian } from '../middleware/role.js';

const router = express.Router();
router.use(protect);

// User books
router.post('/',    authorize('user'), bookConsultation);

// User views their consultations
router.get('/',    authorize('user'), getUserConsultations);

// Both parties can view a single consultation
router.get('/:id', getConsultation);

// Dietitian responds (confirm / reject)
router.put('/:id/respond',  authorize('dietitian'), requireApprovedDietitian, respondToBooking);

// Dietitian marks as completed
router.put('/:id/complete', authorize('dietitian'), completeConsultation);

// Both can cancel
router.put('/:id/cancel',   cancelConsultation);

// User submits a review after completion
router.post('/:id/review',  authorize('user'), submitReview);

export default router;
