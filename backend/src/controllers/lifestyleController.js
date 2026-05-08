import WaterLog from '../models/WaterLog.js';
import ActivityLog from '../models/ActivityLog.js';
import FoodLog from '../models/FoodLog.js';
import ProgressLog from '../models/ProgressLog.js';

// ─── WATER ────────────────────────────────────────────────────────────────────

// GET /api/lifestyle/water?date=YYYY-MM-DD
const getWater = async (req, res, next) => {
  try {
    const date = req.query.date || new Date().toISOString().split('T')[0];
    const log = await WaterLog.findOne({ user: req.user._id, date });
    res.json({ success: true, data: log || { date, entries: [], totalIntake: 0 } });
  } catch (err) { next(err); }
};

// POST /api/lifestyle/water
const addWater = async (req, res, next) => {
  try {
    const { date, amount, time } = req.body;
    let log = await WaterLog.findOne({ user: req.user._id, date });
    if (!log) log = new WaterLog({ user: req.user._id, date, entries: [], totalIntake: 0 });

    log.entries.push({ amount, time });
    log.totalIntake += amount;
    await log.save();
    res.status(201).json({ success: true, data: log });
  } catch (err) { next(err); }
};

// DELETE /api/lifestyle/water/:date/entries/:entryId
const deleteWaterEntry = async (req, res, next) => {
  try {
    const { date, entryId } = req.params;
    const log = await WaterLog.findOne({ user: req.user._id, date });
    if (!log) return res.status(404).json({ success: false, message: 'Log not found' });

    const entry = log.entries.id(entryId);
    if (!entry) return res.status(404).json({ success: false, message: 'Entry not found' });

    log.totalIntake = Math.max(0, log.totalIntake - entry.amount);
    log.entries = log.entries.filter((e) => e._id.toString() !== entryId);
    await log.save();
    res.json({ success: true, data: log });
  } catch (err) { next(err); }
};

// ─── ACTIVITY ─────────────────────────────────────────────────────────────────

// GET /api/lifestyle/activity?date=YYYY-MM-DD
const getActivity = async (req, res, next) => {
  try {
    const date = req.query.date || new Date().toISOString().split('T')[0];
    const log = await ActivityLog.findOne({ user: req.user._id, date });
    res.json({ success: true, data: log || { date, activities: [], totalDuration: 0, totalCaloriesBurned: 0 } });
  } catch (err) { next(err); }
};

// POST /api/lifestyle/activity
const addActivity = async (req, res, next) => {
  try {
    const { date, name, category, duration, caloriesBurned, notes } = req.body;
    let log = await ActivityLog.findOne({ user: req.user._id, date });
    if (!log) log = new ActivityLog({ user: req.user._id, date, activities: [] });

    log.activities.push({ name, category, duration, caloriesBurned, notes });
    log.totalDuration      = log.activities.reduce((s, a) => s + a.duration, 0);
    log.totalCaloriesBurned = log.activities.reduce((s, a) => s + (a.caloriesBurned || 0), 0);
    await log.save();
    res.status(201).json({ success: true, data: log });
  } catch (err) { next(err); }
};

// DELETE /api/lifestyle/activity/:date/activities/:activityId
const deleteActivity = async (req, res, next) => {
  try {
    const { date, activityId } = req.params;
    const log = await ActivityLog.findOne({ user: req.user._id, date });
    if (!log) return res.status(404).json({ success: false, message: 'Log not found' });

    log.activities = log.activities.filter((a) => a._id.toString() !== activityId);
    log.totalDuration       = log.activities.reduce((s, a) => s + a.duration, 0);
    log.totalCaloriesBurned = log.activities.reduce((s, a) => s + (a.caloriesBurned || 0), 0);
    await log.save();
    res.json({ success: true, data: log });
  } catch (err) { next(err); }
};

// ─── GOAL ACHIEVEMENT NOTIFICATIONS ───────────────────────────────────────────

// GET /api/lifestyle/notifications
const getNotifications = async (req, res, next) => {
  try {
    const user = req.user;
    const today = new Date().toISOString().split('T')[0];
    const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString().split('T')[0];

    const [todayFood, todayWater, todayActivity, weekWater, weekFood, weekActivity, recentWeight] = await Promise.all([
      FoodLog.findOne({ user: user._id, date: today }),
      WaterLog.findOne({ user: user._id, date: today }),
      ActivityLog.findOne({ user: user._id, date: today }),
      WaterLog.find({ user: user._id, date: { $gte: weekAgo, $lte: today } }),
      FoodLog.find({ user: user._id, date: { $gte: weekAgo, $lte: today } }),
      ActivityLog.find({ user: user._id, date: { $gte: weekAgo, $lte: today } }),
      ProgressLog.find({ user: user._id }).sort({ date: -1 }).limit(2),
    ]);

    const notifications = [];
    const calGoal = user.dailyCalorieGoal || 2000;
    const waterGoal = user.dailyWaterGoal || 2500;

    // ── Today's achievements ──
    const todayCals = todayFood?.dailyTotals?.calories || 0;
    if (todayCals > 0 && todayCals >= calGoal * 0.9 && todayCals <= calGoal * 1.1) {
      notifications.push({
        type: 'achievement',
        icon: 'target',
        title: 'Calorie Goal Hit!',
        message: `You've consumed ${Math.round(todayCals)} cal today — right on target!`,
        time: 'Today',
      });
    }

    const todayWaterAmount = todayWater?.totalIntake || 0;
    if (todayWaterAmount >= waterGoal) {
      notifications.push({
        type: 'achievement',
        icon: 'droplet',
        title: 'Hydration Goal Complete!',
        message: `You've hit your ${waterGoal}ml water goal today!`,
        time: 'Today',
      });
    } else if (todayWaterAmount >= waterGoal * 0.75) {
      notifications.push({
        type: 'progress',
        icon: 'droplet',
        title: 'Almost There — Water',
        message: `${Math.round(waterGoal - todayWaterAmount)}ml more to reach your water goal.`,
        time: 'Today',
      });
    }

    const todayExercise = todayActivity?.totalDuration || 0;
    if (todayExercise >= 30) {
      notifications.push({
        type: 'achievement',
        icon: 'dumbbell',
        title: 'Workout Complete!',
        message: `${todayExercise} minutes of exercise logged today. Great job!`,
        time: 'Today',
      });
    }

    // ── Streak detection ──
    const dates = [];
    for (let i = 0; i < 7; i++) {
      dates.push(new Date(Date.now() - i * 86400000).toISOString().split('T')[0]);
    }
    const foodDates = new Set(weekFood.map((l) => l.date));
    let streak = 0;
    for (const d of dates) {
      if (foodDates.has(d)) streak++;
      else break;
    }
    if (streak >= 7) {
      notifications.push({
        type: 'achievement',
        icon: 'flame',
        title: '7-Day Logging Streak!',
        message: 'You\'ve logged meals for 7 consecutive days. Outstanding commitment!',
        time: 'This week',
      });
    } else if (streak >= 3) {
      notifications.push({
        type: 'milestone',
        icon: 'flame',
        title: `${streak}-Day Streak!`,
        message: `You've logged meals ${streak} days in a row. Keep going!`,
        time: 'This week',
      });
    }

    // ── Weekly activity milestone ──
    const weekTotalExercise = weekActivity.reduce((s, l) => s + (l.totalDuration || 0), 0);
    if (weekTotalExercise >= 150) {
      notifications.push({
        type: 'achievement',
        icon: 'trophy',
        title: 'Weekly Exercise Goal!',
        message: `${weekTotalExercise} minutes of exercise this week — meets WHO recommended 150 min/week!`,
        time: 'This week',
      });
    }

    // ── Weight progress ──
    if (recentWeight.length >= 2) {
      const latest = recentWeight[0].weight;
      const prev = recentWeight[1].weight;
      const diff = +(latest - prev).toFixed(1);
      const goalType = user.goal || 'maintenance';

      if (goalType === 'weight_loss' && diff < 0) {
        notifications.push({
          type: 'achievement',
          icon: 'trending-down',
          title: 'Weight Loss Progress!',
          message: `You've lost ${Math.abs(diff)} kg since your last weigh-in. Keep it up!`,
          time: 'Recent',
        });
      } else if (goalType === 'weight_gain' && diff > 0) {
        notifications.push({
          type: 'achievement',
          icon: 'trending-up',
          title: 'Weight Gain Progress!',
          message: `You've gained ${diff} kg since your last weigh-in — moving toward your goal!`,
          time: 'Recent',
        });
      }
    }

    // ── Protein goal ──
    const todayProtein = todayFood?.dailyTotals?.protein || 0;
    const proteinTarget = (calGoal * 0.25) / 4;
    if (todayProtein >= proteinTarget) {
      notifications.push({
        type: 'achievement',
        icon: 'zap',
        title: 'Protein Target Reached!',
        message: `${Math.round(todayProtein)}g protein today — meeting your daily target.`,
        time: 'Today',
      });
    }

    // ── Reminder if nothing logged today ──
    if (!todayFood && !todayWater && !todayActivity) {
      notifications.push({
        type: 'reminder',
        icon: 'bell',
        title: 'Start Your Day',
        message: 'You haven\'t logged anything today yet. Log a meal or water to stay on track!',
        time: 'Today',
      });
    }

    res.json({ success: true, data: { notifications, date: today } });
  } catch (err) { next(err); }
};

// ─── LIFESTYLE HABIT SUMMARY ─────────────────────────────────────────────────

// GET /api/lifestyle/summary?days=7
const getLifestyleSummary = async (req, res, next) => {
  try {
    const user = req.user;
    const days = Math.min(parseInt(req.query.days) || 7, 30);
    const endDate = new Date().toISOString().split('T')[0];
    const startDate = new Date(Date.now() - days * 86400000).toISOString().split('T')[0];

    const [waterLogs, activityLogs, foodLogs, weightLogs] = await Promise.all([
      WaterLog.find({ user: user._id, date: { $gte: startDate, $lte: endDate } }).sort('date'),
      ActivityLog.find({ user: user._id, date: { $gte: startDate, $lte: endDate } }).sort('date'),
      FoodLog.find({ user: user._id, date: { $gte: startDate, $lte: endDate } }).sort('date'),
      ProgressLog.find({ user: user._id, date: { $gte: startDate, $lte: endDate } }).sort('date'),
    ]);

    const waterGoal = user.dailyWaterGoal || 2500;
    const calGoal = user.dailyCalorieGoal || 2000;

    // ── Water summary ──
    const waterDaysLogged = waterLogs.length;
    const waterTotalIntake = waterLogs.reduce((s, l) => s + (l.totalIntake || 0), 0);
    const waterAvgIntake = waterDaysLogged ? +(waterTotalIntake / waterDaysLogged).toFixed(0) : 0;
    const waterGoalHitDays = waterLogs.filter((l) => (l.totalIntake || 0) >= waterGoal).length;

    // ── Activity summary ──
    const activityDaysLogged = activityLogs.length;
    const totalExerciseMin = activityLogs.reduce((s, l) => s + (l.totalDuration || 0), 0);
    const totalCalBurned = activityLogs.reduce((s, l) => s + (l.totalCaloriesBurned || 0), 0);
    const avgExerciseMin = activityDaysLogged ? +(totalExerciseMin / activityDaysLogged).toFixed(0) : 0;

    // Activity by category
    const categoryBreakdown = {};
    for (const log of activityLogs) {
      for (const a of log.activities) {
        const cat = a.category || 'other';
        if (!categoryBreakdown[cat]) categoryBreakdown[cat] = { count: 0, duration: 0, calories: 0 };
        categoryBreakdown[cat].count++;
        categoryBreakdown[cat].duration += a.duration || 0;
        categoryBreakdown[cat].calories += a.caloriesBurned || 0;
      }
    }

    // ── Nutrition summary ──
    const foodDaysLogged = foodLogs.length;
    const nutritionTotals = { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 };
    const mealTypeCounts = { breakfast: 0, lunch: 0, dinner: 0, snack: 0 };
    for (const log of foodLogs) {
      nutritionTotals.calories += log.dailyTotals.calories || 0;
      nutritionTotals.protein  += log.dailyTotals.protein  || 0;
      nutritionTotals.carbs    += log.dailyTotals.carbs    || 0;
      nutritionTotals.fat      += log.dailyTotals.fat      || 0;
      nutritionTotals.fiber    += log.dailyTotals.fiber    || 0;
      for (const meal of log.meals) {
        mealTypeCounts[meal.mealType] = (mealTypeCounts[meal.mealType] || 0) + 1;
      }
    }
    const nutritionAvg = foodDaysLogged ? {
      calories: +(nutritionTotals.calories / foodDaysLogged).toFixed(0),
      protein:  +(nutritionTotals.protein  / foodDaysLogged).toFixed(1),
      carbs:    +(nutritionTotals.carbs    / foodDaysLogged).toFixed(1),
      fat:      +(nutritionTotals.fat      / foodDaysLogged).toFixed(1),
      fiber:    +(nutritionTotals.fiber    / foodDaysLogged).toFixed(1),
    } : null;
    const calGoalHitDays = foodLogs.filter((l) => {
      const c = l.dailyTotals.calories || 0;
      return c >= calGoal * 0.9 && c <= calGoal * 1.1;
    }).length;

    // ── Weight summary ──
    const weightSummary = weightLogs.length >= 1 ? {
      latest: weightLogs[weightLogs.length - 1].weight,
      earliest: weightLogs[0].weight,
      change: +(weightLogs[weightLogs.length - 1].weight - weightLogs[0].weight).toFixed(1),
      entries: weightLogs.length,
    } : null;

    // ── Daily timeline ──
    const dailyTimeline = [];
    for (let i = 0; i < days; i++) {
      const d = new Date(Date.now() - i * 86400000).toISOString().split('T')[0];
      const wl = waterLogs.find((l) => l.date === d);
      const al = activityLogs.find((l) => l.date === d);
      const fl = foodLogs.find((l) => l.date === d);
      dailyTimeline.push({
        date: d,
        calories: fl?.dailyTotals?.calories || 0,
        water: wl?.totalIntake || 0,
        exercise: al?.totalDuration || 0,
        mealsLogged: fl?.meals?.length || 0,
      });
    }

    // ── Overall score ──
    const loggingConsistency = Math.round((foodDaysLogged / days) * 100);
    const waterConsistency = Math.round((waterGoalHitDays / days) * 100);
    const exerciseScore = Math.min(100, Math.round((totalExerciseMin / (days * 30)) * 100));
    const overallScore = Math.round((loggingConsistency + waterConsistency + exerciseScore) / 3);

    res.json({
      success: true,
      data: {
        period: { days, startDate, endDate },
        water: {
          daysLogged: waterDaysLogged,
          totalIntake: waterTotalIntake,
          avgIntake: waterAvgIntake,
          goalHitDays: waterGoalHitDays,
          goal: waterGoal,
        },
        activity: {
          daysLogged: activityDaysLogged,
          totalMinutes: totalExerciseMin,
          totalCaloriesBurned: totalCalBurned,
          avgMinutesPerDay: avgExerciseMin,
          categoryBreakdown,
        },
        nutrition: {
          daysLogged: foodDaysLogged,
          averages: nutritionAvg,
          calGoalHitDays,
          mealTypeCounts,
          calGoal,
        },
        weight: weightSummary,
        dailyTimeline: dailyTimeline.reverse(),
        scores: {
          loggingConsistency,
          waterConsistency,
          exerciseScore,
          overallScore,
        },
      },
    });
  } catch (err) { next(err); }
};

export { getWater, addWater, deleteWaterEntry, getActivity, addActivity, deleteActivity, getNotifications, getLifestyleSummary };
