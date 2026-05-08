import express from 'express';
import { getLogs, addLog, deleteLog } from '../controllers/progressController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);

router.get('/',      getLogs);
router.post('/',     addLog);
router.delete('/:id', deleteLog);

export default router;
