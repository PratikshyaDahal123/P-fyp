import express from 'express';
import { getSummary, getBreakdown, getRecommendations, getNutrientAlerts, getGrocerySuggestions, getAdaptiveRecommendations } from '../controllers/nutritionController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);

router.get('/summary',                    getSummary);
router.get('/breakdown',                  getBreakdown);
router.get('/recommendations',            getRecommendations);
router.get('/alerts',                     getNutrientAlerts);
router.get('/grocery-suggestions',        getGrocerySuggestions);
router.get('/adaptive-recommendations',   getAdaptiveRecommendations);

export default router;
