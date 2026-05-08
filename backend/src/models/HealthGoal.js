import mongoose from 'mongoose';

// ── Health Goal ────────────────────────────────────────────────────────────────
const healthGoalSchema = new mongoose.Schema(
  {
    user:     { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title:    { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ['weight', 'nutrition', 'exercise', 'water', 'sleep', 'custom'],
      default: 'custom',
    },
    target:      { type: Number },             // e.g. target weight, minutes, ml
    unit:        { type: String, default: '' }, // kg, cal, min, ml, hours
    current:     { type: Number, default: 0 },
    startDate:   { type: String, required: true },  // YYYY-MM-DD
    deadline:    { type: String },                    // YYYY-MM-DD (optional)
    isCompleted: { type: Boolean, default: false },
    completedAt: { type: Date },
  },
  { timestamps: true }
);

healthGoalSchema.index({ user: 1, isCompleted: 1 });

export const HealthGoal = mongoose.model('HealthGoal', healthGoalSchema);

// ── Achievement Definition ─────────────────────────────────────────────────────
// These are system-level badge definitions; user progress is computed at runtime
const ACHIEVEMENT_DEFINITIONS = [
  {
    key: 'first_meal',
    name: 'First Steps',
    description: 'Log your first meal',
    icon: 'target',
    color: 'primary',
    category: 'logging',
    threshold: 1,
    metric: 'total_food_logs',
  },
  {
    key: 'streak_7',
    name: '7-Day Streak',
    description: 'Log meals for 7 consecutive days',
    icon: 'flame',
    color: 'orange',
    category: 'streak',
    threshold: 7,
    metric: 'food_streak',
  },
  {
    key: 'streak_30',
    name: 'Monthly Warrior',
    description: 'Log meals for 30 consecutive days',
    icon: 'flame',
    color: 'red',
    category: 'streak',
    threshold: 30,
    metric: 'food_streak',
  },
  {
    key: 'hydration_14',
    name: 'Hydration Master',
    description: 'Meet water goal for 14 days straight',
    icon: 'droplet',
    color: 'blue',
    category: 'water',
    threshold: 14,
    metric: 'water_streak',
  },
  {
    key: 'perfect_week',
    name: 'Perfect Week',
    description: 'Hit all nutrition targets for 7 days in a row',
    icon: 'star',
    color: 'purple',
    category: 'nutrition',
    threshold: 7,
    metric: 'nutrition_streak',
  },
  {
    key: 'exercise_150',
    name: 'Weekly Athlete',
    description: 'Accumulate 150 min of exercise in one week',
    icon: 'dumbbell',
    color: 'green',
    category: 'exercise',
    threshold: 150,
    metric: 'weekly_exercise_minutes',
  },
  {
    key: 'weight_goal',
    name: 'Health Champion',
    description: 'Reach your target weight goal',
    icon: 'trophy',
    color: 'yellow',
    category: 'weight',
    threshold: 1,
    metric: 'weight_goal_reached',
  },
  {
    key: 'meals_50',
    name: 'Food Enthusiast',
    description: 'Log 50 meals total',
    icon: 'utensils',
    color: 'emerald',
    category: 'logging',
    threshold: 50,
    metric: 'total_food_logs',
  },
  {
    key: 'meals_200',
    name: 'Nutrition Expert',
    description: 'Log 200 meals total',
    icon: 'award',
    color: 'amber',
    category: 'logging',
    threshold: 200,
    metric: 'total_food_logs',
  },
  {
    key: 'sleep_7',
    name: 'Sleep Regular',
    description: 'Log sleep for 7 consecutive days',
    icon: 'moon',
    color: 'indigo',
    category: 'sleep',
    threshold: 7,
    metric: 'sleep_streak',
  },
];

export { ACHIEVEMENT_DEFINITIONS };
