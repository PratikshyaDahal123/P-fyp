import FoodLog from '../models/FoodLog.js';

// @desc  Get nutrition summary for a date range
// @route GET /api/nutrition/summary?start=YYYY-MM-DD&end=YYYY-MM-DD
const getSummary = async (req, res, next) => {
  try {
    const { start, end } = req.query;
    const logs = await FoodLog.find({ user: req.user._id, date: { $gte: start, $lte: end } }).sort('date');

    const summary = logs.map((log) => ({
      date: log.date,
      calories: log.dailyTotals.calories,
      protein: log.dailyTotals.protein,
      carbs: log.dailyTotals.carbs,
      fat: log.dailyTotals.fat,
      fiber: log.dailyTotals.fiber,
    }));

    const avg = summary.length
      ? {
          calories: +(summary.reduce((s, d) => s + d.calories, 0) / summary.length).toFixed(1),
          protein:  +(summary.reduce((s, d) => s + d.protein,  0) / summary.length).toFixed(1),
          carbs:    +(summary.reduce((s, d) => s + d.carbs,    0) / summary.length).toFixed(1),
          fat:      +(summary.reduce((s, d) => s + d.fat,      0) / summary.length).toFixed(1),
        }
      : null;

    res.json({ success: true, data: { daily: summary, averages: avg } });
  } catch (err) { next(err); }
};

// @desc  Get nutrient breakdown for a single day
// @route GET /api/nutrition/breakdown?date=YYYY-MM-DD
const getBreakdown = async (req, res, next) => {
  try {
    const date = req.query.date || new Date().toISOString().split('T')[0];
    const log = await FoodLog.findOne({ user: req.user._id, date });

    if (!log) return res.json({ success: true, data: null });

    const breakdown = log.meals.map((meal) => ({
      mealType: meal.mealType,
      calories: meal.totalCalories,
      protein: meal.totalProtein,
      carbs: meal.totalCarbs,
      fat: meal.totalFat,
      foods: meal.foods,
    }));

    res.json({ success: true, data: { date, dailyTotals: log.dailyTotals, meals: breakdown } });
  } catch (err) { next(err); }
};

// @desc  Get personalized diet recommendations based on user profile
// @route GET /api/nutrition/recommendations
const getRecommendations = async (req, res, next) => {
  try {
    const user = req.user;
    const { goal, dailyCalorieGoal, dietaryPreferences } = user;

    const macroSplit =
      goal === 'weight_loss'
        ? { protein: 0.35, carbs: 0.35, fat: 0.30 }
        : goal === 'weight_gain'
        ? { protein: 0.30, carbs: 0.45, fat: 0.25 }
        : { protein: 0.25, carbs: 0.50, fat: 0.25 };

    const proteinGrams = +((dailyCalorieGoal * macroSplit.protein) / 4).toFixed(0);
    const carbsGrams   = +((dailyCalorieGoal * macroSplit.carbs)   / 4).toFixed(0);
    const fatGrams     = +((dailyCalorieGoal * macroSplit.fat)     / 9).toFixed(0);

    res.json({
      success: true,
      data: {
        dailyCalorieGoal,
        macros: { protein: proteinGrams, carbs: carbsGrams, fat: fatGrams },
        goal,
        dietaryPreferences,
        tips: [
          'Drink at least 8 glasses of water daily.',
          'Eat whole grains over refined carbohydrates.',
          'Include a source of protein with every meal.',
          'Aim for 5+ servings of fruits and vegetables.',
        ],
      },
    });
  } catch (err) { next(err); }
};

// @desc  Get nutrient imbalance alerts based on actual intake vs recommended
// @route GET /api/nutrition/alerts?date=YYYY-MM-DD
const getNutrientAlerts = async (req, res, next) => {
  try {
    const date = req.query.date || new Date().toISOString().split('T')[0];
    const user = req.user;
    const log = await FoodLog.findOne({ user: user._id, date });

    // Aggregate actual intake from all meals
    const intake = { protein: 0, carbs: 0, fat: 0, fiber: 0, sugar: 0, sodium: 0 };
    if (log) {
      for (const meal of log.meals) {
        for (const food of meal.foods) {
          intake.protein += food.protein || 0;
          intake.carbs   += food.carbs   || 0;
          intake.fat     += food.fat     || 0;
          intake.fiber   += food.fiber   || 0;
          intake.sugar   += food.sugar   || 0;
          intake.sodium  += food.sodium  || 0;
        }
      }
    }

    // Compute recommended targets based on user profile
    const calGoal = user.dailyCalorieGoal || 2000;
    const goalType = user.goal || 'maintenance';
    const macroSplit =
      goalType === 'weight_loss'
        ? { protein: 0.35, carbs: 0.35, fat: 0.30 }
        : goalType === 'weight_gain'
        ? { protein: 0.30, carbs: 0.45, fat: 0.25 }
        : { protein: 0.25, carbs: 0.50, fat: 0.25 };

    const gender = user.gender || 'male';
    const targets = {
      protein: { value: Math.round((calGoal * macroSplit.protein) / 4), unit: 'g' },
      carbs:   { value: Math.round((calGoal * macroSplit.carbs)   / 4), unit: 'g' },
      fat:     { value: Math.round((calGoal * macroSplit.fat)     / 9), unit: 'g' },
      fiber:   { value: gender === 'female' ? 25 : 30, unit: 'g' },
      sugar:   { value: 50, unit: 'g' },
      sodium:  { value: 2300, unit: 'mg' },
    };

    const labels = {
      protein: 'Protein', carbs: 'Carbs', fat: 'Fat',
      fiber: 'Fiber', sugar: 'Sugar', sodium: 'Sodium',
    };

    // Build alerts
    const alerts = Object.keys(targets).map((key) => {
      const current = +intake[key].toFixed(1);
      const target  = targets[key].value;
      const pct     = target > 0 ? (current / target) * 100 : 0;

      let status = 'good';
      let message = null;
      if (key === 'sugar' || key === 'sodium') {
        // For sugar/sodium, exceeding target is bad
        if (pct > 120) {
          status = 'high';
          message = `${labels[key]} intake is above the recommended limit.`;
        } else if (pct > 100) {
          status = 'warning';
          message = `${labels[key]} is near the upper limit.`;
        }
      } else {
        // For protein/carbs/fat/fiber, too low or too high is an imbalance
        if (pct < 50) {
          status = 'low';
          message = `${labels[key]} intake is significantly below target.`;
        } else if (pct < 80) {
          status = 'warning';
          message = `${labels[key]} intake is below target.`;
        } else if (pct > 150) {
          status = 'high';
          message = `${labels[key]} intake is well above target.`;
        }
      }

      return {
        nutrient: key,
        label: labels[key],
        current,
        target,
        unit: targets[key].unit,
        percentage: +pct.toFixed(0),
        status,
        message,
      };
    });

    // Compute a nutrition score (0-100)
    const scores = alerts.map((a) => {
      if (a.nutrient === 'sugar' || a.nutrient === 'sodium') {
        return a.percentage <= 100 ? 100 : Math.max(0, 100 - (a.percentage - 100));
      }
      const diff = Math.abs(a.percentage - 100);
      return Math.max(0, 100 - diff);
    });
    const nutritionScore = Math.round(scores.reduce((s, v) => s + v, 0) / scores.length);

    res.json({
      success: true,
      data: {
        date,
        alerts,
        nutritionScore,
        hasImbalance: alerts.some((a) => a.status !== 'good'),
      },
    });
  } catch (err) { next(err); }
};

// Grocery item database mapped to food categories and nutrient needs
const GROCERY_DB = {
  protein: [
    { name: 'Chicken Breast', category: 'Meat', nutrients: 'High protein, low fat', perServing: '31g protein / 165 cal per 100g' },
    { name: 'Eggs (dozen)', category: 'Dairy', nutrients: 'Complete protein, vitamins', perServing: '6g protein / 78 cal per egg' },
    { name: 'Greek Yogurt', category: 'Dairy', nutrients: 'Protein, probiotics, calcium', perServing: '10g protein / 59 cal per 100g' },
    { name: 'Lentils', category: 'Legumes', nutrients: 'Plant protein, fiber, iron', perServing: '9g protein / 116 cal per 100g' },
    { name: 'Tofu', category: 'Plant-Based', nutrients: 'Plant protein, calcium', perServing: '8g protein / 76 cal per 100g' },
    { name: 'Salmon Fillet', category: 'Seafood', nutrients: 'Protein, omega-3', perServing: '20g protein / 208 cal per 100g' },
  ],
  carbs: [
    { name: 'Brown Rice', category: 'Grains', nutrients: 'Complex carbs, fiber', perServing: '23g carbs / 112 cal per 100g' },
    { name: 'Oats', category: 'Grains', nutrients: 'Fiber, slow-release energy', perServing: '66g carbs / 389 cal per 100g' },
    { name: 'Sweet Potatoes', category: 'Vegetables', nutrients: 'Complex carbs, vitamin A', perServing: '20g carbs / 86 cal per 100g' },
    { name: 'Whole Wheat Bread', category: 'Grains', nutrients: 'Complex carbs, fiber', perServing: '12g carbs / 69 cal per slice' },
    { name: 'Bananas', category: 'Fruits', nutrients: 'Natural energy, potassium', perServing: '23g carbs / 89 cal per medium' },
    { name: 'Quinoa', category: 'Grains', nutrients: 'Complete carb + protein', perServing: '21g carbs / 120 cal per 100g' },
  ],
  fat: [
    { name: 'Avocados', category: 'Fruits', nutrients: 'Healthy fats, potassium', perServing: '15g fat / 160 cal per 100g' },
    { name: 'Olive Oil (Extra Virgin)', category: 'Oils', nutrients: 'Monounsaturated fats', perServing: '14g fat / 119 cal per tbsp' },
    { name: 'Almonds', category: 'Nuts', nutrients: 'Healthy fats, vitamin E', perServing: '14g fat / 164 cal per 28g' },
    { name: 'Chia Seeds', category: 'Seeds', nutrients: 'Omega-3, fiber', perServing: '9g fat / 137 cal per 28g' },
    { name: 'Peanut Butter (Natural)', category: 'Nuts', nutrients: 'Healthy fats, protein', perServing: '16g fat / 188 cal per 2 tbsp' },
  ],
  fiber: [
    { name: 'Broccoli', category: 'Vegetables', nutrients: 'Fiber, vitamins C & K', perServing: '2.6g fiber / 34 cal per 100g' },
    { name: 'Black Beans', category: 'Legumes', nutrients: 'Fiber, protein, iron', perServing: '8.7g fiber / 132 cal per 100g' },
    { name: 'Apples', category: 'Fruits', nutrients: 'Fiber, antioxidants', perServing: '2.4g fiber / 52 cal per 100g' },
    { name: 'Spinach', category: 'Vegetables', nutrients: 'Fiber, iron, vitamins', perServing: '2.2g fiber / 23 cal per 100g' },
    { name: 'Flaxseeds', category: 'Seeds', nutrients: 'Fiber, omega-3', perServing: '2.8g fiber / 55 cal per tbsp' },
  ],
  general: [
    { name: 'Mixed Vegetables (frozen)', category: 'Vegetables', nutrients: 'Vitamins, minerals', perServing: 'Various / ~65 cal per 100g' },
    { name: 'Mixed Berries', category: 'Fruits', nutrients: 'Antioxidants, vitamin C', perServing: '~57 cal per 100g' },
    { name: 'Low-sodium Broth', category: 'Soup', nutrients: 'Hydration, minerals', perServing: '~15 cal per cup' },
  ],
};

const DIETARY_EXCLUSIONS = {
  'Vegetarian': ['Chicken Breast', 'Salmon Fillet'],
  'Vegan': ['Chicken Breast', 'Salmon Fillet', 'Eggs (dozen)', 'Greek Yogurt'],
  'Dairy-Free': ['Greek Yogurt'],
  'Gluten-Free': ['Whole Wheat Bread', 'Oats'],
  'Nut-Free': ['Almonds', 'Peanut Butter (Natural)'],
  'Keto': ['Brown Rice', 'Oats', 'Sweet Potatoes', 'Whole Wheat Bread', 'Bananas', 'Quinoa'],
  'Pescatarian': ['Chicken Breast'],
};

// @desc  Get smart grocery suggestions based on nutrient gaps and dietary preferences
// @route GET /api/nutrition/grocery-suggestions
const getGrocerySuggestions = async (req, res, next) => {
  try {
    const user = req.user;
    const today = new Date().toISOString().split('T')[0];
    const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString().split('T')[0];
    const logs = await FoodLog.find({ user: user._id, date: { $gte: weekAgo, $lte: today } });

    // Average daily intake over the past week
    const daysLogged = logs.length || 1;
    const totals = { protein: 0, carbs: 0, fat: 0, fiber: 0 };
    for (const log of logs) {
      totals.protein += log.dailyTotals.protein || 0;
      totals.carbs   += log.dailyTotals.carbs   || 0;
      totals.fat     += log.dailyTotals.fat     || 0;
      totals.fiber   += log.dailyTotals.fiber   || 0;
    }
    const avg = {
      protein: totals.protein / daysLogged,
      carbs:   totals.carbs   / daysLogged,
      fat:     totals.fat     / daysLogged,
      fiber:   totals.fiber   / daysLogged,
    };

    // Target macros
    const calGoal = user.dailyCalorieGoal || 2000;
    const goalType = user.goal || 'maintenance';
    const split = goalType === 'weight_loss'
      ? { protein: 0.35, carbs: 0.35, fat: 0.30 }
      : goalType === 'weight_gain'
      ? { protein: 0.30, carbs: 0.45, fat: 0.25 }
      : { protein: 0.25, carbs: 0.50, fat: 0.25 };

    const targets = {
      protein: (calGoal * split.protein) / 4,
      carbs:   (calGoal * split.carbs) / 4,
      fat:     (calGoal * split.fat) / 9,
      fiber:   (user.gender === 'female') ? 25 : 30,
    };

    // Identify gaps (< 80% of target)
    const gaps = [];
    for (const key of Object.keys(targets)) {
      const pct = (avg[key] / targets[key]) * 100;
      if (pct < 80) gaps.push({ nutrient: key, percentage: Math.round(pct), deficit: Math.round(targets[key] - avg[key]) });
    }

    // Build exclusion list based on user dietary preferences
    const prefs = user.dietaryPreferences || [];
    const excluded = new Set();
    for (const pref of prefs) {
      const items = DIETARY_EXCLUSIONS[pref] || [];
      items.forEach((i) => excluded.add(i));
    }
    const filterExcluded = (list) => list.filter((item) => !excluded.has(item.name));

    // Build suggestions
    const suggestions = [];
    for (const gap of gaps) {
      const items = filterExcluded(GROCERY_DB[gap.nutrient] || []);
      suggestions.push({
        reason: `Your ${gap.nutrient} intake is ${gap.percentage}% of target (need ~${gap.deficit}${gap.nutrient === 'fiber' ? 'g' : 'g'} more daily)`,
        nutrient: gap.nutrient,
        items: items.slice(0, 4),
      });
    }

    // Add general healthy staples
    const generalItems = filterExcluded(GROCERY_DB.general);
    if (generalItems.length) {
      suggestions.push({ reason: 'Healthy staples for a balanced diet', nutrient: 'general', items: generalItems });
    }

    res.json({
      success: true,
      data: {
        suggestions,
        dietaryPreferences: prefs,
        gaps,
        weeklyAverage: {
          protein: +avg.protein.toFixed(1),
          carbs:   +avg.carbs.toFixed(1),
          fat:     +avg.fat.toFixed(1),
          fiber:   +avg.fiber.toFixed(1),
        },
      },
    });
  } catch (err) { next(err); }
};

// @desc  Get adaptive recommendations based on user's recent eating behavior
// @route GET /api/nutrition/adaptive-recommendations
const getAdaptiveRecommendations = async (req, res, next) => {
  try {
    const user = req.user;
    const today = new Date().toISOString().split('T')[0];
    const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString().split('T')[0];
    const twoWeeksAgo = new Date(Date.now() - 14 * 86400000).toISOString().split('T')[0];

    const [recentLogs, olderLogs] = await Promise.all([
      FoodLog.find({ user: user._id, date: { $gte: weekAgo, $lte: today } }),
      FoodLog.find({ user: user._id, date: { $gte: twoWeeksAgo, $lt: weekAgo } }),
    ]);

    const avgOf = (logs) => {
      if (!logs.length) return null;
      const t = { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, mealCount: 0 };
      for (const log of logs) {
        t.calories += log.dailyTotals.calories || 0;
        t.protein  += log.dailyTotals.protein  || 0;
        t.carbs    += log.dailyTotals.carbs    || 0;
        t.fat      += log.dailyTotals.fat      || 0;
        t.fiber    += log.dailyTotals.fiber    || 0;
        t.mealCount += log.meals.length;
      }
      const n = logs.length;
      return { calories: t.calories / n, protein: t.protein / n, carbs: t.carbs / n, fat: t.fat / n, fiber: t.fiber / n, mealsPerDay: t.mealCount / n };
    };

    const recent = avgOf(recentLogs);
    const older  = avgOf(olderLogs);

    const calGoal = user.dailyCalorieGoal || 2000;
    const goalType = user.goal || 'maintenance';
    const split = goalType === 'weight_loss'
      ? { protein: 0.35, carbs: 0.35, fat: 0.30 }
      : goalType === 'weight_gain'
      ? { protein: 0.30, carbs: 0.45, fat: 0.25 }
      : { protein: 0.25, carbs: 0.50, fat: 0.25 };

    const targets = {
      calories: calGoal,
      protein: (calGoal * split.protein) / 4,
      carbs:   (calGoal * split.carbs) / 4,
      fat:     (calGoal * split.fat) / 9,
      fiber:   (user.gender === 'female') ? 25 : 30,
    };

    // Analyze meal type patterns
    const mealTypeCount = { breakfast: 0, lunch: 0, dinner: 0, snack: 0 };
    for (const log of recentLogs) {
      for (const meal of log.meals) {
        mealTypeCount[meal.mealType] = (mealTypeCount[meal.mealType] || 0) + 1;
      }
    }
    const daysLogged = recentLogs.length || 1;

    // Build adaptive recommendations
    const recommendations = [];

    if (!recent) {
      recommendations.push({
        type: 'action',
        priority: 'high',
        title: 'Start Logging Meals',
        message: 'Log your meals to receive personalized recommendations based on your eating patterns.',
      });
      return res.json({ success: true, data: { recommendations, recentAvg: null, trend: null, patterns: null } });
    }

    // Calorie trend
    if (goalType === 'weight_loss' && recent.calories > calGoal * 1.1) {
      recommendations.push({
        type: 'calorie',
        priority: 'high',
        title: 'Calorie Intake Above Goal',
        message: `You're averaging ${Math.round(recent.calories)} cal/day — ${Math.round(recent.calories - calGoal)} above your ${calGoal} cal goal. Try reducing portion sizes or swapping calorie-dense snacks.`,
      });
    } else if (goalType === 'weight_gain' && recent.calories < calGoal * 0.85) {
      recommendations.push({
        type: 'calorie',
        priority: 'high',
        title: 'Calorie Intake Below Goal',
        message: `You're averaging ${Math.round(recent.calories)} cal/day — ${Math.round(calGoal - recent.calories)} below your target. Add calorie-dense foods like nuts, avocados, or smoothies.`,
      });
    } else if (recent.calories <= calGoal * 1.05 && recent.calories >= calGoal * 0.9) {
      recommendations.push({
        type: 'calorie',
        priority: 'low',
        title: 'Calorie Goal On Track',
        message: `Great work! You're averaging ${Math.round(recent.calories)} cal/day — right on target.`,
      });
    }

    // Protein check
    if (recent.protein < targets.protein * 0.7) {
      recommendations.push({
        type: 'macro',
        priority: 'high',
        title: 'Low Protein Intake',
        message: `Averaging ${Math.round(recent.protein)}g protein/day (target: ${Math.round(targets.protein)}g). Add eggs, chicken, fish, beans, or Greek yogurt to your meals.`,
      });
    }

    // Fiber check
    if (recent.fiber < targets.fiber * 0.7) {
      recommendations.push({
        type: 'macro',
        priority: 'medium',
        title: 'Increase Fiber Intake',
        message: `Only ${Math.round(recent.fiber)}g fiber/day (target: ${Math.round(targets.fiber)}g). Add vegetables, fruits, lentils, or oats.`,
      });
    }

    // Fat check
    if (recent.fat > targets.fat * 1.4) {
      recommendations.push({
        type: 'macro',
        priority: 'medium',
        title: 'High Fat Intake',
        message: `Averaging ${Math.round(recent.fat)}g fat/day (target: ${Math.round(targets.fat)}g). Consider grilling instead of frying and choosing leaner proteins.`,
      });
    }

    // Skipped meals
    const breakfastRate = mealTypeCount.breakfast / daysLogged;
    if (breakfastRate < 0.4) {
      recommendations.push({
        type: 'pattern',
        priority: 'medium',
        title: 'Breakfast Often Skipped',
        message: `You logged breakfast only ${Math.round(breakfastRate * 100)}% of days. A consistent breakfast helps maintain energy and metabolism.`,
      });
    }

    // Meal frequency
    if (recent.mealsPerDay < 2.5) {
      recommendations.push({
        type: 'pattern',
        priority: 'medium',
        title: 'Low Meal Frequency',
        message: `You average ${recent.mealsPerDay.toFixed(1)} meals/day. Spreading nutrition across 3-4 meals helps maintain steady energy levels.`,
      });
    } else if (recent.mealsPerDay > 5) {
      recommendations.push({
        type: 'pattern',
        priority: 'low',
        title: 'Frequent Eating',
        message: `You average ${recent.mealsPerDay.toFixed(1)} meals/day. Be mindful of overall calorie intake with frequent snacking.`,
      });
    }

    // Week-over-week trend
    let trend = null;
    if (older) {
      trend = {
        calories: +(recent.calories - older.calories).toFixed(0),
        protein:  +(recent.protein  - older.protein).toFixed(1),
        carbs:    +(recent.carbs    - older.carbs).toFixed(1),
        fat:      +(recent.fat      - older.fat).toFixed(1),
      };

      if (goalType === 'weight_loss' && trend.calories < -50) {
        recommendations.push({
          type: 'trend',
          priority: 'low',
          title: 'Positive Calorie Trend',
          message: `Your calorie intake dropped by ${Math.abs(trend.calories)} cal/day vs last week — moving toward your weight loss goal!`,
        });
      } else if (goalType === 'weight_loss' && trend.calories > 100) {
        recommendations.push({
          type: 'trend',
          priority: 'medium',
          title: 'Calorie Intake Rising',
          message: `Your intake increased by ${trend.calories} cal/day vs last week. Stay mindful of portion sizes.`,
        });
      }
    }

    // Dietary preference tips
    const prefs = user.dietaryPreferences || [];
    if (prefs.includes('Vegan') && recent.protein < targets.protein * 0.8) {
      recommendations.push({
        type: 'dietary',
        priority: 'medium',
        title: 'Vegan Protein Sources',
        message: 'As a vegan, focus on tofu, tempeh, lentils, chickpeas, quinoa, and soy milk to meet protein needs.',
      });
    }
    if (prefs.includes('Keto') && recent.carbs > 50) {
      recommendations.push({
        type: 'dietary',
        priority: 'high',
        title: 'Keto Carb Limit',
        message: `You're averaging ${Math.round(recent.carbs)}g carbs/day. For ketosis, aim for under 50g. Reduce bread, rice, and fruit.`,
      });
    }

    res.json({
      success: true,
      data: {
        recommendations,
        recentAvg: {
          calories: +recent.calories.toFixed(0),
          protein:  +recent.protein.toFixed(1),
          carbs:    +recent.carbs.toFixed(1),
          fat:      +recent.fat.toFixed(1),
          fiber:    +recent.fiber.toFixed(1),
          mealsPerDay: +recent.mealsPerDay.toFixed(1),
        },
        trend,
        patterns: {
          daysLogged,
          mealTypeCount,
          breakfastRate: +(breakfastRate * 100).toFixed(0),
        },
      },
    });
  } catch (err) { next(err); }
};

export { getSummary, getBreakdown, getRecommendations, getNutrientAlerts, getGrocerySuggestions, getAdaptiveRecommendations };
