import express from 'express';
import { getLog, getLogRange, addMeal, updateMeal, deleteMeal } from '../controllers/foodLogController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);

router.get('/',           getLog);
router.get('/range',      getLogRange);
router.post('/:date/meals',             addMeal);
router.put('/:date/meals/:mealId',      updateMeal);
router.delete('/:date/meals/:mealId',   deleteMeal);

export default router;
