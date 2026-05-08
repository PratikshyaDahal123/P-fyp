import express from 'express';
import {
  getUsers,
  getUser,
  approveDietitian,
  setUserStatus,
  setUserRole,
  getPendingDietitians,
  getAllDietitians,
  getAllConsultations,
  getStats,
  deleteUser,
  updateUser,
  getDemoRequests,
  reviewDemoRequest,
} from '../controllers/adminController.js';
import { protect } from '../middleware/auth.js';
import { authorize } from '../middleware/role.js';

const router = express.Router();
router.use(protect, authorize('admin'));

router.get('/stats',                       getStats);
router.get('/users',                       getUsers);
router.get('/users/:id',                   getUser);
router.put('/users/:id',                   updateUser);
router.delete('/users/:id',                deleteUser);
router.put('/users/:id/status',            setUserStatus);
router.put('/users/:id/role',              setUserRole);
router.get('/dietitians',                  getAllDietitians);
router.get('/dietitians/pending',          getPendingDietitians);
router.put('/dietitians/:id/approve',      approveDietitian);
router.get('/consultations',               getAllConsultations);
router.get('/demo-requests',               getDemoRequests);
router.put('/demo-requests/:id/review',    reviewDemoRequest);

export default router;
