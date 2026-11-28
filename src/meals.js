import { macroKeys } from './model.js';

export const mealTypes = ['Breakfast', 'Lunch', 'Dinner', 'Snack'];

export function mealItems(meal) {
  return meal.items ?? [{ ...meal }];
}

export function makeMeal({ id, date, mealType, items }) {
  const nutrition = Object.fromEntries(macroKeys.map(key => [key, 0]));
  let calories = 0;
  for (const item of items) {
    for (const key of macroKeys) nutrition[key] += item[key];
    calories += item.calories ?? (item.protein * 4 + item.carbs * 4 + item.fat * 9);
  }
  return { id, date, name: mealType, mealType, items: items.map(item => ({ ...item })), ...nutrition, calories };
}

// The draft keeps one ID across failures and retries; saving replaces that ID.
export function upsertMeal(data, meal) {
  const exists = data.meals.some(entry => entry.id === meal.id);
  return { ...data, meals: exists
    ? data.meals.map(entry => entry.id === meal.id ? meal : entry)
    : [...data.meals, meal] };
}
