import mongoose from 'mongoose';

const foodItemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    calories: { type: Number, required: true },
    protein: { type: Number, default: 0 },   // g
    carbs: { type: Number, default: 0 },     // g
    fat: { type: Number, default: 0 },       // g
    fiber: { type: Number, default: 0 },     // g
    sugar: { type: Number, default: 0 },     // g
    sodium: { type: Number, default: 0 },    // mg
    servingSize: { type: Number, default: 100 },
    servingUnit: { type: String, default: 'g' },
  },
  { _id: false }
);

const mealSchema = new mongoose.Schema(
  {
    mealType: {
      type: String,
      enum: ['breakfast', 'lunch', 'snack', 'dinner'],
      required: true,
    },
    foods: [foodItemSchema],
    totalCalories: { type: Number, default: 0 },
    totalProtein: { type: Number, default: 0 },
    totalCarbs: { type: Number, default: 0 },
    totalFat: { type: Number, default: 0 },
    notes: { type: String },
  },
  { _id: true }
);

const foodLogSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: String, required: true }, // YYYY-MM-DD
    meals: [mealSchema],
    dailyTotals: {
      calories: { type: Number, default: 0 },
      protein: { type: Number, default: 0 },
      carbs: { type: Number, default: 0 },
      fat: { type: Number, default: 0 },
      fiber: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

// Compound index: one log per user per day
foodLogSchema.index({ user: 1, date: 1 }, { unique: true });

export default mongoose.model('FoodLog', foodLogSchema);
