import { describe, expect, it, jest } from '@jest/globals';

await jest.unstable_mockModule('../src/models/FoodLog.js', () => ({
  default: {},
}));

const { recalcDailyTotals } = await import('../src/controllers/foodLogController.js');

describe('foodLogController.recalcDailyTotals', () => {
  it('returns zero totals for empty meals', () => {
    const totals = recalcDailyTotals([]);

    expect(totals).toEqual({
      calories: 0,
      protein: 0,
      carbs: 0,
      fat: 0,
      fiber: 0,
    });
  });

  it('recalculates per-meal totals and daily totals across all meals', () => {
    const meals = [
      {
        mealType: 'breakfast',
        foods: [
          { name: 'Oats', calories: 150, protein: 5, carbs: 27, fat: 3, fiber: 4 },
          { name: 'Milk', calories: 100, protein: 8, carbs: 12, fat: 2, fiber: 0 },
        ],
      },
      {
        mealType: 'lunch',
        foods: [
          { name: 'Rice', calories: 200, protein: 4, carbs: 45, fat: 1, fiber: 1 },
          { name: 'Chicken', calories: 220, protein: 35, carbs: 0, fat: 5, fiber: 0 },
        ],
      },
    ];

    const totals = recalcDailyTotals(meals);

    expect(meals[0].totalCalories).toBe(250);
    expect(meals[0].totalProtein).toBe(13);
    expect(meals[0].totalCarbs).toBe(39);
    expect(meals[0].totalFat).toBe(5);

    expect(meals[1].totalCalories).toBe(420);
    expect(meals[1].totalProtein).toBe(39);
    expect(meals[1].totalCarbs).toBe(45);
    expect(meals[1].totalFat).toBe(6);

    expect(totals).toEqual({
      calories: 670,
      protein: 52,
      carbs: 84,
      fat: 11,
      fiber: 5,
    });
  });

  it('treats missing nutrient values as zero', () => {
    const meals = [
      {
        mealType: 'snack',
        foods: [
          { name: 'Unknown Food', calories: 50 },
          { name: 'Another', protein: 2, carbs: 3 },
        ],
      },
    ];

    const totals = recalcDailyTotals(meals);

    expect(meals[0].totalCalories).toBe(50);
    expect(meals[0].totalProtein).toBe(2);
    expect(meals[0].totalCarbs).toBe(3);
    expect(meals[0].totalFat).toBe(0);

    expect(totals).toEqual({
      calories: 50,
      protein: 2,
      carbs: 3,
      fat: 0,
      fiber: 0,
    });
  });
});
