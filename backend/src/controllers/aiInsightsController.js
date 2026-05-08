import FoodLog from '../models/FoodLog.js';
import { GoogleGenAI } from '@google/genai';

const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;

  if (!apiKey) {
    throw new Error('Missing Gemini API key. Set GEMINI_API_KEY (or GOOGLE_API_KEY) in backend/.env');
  }

  return new GoogleGenAI({ apiKey });
};

const generateGeminiContent = async (contents) => {
  const ai = getGeminiClient();
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

  return ai.models.generateContent({
    model,
    contents,
  });
};

// Helper: Get user's nutrition data for a period
const getNutritionDataForPeriod = async (userId, period) => {
  const endDate = new Date();
  const startDate = new Date();

  if (period === 'day') {
    startDate.setHours(0, 0, 0, 0);
  } else if (period === 'week') {
    startDate.setDate(startDate.getDate() - 7);
  } else if (period === 'month') {
    startDate.setMonth(startDate.getMonth() - 1);
  }

  const logs = await FoodLog.find({
    user: userId,
    date: {
      $gte: startDate.toISOString().split('T')[0],
      $lte: endDate.toISOString().split('T')[0],
    },
  }).sort('date');

  if (!logs.length) return null;

  // Aggregate data
  const totals = { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, sugar: 0, sodium: 0 };
  const mealTypes = { breakfast: 0, lunch: 0, dinner: 0, snack: 0 };
  const foodsEaten = [];

  for (const log of logs) {
    totals.calories += log.dailyTotals.calories || 0;
    totals.protein += log.dailyTotals.protein || 0;
    totals.carbs += log.dailyTotals.carbs || 0;
    totals.fat += log.dailyTotals.fat || 0;
    totals.fiber += log.dailyTotals.fiber || 0;

    for (const meal of log.meals) {
      mealTypes[meal.mealType] = (mealTypes[meal.mealType] || 0) + 1;
      for (const food of meal.foods) {
        foodsEaten.push(food.name);
        totals.sugar += food.sugar || 0;
        totals.sodium += food.sodium || 0;
      }
    }
  }

  const daysLogged = logs.length;
  const averages = {
    calories: Math.round(totals.calories / daysLogged),
    protein: Math.round(totals.protein / daysLogged),
    carbs: Math.round(totals.carbs / daysLogged),
    fat: Math.round(totals.fat / daysLogged),
    fiber: Math.round(totals.fiber / daysLogged),
    sugar: Math.round(totals.sugar / daysLogged),
    sodium: Math.round(totals.sodium / daysLogged),
  };

  // Get unique foods for variety analysis
  const uniqueFoods = [...new Set(foodsEaten)];

  return {
    period,
    daysLogged,
    totals,
    averages,
    mealTypes,
    uniqueFoods,
    foodsEaten,
  };
};

// @desc  Get AI-powered nutrition insights
// @route GET /api/ai-insights/nutrition?period=day|week|month
const getNutritionInsights = async (req, res, next) => {
  try {
    const period = req.query.period || 'week';
    const user = req.user;

    const nutritionData = await getNutritionDataForPeriod(user._id, period);

    if (!nutritionData) {
      return res.json({
        success: true,
        data: {
          insights: [],
          summary: null,
          message: 'No nutrition data available for this period. Start logging meals to get AI-powered insights!',
        },
      });
    }

    // Calculate user targets
    const calGoal = user.dailyCalorieGoal || 2000;
    const goalType = user.goal || 'maintenance';
    const macroSplit =
      goalType === 'weight_loss'
        ? { protein: 0.35, carbs: 0.35, fat: 0.30 }
        : goalType === 'weight_gain'
        ? { protein: 0.30, carbs: 0.45, fat: 0.25 }
        : { protein: 0.25, carbs: 0.50, fat: 0.25 };

    const targets = {
      calories: calGoal,
      protein: Math.round((calGoal * macroSplit.protein) / 4),
      carbs: Math.round((calGoal * macroSplit.carbs) / 4),
      fat: Math.round((calGoal * macroSplit.fat) / 9),
      fiber: user.gender === 'female' ? 25 : 30,
      sugar: 50,
      sodium: 2300,
    };

    const prompt = `You are a professional nutritionist AI assistant. Analyze this nutrition data and provide personalized insights.

USER PROFILE:
- Name: ${user.name}
- Goal: ${goalType.replace('_', ' ')}
- Daily Calorie Target: ${calGoal} kcal
- Dietary Preferences: ${user.dietaryPreferences?.join(', ') || 'None specified'}
- Gender: ${user.gender || 'Not specified'}

NUTRITION DATA FOR ${period.toUpperCase()}:
- Days logged: ${nutritionData.daysLogged}
- Average daily intake:
  * Calories: ${nutritionData.averages.calories} kcal (target: ${targets.calories})
  * Protein: ${nutritionData.averages.protein}g (target: ${targets.protein}g)
  * Carbs: ${nutritionData.averages.carbs}g (target: ${targets.carbs}g)
  * Fat: ${nutritionData.averages.fat}g (target: ${targets.fat}g)
  * Fiber: ${nutritionData.averages.fiber}g (target: ${targets.fiber}g)
  * Sugar: ${nutritionData.averages.sugar}g (target: <${targets.sugar}g)
  * Sodium: ${nutritionData.averages.sodium}mg (target: <${targets.sodium}mg)

MEAL PATTERNS:
- Breakfasts logged: ${nutritionData.mealTypes.breakfast}
- Lunches logged: ${nutritionData.mealTypes.lunch}
- Dinners logged: ${nutritionData.mealTypes.dinner}
- Snacks logged: ${nutritionData.mealTypes.snack}

FOOD VARIETY:
- Unique foods eaten: ${nutritionData.uniqueFoods.length}
- Foods consumed: ${nutritionData.uniqueFoods.slice(0, 20).join(', ')}${nutritionData.uniqueFoods.length > 20 ? '...' : ''}

Provide a JSON response with EXACTLY this structure (no markdown, no code blocks, just pure JSON):
{
  "overallScore": <number 0-100 based on how well they're meeting their goals>,
  "scoreLabel": "<Excellent|Good|Fair|Needs Improvement>",
  "summary": "<1-2 sentence overall summary of their nutrition this ${period}>",
  "insights": [
    {
      "type": "<strength|improvement|warning|tip>",
      "title": "<short title>",
      "description": "<detailed insight with specific numbers and actionable advice>",
      "icon": "<trophy|target|alert-triangle|lightbulb>"
    }
  ],
  "topStrength": "<their biggest positive nutrition achievement>",
  "topPriority": "<most important thing to focus on improving>",
  "mealSuggestion": {
    "meal": "<breakfast|lunch|dinner|snack>",
    "suggestion": "<specific meal suggestion based on their gaps>",
    "reason": "<why this meal would help>"
  }
}

Generate 4-6 insights that are specific, actionable, and personalized. Focus on:
1. Macro balance (protein, carbs, fat)
2. Micronutrient gaps (fiber, sugar, sodium)
3. Meal patterns and consistency
4. Food variety
5. Progress toward their specific goal (${goalType})`;

    const response = await generateGeminiContent(prompt);
    const aiText = response.text || '';

    // Parse JSON from AI response
    let aiInsights;
    try {
      // Remove any markdown code blocks if present
      const jsonStr = aiText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      aiInsights = JSON.parse(jsonStr);
    } catch (parseErr) {
      console.error('Failed to parse AI response:', parseErr);
      // Provide fallback insights
      aiInsights = {
        overallScore: 70,
        scoreLabel: 'Good',
        summary: `Based on ${nutritionData.daysLogged} days of data, you're making progress toward your ${goalType.replace('_', ' ')} goal.`,
        insights: [
          {
            type: 'tip',
            title: 'Keep Logging',
            description: 'Continue tracking your meals to get more personalized insights.',
            icon: 'lightbulb',
          },
        ],
        topStrength: 'You are actively tracking your nutrition',
        topPriority: 'Maintain consistent logging habits',
        mealSuggestion: {
          meal: 'breakfast',
          suggestion: 'Try a balanced breakfast with protein and fiber',
          reason: 'A good breakfast sets up your nutrition for the day',
        },
      };
    }

    res.json({
      success: true,
      data: {
        ...aiInsights,
        nutritionData: {
          period,
          daysLogged: nutritionData.daysLogged,
          averages: nutritionData.averages,
          targets,
        },
        generatedAt: new Date(),
      },
    });
  } catch (err) {
    console.error('AI Insights Error:', err);
    next(err);
  }
};

// @desc  Get AI-powered meal recommendations
// @route GET /api/ai-insights/meal-recommendations?period=day|week|month
const getMealRecommendations = async (req, res, next) => {
  try {
    const period = req.query.period || 'week';
    const mealType = req.query.mealType; // Optional: specific meal type
    const user = req.user;

    const nutritionData = await getNutritionDataForPeriod(user._id, period);

    // Calculate user targets
    const calGoal = user.dailyCalorieGoal || 2000;
    const goalType = user.goal || 'maintenance';
    const macroSplit =
      goalType === 'weight_loss'
        ? { protein: 0.35, carbs: 0.35, fat: 0.30 }
        : goalType === 'weight_gain'
        ? { protein: 0.30, carbs: 0.45, fat: 0.25 }
        : { protein: 0.25, carbs: 0.50, fat: 0.25 };

    const targets = {
      calories: calGoal,
      protein: Math.round((calGoal * macroSplit.protein) / 4),
      carbs: Math.round((calGoal * macroSplit.carbs) / 4),
      fat: Math.round((calGoal * macroSplit.fat) / 9),
    };

    // Identify nutrient gaps
    const gaps = [];
    if (nutritionData) {
      if (nutritionData.averages.protein < targets.protein * 0.8) gaps.push('protein');
      if (nutritionData.averages.fiber < 25) gaps.push('fiber');
      if (nutritionData.averages.carbs < targets.carbs * 0.7) gaps.push('carbs');
      if (nutritionData.averages.fat > targets.fat * 1.2) gaps.push('excess fat');
    }

    const prompt = `You are a professional nutritionist and meal planner. Generate personalized meal recommendations.

USER PROFILE:
- Name: ${user.name}
- Goal: ${goalType.replace('_', ' ')}
- Daily Calorie Target: ${calGoal} kcal
- Protein Target: ${targets.protein}g
- Carbs Target: ${targets.carbs}g
- Fat Target: ${targets.fat}g
- Dietary Preferences: ${user.dietaryPreferences?.join(', ') || 'None'}

${nutritionData ? `
CURRENT NUTRITION GAPS:
- Nutrient deficiencies: ${gaps.length ? gaps.join(', ') : 'None identified'}
- Recent foods eaten: ${nutritionData.uniqueFoods.slice(0, 15).join(', ')}
` : 'No recent food log data available.'}

${mealType ? `FOCUS: Generate recommendations specifically for ${mealType}.` : ''}

Provide a JSON response with EXACTLY this structure (no markdown, no code blocks):
{
  "recommendations": [
    {
      "mealType": "<breakfast|lunch|dinner|snack>",
      "name": "<meal name>",
      "description": "<brief description>",
      "ingredients": ["<ingredient 1>", "<ingredient 2>"],
      "estimatedNutrition": {
        "calories": <number>,
        "protein": <number>,
        "carbs": <number>,
        "fat": <number>
      },
      "prepTime": "<e.g., 15 mins>",
      "benefits": ["<benefit 1>", "<benefit 2>"],
      "tags": ["<tag like high-protein, quick, etc>"]
    }
  ],
  "dailyPlan": {
    "totalCalories": <number>,
    "totalProtein": <number>,
    "totalCarbs": <number>,
    "totalFat": <number>,
    "meetsGoals": <boolean>
  },
  "tips": ["<meal prep tip 1>", "<meal prep tip 2>"]
}

Generate ${mealType ? '3' : '5-6'} meal recommendations that:
1. Address identified nutrient gaps
2. Align with their ${goalType.replace('_', ' ')} goal
3. Respect dietary preferences: ${user.dietaryPreferences?.join(', ') || 'none'}
4. Offer variety from their recent foods
5. Are practical and easy to prepare`;

    const response = await generateGeminiContent(prompt);
    const aiText = response.text || '';

    let aiRecommendations;
    try {
      const jsonStr = aiText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      aiRecommendations = JSON.parse(jsonStr);
    } catch (parseErr) {
      console.error('Failed to parse AI meal recommendations:', parseErr);
      aiRecommendations = {
        recommendations: [
          {
            mealType: 'breakfast',
            name: 'Protein Oatmeal Bowl',
            description: 'A balanced breakfast with complex carbs and protein',
            ingredients: ['Oats', 'Greek yogurt', 'Berries', 'Almonds'],
            estimatedNutrition: { calories: 350, protein: 20, carbs: 45, fat: 10 },
            prepTime: '10 mins',
            benefits: ['High fiber', 'Sustained energy'],
            tags: ['high-protein', 'quick'],
          },
        ],
        dailyPlan: {
          totalCalories: calGoal,
          totalProtein: targets.protein,
          totalCarbs: targets.carbs,
          totalFat: targets.fat,
          meetsGoals: true,
        },
        tips: ['Meal prep on weekends to save time', 'Keep healthy snacks accessible'],
      };
    }

    res.json({
      success: true,
      data: {
        ...aiRecommendations,
        userTargets: targets,
        gaps,
        generatedAt: new Date(),
      },
    });
  } catch (err) {
    console.error('AI Meal Recommendations Error:', err);
    next(err);
  }
};

// @desc  Get weekly nutrition report with AI analysis
// @route GET /api/ai-insights/weekly-report
const getWeeklyReport = async (req, res, next) => {
  try {
    const user = req.user;
    const nutritionData = await getNutritionDataForPeriod(user._id, 'week');

    if (!nutritionData || nutritionData.daysLogged < 3) {
      return res.json({
        success: true,
        data: {
          report: null,
          message: 'Log meals for at least 3 days this week to generate a weekly report.',
        },
      });
    }

    const calGoal = user.dailyCalorieGoal || 2000;
    const goalType = user.goal || 'maintenance';

    const prompt = `You are a professional nutritionist creating a weekly nutrition report.

USER: ${user.name}
GOAL: ${goalType.replace('_', ' ')}
CALORIE TARGET: ${calGoal} kcal/day

WEEKLY DATA (${nutritionData.daysLogged} days logged):
- Avg Calories: ${nutritionData.averages.calories} kcal/day
- Avg Protein: ${nutritionData.averages.protein}g/day
- Avg Carbs: ${nutritionData.averages.carbs}g/day
- Avg Fat: ${nutritionData.averages.fat}g/day
- Avg Fiber: ${nutritionData.averages.fiber}g/day
- Food variety: ${nutritionData.uniqueFoods.length} unique foods
- Meal distribution: Breakfast(${nutritionData.mealTypes.breakfast}), Lunch(${nutritionData.mealTypes.lunch}), Dinner(${nutritionData.mealTypes.dinner}), Snacks(${nutritionData.mealTypes.snack})

Provide a JSON response (no markdown):
{
  "grade": "<A|B|C|D|F>",
  "gradeDescription": "<brief explanation of the grade>",
  "highlights": [
    { "emoji": "<emoji>", "text": "<positive highlight>" }
  ],
  "areasToImprove": [
    { "emoji": "<emoji>", "text": "<area needing improvement>" }
  ],
  "weeklyGoals": [
    { "goal": "<specific measurable goal>", "reason": "<why this matters>" }
  ],
  "motivationalMessage": "<personalized encouraging message>",
  "comparison": {
    "calorieStatus": "<on track|above|below>",
    "proteinStatus": "<adequate|low|high>",
    "consistencyScore": <0-100 based on logging consistency>
  }
}

Be specific, encouraging, and actionable. Reference their actual numbers.`;

    const response = await generateGeminiContent(prompt);
    const aiText = response.text || '';

    let report;
    try {
      const jsonStr = aiText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      report = JSON.parse(jsonStr);
    } catch (parseErr) {
      console.error('Failed to parse weekly report:', parseErr);
      report = {
        grade: 'B',
        gradeDescription: 'Good progress this week!',
        highlights: [{ emoji: '✅', text: 'You logged your meals consistently' }],
        areasToImprove: [{ emoji: '🎯', text: 'Try to increase protein intake' }],
        weeklyGoals: [{ goal: 'Add protein to each meal', reason: 'Supports your fitness goals' }],
        motivationalMessage: 'Keep up the great work! Every healthy choice counts.',
        comparison: {
          calorieStatus: 'on track',
          proteinStatus: 'adequate',
          consistencyScore: 70,
        },
      };
    }

    res.json({
      success: true,
      data: {
        report,
        nutritionData: {
          daysLogged: nutritionData.daysLogged,
          averages: nutritionData.averages,
          mealTypes: nutritionData.mealTypes,
          uniqueFoodsCount: nutritionData.uniqueFoods.length,
        },
        generatedAt: new Date(),
      },
    });
  } catch (err) {
    console.error('Weekly Report Error:', err);
    next(err);
  }
};

// @desc  Get quick AI tip based on current nutrition status
// @route GET /api/ai-insights/quick-tip
const getQuickTip = async (req, res, next) => {
  try {
    const user = req.user;
    const today = new Date().toISOString().split('T')[0];
    const log = await FoodLog.findOne({ user: user._id, date: today });

    const calGoal = user.dailyCalorieGoal || 2000;
    const goalType = user.goal || 'maintenance';

    const currentIntake = log
      ? {
          calories: log.dailyTotals.calories || 0,
          protein: log.dailyTotals.protein || 0,
          carbs: log.dailyTotals.carbs || 0,
          fat: log.dailyTotals.fat || 0,
          mealsLogged: log.meals.length,
        }
      : null;

    const hour = new Date().getHours();
    const timeOfDay = hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening';

    const prompt = `Generate a quick, actionable nutrition tip.

USER: ${user.name}
GOAL: ${goalType.replace('_', ' ')}
CALORIE TARGET: ${calGoal} kcal
TIME OF DAY: ${timeOfDay}
${currentIntake ? `
TODAY'S INTAKE SO FAR:
- Calories: ${currentIntake.calories}/${calGoal}
- Protein: ${currentIntake.protein}g
- Meals logged: ${currentIntake.mealsLogged}
` : 'No meals logged today yet.'}

Respond with JSON only (no markdown):
{
  "tip": "<concise actionable tip, 1-2 sentences>",
  "category": "<hydration|protein|energy|mindful-eating|meal-timing|general>",
  "emoji": "<relevant emoji>"
}

Make it specific to their current situation and time of day. Keep it encouraging and practical.`;

    const response = await generateGeminiContent(prompt);
    const aiText = response.text || '';

    let tip;
    try {
      const jsonStr = aiText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      tip = JSON.parse(jsonStr);
    } catch (parseErr) {
      tip = {
        tip: 'Remember to stay hydrated! Aim for 8 glasses of water today.',
        category: 'hydration',
        emoji: '💧',
      };
    }

    res.json({
      success: true,
      data: {
        ...tip,
        timeOfDay,
        generatedAt: new Date(),
      },
    });
  } catch (err) {
    console.error('Quick Tip Error:', err);
    next(err);
  }
};

// @desc  Generate a full weekly meal plan based on preferences
// @route POST /api/ai-insights/generate-meal-plan
const generateMealPlan = async (req, res, next) => {
  try {
    const user = req.user;
    const {
      dietType = 'balanced', // vegetarian, vegan, non-veg, pescatarian, keto, balanced
      mealsPerDay = 3,
      includeSnacks = true,
      cuisinePreferences = [],
      allergies = [],
      budgetLevel = 'medium', // low, medium, high
      cookingTime = 'medium', // quick (under 20min), medium (20-40min), elaborate (40min+)
      days = 7,
    } = req.body;

    const calGoal = user.dailyCalorieGoal || 2000;
    const goalType = user.goal || 'maintenance';
    const userPrefs = user.dietaryPreferences || [];

    // Calculate macro targets
    const macroSplit =
      goalType === 'weight_loss'
        ? { protein: 0.35, carbs: 0.35, fat: 0.30 }
        : goalType === 'weight_gain'
        ? { protein: 0.30, carbs: 0.45, fat: 0.25 }
        : { protein: 0.25, carbs: 0.50, fat: 0.25 };

    const targets = {
      calories: calGoal,
      protein: Math.round((calGoal * macroSplit.protein) / 4),
      carbs: Math.round((calGoal * macroSplit.carbs) / 4),
      fat: Math.round((calGoal * macroSplit.fat) / 9),
    };

    const prompt = `You are an expert meal planner and nutritionist. Generate a detailed ${days}-day meal plan.

USER PROFILE:
- Name: ${user.name}
- Goal: ${goalType.replace('_', ' ')}
- Daily Calorie Target: ${calGoal} kcal
- Protein Target: ${targets.protein}g/day
- Carbs Target: ${targets.carbs}g/day
- Fat Target: ${targets.fat}g/day
- Existing Dietary Preferences: ${userPrefs.join(', ') || 'None'}

MEAL PLAN PREFERENCES:
- Diet Type: ${dietType.toUpperCase()} ${dietType === 'vegetarian' ? '(No meat/fish, eggs & dairy OK)' : dietType === 'vegan' ? '(No animal products at all)' : dietType === 'non-veg' ? '(Includes meat, poultry, fish)' : dietType === 'pescatarian' ? '(Fish OK, no meat/poultry)' : dietType === 'keto' ? '(Very low carb, high fat)' : '(Balanced mix)'}
- Meals per day: ${mealsPerDay}
- Include snacks: ${includeSnacks ? 'Yes' : 'No'}
- Cuisine preferences: ${cuisinePreferences.length > 0 ? cuisinePreferences.join(', ') : 'Any cuisine'}
- Allergies/Avoid: ${allergies.length > 0 ? allergies.join(', ') : 'None'}
- Budget level: ${budgetLevel}
- Cooking time preference: ${cookingTime === 'quick' ? 'Quick meals (under 20 min)' : cookingTime === 'medium' ? 'Medium (20-40 min)' : 'Elaborate (40+ min OK)'}

STRICT REQUIREMENTS:
1. MUST follow the ${dietType} diet strictly
2. MUST avoid all items in allergies list
3. Each day's total should be close to ${calGoal} calories
4. Include variety - don't repeat meals across days
5. Make meals practical and ingredients accessible

Generate a JSON response (no markdown, no code blocks):
{
  "mealPlan": {
    "Monday": {
      "breakfast": {
        "name": "<meal name>",
        "description": "<brief description>",
        "calories": <number>,
        "protein": <number>,
        "carbs": <number>,
        "fat": <number>,
        "prepTime": "<e.g., 15 mins>",
        "ingredients": ["<ingredient 1>", "<ingredient 2>"]
      },
      "lunch": { ... },
      "dinner": { ... }${includeSnacks ? `,
      "snack": { ... }` : ''}
    },
    "Tuesday": { ... },
    ...
  },
  "weeklyTotals": {
    "avgCalories": <number>,
    "avgProtein": <number>,
    "avgCarbs": <number>,
    "avgFat": <number>
  },
  "shoppingList": [
    { "category": "<Proteins|Vegetables|Fruits|Grains|Dairy|Pantry>", "items": ["<item 1>", "<item 2>"] }
  ],
  "tips": ["<meal prep tip 1>", "<tip 2>"],
  "dietCompliance": "<statement about how this plan meets the ${dietType} diet requirements>"
}

Generate for all ${days} days (${['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].slice(0, days).join(', ')}).`;

    const response = await generateGeminiContent(prompt);
    const aiText = response.text || '';

    let mealPlan;
    try {
      const jsonStr = aiText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      mealPlan = JSON.parse(jsonStr);
    } catch (parseErr) {
      console.error('Failed to parse meal plan:', parseErr);
      return res.status(500).json({
        success: false,
        message: 'Failed to generate meal plan. Please try again.',
      });
    }

    res.json({
      success: true,
      data: {
        ...mealPlan,
        preferences: {
          dietType,
          mealsPerDay,
          includeSnacks,
          cuisinePreferences,
          allergies,
          budgetLevel,
          cookingTime,
          days,
        },
        userTargets: targets,
        generatedAt: new Date(),
      },
    });
  } catch (err) {
    console.error('Generate Meal Plan Error:', err);
    next(err);
  }
};

export { getNutritionInsights, getMealRecommendations, getWeeklyReport, getQuickTip, generateMealPlan };
