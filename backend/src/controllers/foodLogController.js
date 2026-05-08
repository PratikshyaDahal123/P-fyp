import FoodLog from '../models/FoodLog.js';

const recalcDailyTotals = (meals) => {
  const totals = { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 };
  for (const meal of meals) {
    meal.totalCalories = meal.foods.reduce((s, f) => s + (f.calories || 0), 0);
    meal.totalProtein  = meal.foods.reduce((s, f) => s + (f.protein  || 0), 0);
    meal.totalCarbs    = meal.foods.reduce((s, f) => s + (f.carbs    || 0), 0);
    meal.totalFat      = meal.foods.reduce((s, f) => s + (f.fat      || 0), 0);
    totals.calories += meal.totalCalories;
    totals.protein  += meal.totalProtein;
    totals.carbs    += meal.totalCarbs;
    totals.fat      += meal.totalFat;
    totals.fiber    += meal.foods.reduce((s, f) => s + (f.fiber || 0), 0);
  }
  return totals;
};

// GET /api/food-logs?date=YYYY-MM-DD
const getLog = async (req, res, next) => {
  try {
    const date = req.query.date || new Date().toISOString().split('T')[0];
    let log = await FoodLog.findOne({ user: req.user._id, date });
    if (!log) log = { user: req.user._id, date, meals: [], dailyTotals: {} };
    res.json({ success: true, data: log });
  } catch (err) { next(err); }
};

// GET /api/food-logs/range?start=YYYY-MM-DD&end=YYYY-MM-DD
const getLogRange = async (req, res, next) => {
  try {
    const { start, end } = req.query;
    const logs = await FoodLog.find({ user: req.user._id, date: { $gte: start, $lte: end } }).sort('date');
    res.json({ success: true, data: logs });
  } catch (err) { next(err); }
};

// POST /api/food-logs/:date/meals  — add a meal entry
const addMeal = async (req, res, next) => {
  try {
    const { date } = req.params;
    let log = await FoodLog.findOne({ user: req.user._id, date });
    if (!log) log = new FoodLog({ user: req.user._id, date, meals: [] });

    log.meals.push(req.body);
    log.dailyTotals = recalcDailyTotals(log.meals);
    await log.save();
    res.status(201).json({ success: true, data: log });
  } catch (err) { next(err); }
};

// PUT /api/food-logs/:date/meals/:mealId  — update a meal
const updateMeal = async (req, res, next) => {
  try {
    const { date, mealId } = req.params;
    const log = await FoodLog.findOne({ user: req.user._id, date });
    if (!log) return res.status(404).json({ success: false, message: 'Log not found' });

    const meal = log.meals.id(mealId);
    if (!meal) return res.status(404).json({ success: false, message: 'Meal not found' });

    Object.assign(meal, req.body);
    log.dailyTotals = recalcDailyTotals(log.meals);
    await log.save();
    res.json({ success: true, data: log });
  } catch (err) { next(err); }
};

// DELETE /api/food-logs/:date/meals/:mealId
const deleteMeal = async (req, res, next) => {
  try {
    const { date, mealId } = req.params;
    const log = await FoodLog.findOne({ user: req.user._id, date });
    if (!log) return res.status(404).json({ success: false, message: 'Log not found' });

    log.meals = log.meals.filter((m) => m._id.toString() !== mealId);
    log.dailyTotals = recalcDailyTotals(log.meals);
    await log.save();
    res.json({ success: true, data: log });
  } catch (err) { next(err); }
};

export { recalcDailyTotals, getLog, getLogRange, addMeal, updateMeal, deleteMeal };
