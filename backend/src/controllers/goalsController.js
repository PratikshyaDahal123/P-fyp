import { HealthGoal, ACHIEVEMENT_DEFINITIONS } from '../models/HealthGoal.js';
import FoodLog from '../models/FoodLog.js';
import WaterLog from '../models/WaterLog.js';
import ActivityLog from '../models/ActivityLog.js';
import ProgressLog from '../models/ProgressLog.js';
import SleepMoodLog from '../models/SleepMoodLog.js';

// ══════════════════════════════════════════════════════════════════════════════
//  HEALTH GOALS (CRUD)
// ══════════════════════════════════════════════════════════════════════════════

// GET /api/goals
const getGoals = async (req, res, next) => {
  try {
    const goals = await HealthGoal.find({ user: req.user._id }).sort({ isCompleted: 1, createdAt: -1 });
    res.json({ success: true, data: goals });
  } catch (err) { next(err); }
};

// POST /api/goals
const createGoal = async (req, res, next) => {
  try {
    const { title, category, target, unit, deadline } = req.body;
    const goal = await HealthGoal.create({
      user: req.user._id,
      title,
      category,
      target,
      unit,
      deadline,
      startDate: new Date().toISOString().split('T')[0],
    });
    res.status(201).json({ success: true, data: goal });
  } catch (err) { next(err); }
};

// PUT /api/goals/:id
const updateGoal = async (req, res, next) => {
  try {
    const goal = await HealthGoal.findOne({ _id: req.params.id, user: req.user._id });
    if (!goal) return res.status(404).json({ success: false, message: 'Goal not found' });

    const allowed = ['title', 'category', 'target', 'unit', 'current', 'deadline', 'isCompleted'];
    for (const key of allowed) {
      if (req.body[key] !== undefined) goal[key] = req.body[key];
    }
    if (req.body.isCompleted && !goal.completedAt) goal.completedAt = new Date();
    await goal.save();
    res.json({ success: true, data: goal });
  } catch (err) { next(err); }
};

// DELETE /api/goals/:id
const deleteGoal = async (req, res, next) => {
  try {
    const goal = await HealthGoal.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!goal) return res.status(404).json({ success: false, message: 'Goal not found' });
    res.json({ success: true, message: 'Goal deleted' });
  } catch (err) { next(err); }
};

// ══════════════════════════════════════════════════════════════════════════════
//  ACHIEVEMENTS (computed from real data)
// ══════════════════════════════════════════════════════════════════════════════

// Helper: compute streak (how many consecutive days from today have a matching log)
function computeStreak(logDates) {
  const dateSet = new Set(logDates);
  let streak = 0;
  for (let i = 0; i < 365; i++) {
    const d = new Date(Date.now() - i * 86400000).toISOString().split('T')[0];
    if (dateSet.has(d)) streak++;
    else break;
  }
  return streak;
}

// GET /api/goals/achievements
const getAchievements = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const user = req.user;

    // Parallel data fetching
    const [foodLogs, waterLogs, activityLogs, sleepLogs, weightLogs] = await Promise.all([
      FoodLog.find({ user: userId }).select('date dailyTotals meals').lean(),
      WaterLog.find({ user: userId }).select('date totalIntake').lean(),
      ActivityLog.find({ user: userId }).select('date totalDuration').lean(),
      SleepMoodLog.find({ user: userId, 'sleep.duration': { $gt: 0 } }).select('date').lean(),
      ProgressLog.find({ user: userId }).select('date weight').sort('date').lean(),
    ]);

    // Precompute metrics
    const totalFoodLogs = foodLogs.reduce((s, l) => s + (l.meals?.length || 0), 0);

    const foodStreak = computeStreak(foodLogs.map((l) => l.date));

    const waterGoal = user.dailyWaterGoal || 2500;
    const waterGoalDates = waterLogs.filter((l) => (l.totalIntake || 0) >= waterGoal).map((l) => l.date);
    const waterStreak = computeStreak(waterGoalDates);

    const calGoal = user.dailyCalorieGoal || 2000;
    const nutritionGoalDates = foodLogs
      .filter((l) => {
        const c = l.dailyTotals?.calories || 0;
        return c >= calGoal * 0.9 && c <= calGoal * 1.1;
      })
      .map((l) => l.date);
    const nutritionStreak = computeStreak(nutritionGoalDates);

    const sleepStreak = computeStreak(sleepLogs.map((l) => l.date));

    // Weekly exercise (last 7 days)
    const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString().split('T')[0];
    const weekExercise = activityLogs
      .filter((l) => l.date >= weekAgo)
      .reduce((s, l) => s + (l.totalDuration || 0), 0);

    // Weight goal reached?
    let weightGoalReached = 0;
    if (weightLogs.length >= 2 && user.goal) {
      const latest = weightLogs[weightLogs.length - 1].weight;
      const earliest = weightLogs[0].weight;
      if (user.goal === 'weight_loss' && latest < earliest) weightGoalReached = 1;
      if (user.goal === 'weight_gain' && latest > earliest) weightGoalReached = 1;
      if (user.goal === 'maintenance' && Math.abs(latest - earliest) <= 2) weightGoalReached = 1;
    }

    const metricMap = {
      total_food_logs: totalFoodLogs,
      food_streak: foodStreak,
      water_streak: waterStreak,
      nutrition_streak: nutritionStreak,
      weekly_exercise_minutes: weekExercise,
      weight_goal_reached: weightGoalReached,
      sleep_streak: sleepStreak,
    };

    // Build achievement list with progress
    const achievements = ACHIEVEMENT_DEFINITIONS.map((def) => {
      const current = metricMap[def.metric] || 0;
      const unlocked = current >= def.threshold;
      return {
        key: def.key,
        name: def.name,
        description: def.description,
        icon: def.icon,
        color: def.color,
        category: def.category,
        progress: Math.min(current, def.threshold),
        total: def.threshold,
        unlocked,
      };
    });

    const unlockedCount = achievements.filter((a) => a.unlocked).length;

    res.json({
      success: true,
      data: {
        achievements,
        unlockedCount,
        totalCount: achievements.length,
        completionPercent: Math.round((unlockedCount / achievements.length) * 100),
      },
    });
  } catch (err) { next(err); }
};

// ══════════════════════════════════════════════════════════════════════════════
//  HEALTHY HABIT REMINDERS
// ══════════════════════════════════════════════════════════════════════════════

// GET /api/goals/reminders
const getReminders = async (req, res, next) => {
  try {
    const user = req.user;
    const today = new Date().toISOString().split('T')[0];
    const hour = new Date().getHours();

    const [todayFood, todayWater, todayActivity, todaySleep] = await Promise.all([
      FoodLog.findOne({ user: user._id, date: today }),
      WaterLog.findOne({ user: user._id, date: today }),
      ActivityLog.findOne({ user: user._id, date: today }),
      SleepMoodLog.findOne({ user: user._id, date: today }),
    ]);

    const reminders = [];

    // ── Meal reminders based on time of day ──
    const loggedMealTypes = new Set();
    if (todayFood) {
      for (const meal of todayFood.meals) loggedMealTypes.add(meal.mealType);
    }
    if (hour >= 7 && hour < 11 && !loggedMealTypes.has('breakfast')) {
      reminders.push({
        id: 'breakfast',
        icon: 'utensils',
        title: 'Log Breakfast',
        message: "Good morning! Don't forget to log your breakfast.",
        priority: 'medium',
        action: '/food-log',
      });
    }
    if (hour >= 11 && hour < 15 && !loggedMealTypes.has('lunch')) {
      reminders.push({
        id: 'lunch',
        icon: 'utensils',
        title: 'Log Lunch',
        message: "It's lunchtime! Log your meal to stay on track.",
        priority: 'medium',
        action: '/food-log',
      });
    }
    if (hour >= 17 && hour < 22 && !loggedMealTypes.has('dinner')) {
      reminders.push({
        id: 'dinner',
        icon: 'utensils',
        title: 'Log Dinner',
        message: 'Evening! Remember to log dinner before the day ends.',
        priority: 'medium',
        action: '/food-log',
      });
    }

    // ── Water reminders ──
    const waterGoal = user.dailyWaterGoal || 2500;
    const waterConsumed = todayWater?.totalIntake || 0;
    if (waterConsumed < waterGoal * 0.5 && hour >= 12) {
      reminders.push({
        id: 'water_behind',
        icon: 'droplet',
        title: 'Drink More Water',
        message: `You've only had ${waterConsumed}ml — you're behind on your ${waterGoal}ml goal.`,
        priority: 'high',
        action: '/water-tracking',
      });
    } else if (waterConsumed < waterGoal && hour >= 16) {
      reminders.push({
        id: 'water_catch_up',
        icon: 'droplet',
        title: 'Hydration Check',
        message: `${waterGoal - waterConsumed}ml to go. Finish strong!`,
        priority: 'low',
        action: '/water-tracking',
      });
    }

    // ── Activity reminder ──
    const todayExercise = todayActivity?.totalDuration || 0;
    if (todayExercise === 0 && hour >= 10) {
      reminders.push({
        id: 'exercise',
        icon: 'dumbbell',
        title: 'Get Moving',
        message: 'No exercise logged today. Even a 15 minute walk helps!',
        priority: 'medium',
        action: '/activity-log',
      });
    }

    // ── Sleep logging reminder ──
    if (!todaySleep?.sleep && hour >= 8 && hour < 13) {
      reminders.push({
        id: 'sleep',
        icon: 'moon',
        title: 'Log Last Night\'s Sleep',
        message: 'Track your sleep to identify patterns and improve rest quality.',
        priority: 'low',
        action: '/sleep-mood',
      });
    }

    // ── Mood check-in ──
    const moodCount = todaySleep?.moods?.length || 0;
    if (moodCount === 0 && hour >= 10) {
      reminders.push({
        id: 'mood',
        icon: 'smile',
        title: 'Mood Check-In',
        message: 'How are you feeling today? A quick log helps you spot patterns.',
        priority: 'low',
        action: '/sleep-mood',
      });
    }

    // ── Weight logging (if not logged in 3+ days) ──
    const lastWeight = await ProgressLog.findOne({ user: user._id }).sort({ date: -1 }).lean();
    if (!lastWeight || lastWeight.date < new Date(Date.now() - 3 * 86400000).toISOString().split('T')[0]) {
      reminders.push({
        id: 'weight',
        icon: 'scale',
        title: 'Weigh-In Reminder',
        message: 'It\'s been a few days. Log your weight to track progress.',
        priority: 'low',
        action: '/progress',
      });
    }

    // Sort by priority
    const prio = { high: 0, medium: 1, low: 2 };
    reminders.sort((a, b) => (prio[a.priority] ?? 2) - (prio[b.priority] ?? 2));

    res.json({ success: true, data: { reminders, date: today } });
  } catch (err) { next(err); }
};

export { getGoals, createGoal, updateGoal, deleteGoal, getAchievements, getReminders };
