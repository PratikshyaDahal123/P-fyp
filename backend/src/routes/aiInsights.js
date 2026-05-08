import express from 'express';
import { getNutritionInsights, getMealRecommendations, getWeeklyReport, getQuickTip, generateMealPlan } from '../controllers/aiInsightsController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);

// GET /api/ai-insights/nutrition?period=day|week|month
router.get('/nutrition', getNutritionInsights);

// GET /api/ai-insights/meal-recommendations?period=week&mealType=breakfast
router.get('/meal-recommendations', getMealRecommendations);

// GET /api/ai-insights/weekly-report
router.get('/weekly-report', getWeeklyReport);

// GET /api/ai-insights/quick-tip
router.get('/quick-tip', getQuickTip);

// POST /api/ai-insights/generate-meal-plan
router.post('/generate-meal-plan', generateMealPlan);

export default router;
