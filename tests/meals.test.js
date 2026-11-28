import test from 'node:test';
import assert from 'node:assert/strict';
import { freshData, sampleDay, totals } from '../src/model.js';
import { makeMeal, mealItems, upsertMeal } from '../src/meals.js';

const rice = { id: 'rice', name: 'Cooked white rice', grams: 150, calories: 195, protein: 4.035, carbs: 42.255, fat: .42, fibre: .6 };
const chicken = { id: 'chicken', name: 'Roasted chicken breast', grams: 100, calories: 165, protein: 31.02, carbs: 0, fat: 3.57, fibre: 0 };
const lunch = items => makeMeal({ id: 'lunch', date: sampleDay, mealType: 'Lunch', items });

test('grouped foods preserve independent nutrition calculations and do not change seed totals until saved', () => {
  const data = freshData();
  const meal = lunch([rice, chicken]);
  assert.equal(meal.calories, 360);
  assert.equal(meal.protein, 35.055);
  assert.equal(totals(data.meals).calories, 1180);
  const saved = upsertMeal(data, meal);
  assert.equal(totals(saved.meals).calories, 1540);
  assert.equal(saved.goals.calories - totals(saved.meals).calories, 560);
  assert.equal(data.meals.length, 2);
});

test('retrying the same meal ID never appends a duplicate', () => {
  let data = freshData();
  const meal = lunch([rice, chicken]);
  for (let attempt = 0; attempt < 4; attempt++) data = upsertMeal(data, meal);
  assert.equal(data.meals.length, 3);
  assert.equal(totals(data.meals).calories, 1540);
});

test('editing one food replaces the meal while preserving other foods and its ID', () => {
  const original = upsertMeal(freshData(), lunch([rice, chicken]));
  const smallerRice = { ...rice, grams: 100, calories: 130, protein: 2.69, carbs: 28.17, fat: .28, fibre: .4 };
  const edited = upsertMeal(original, lunch([smallerRice, chicken]));
  assert.equal(edited.meals.length, 3);
  assert.equal(edited.meals.at(-1).id, 'lunch');
  assert.deepEqual(edited.meals.at(-1).items[1], chicken);
  assert.equal(totals(edited.meals).calories, 1475);
  assert.equal(totals(original.meals).calories, 1540);
});

test('removing one food and then a whole meal produces the corresponding totals', () => {
  const saved = upsertMeal(freshData(), lunch([rice, chicken]));
  const edited = upsertMeal(saved, lunch([chicken]));
  assert.equal(totals(edited.meals).calories, 1345);
  const removed = { ...edited, meals: edited.meals.filter(meal => meal.id !== 'lunch') };
  assert.equal(totals(removed.meals).calories, 1180);
});

test('legacy macro-only entries remain editable and survive JSON persistence', () => {
  const seed = freshData();
  const legacy = seed.meals[0];
  const converted = makeMeal({ id: legacy.id, date: legacy.date, mealType: legacy.name, items: mealItems(legacy) });
  const saved = JSON.parse(JSON.stringify(upsertMeal(seed, converted)));
  assert.equal(saved.meals.length, 2);
  assert.equal(totals(saved.meals).calories, 1180);
  assert.equal(saved.meals[0].items[0].protein, 40);
});

test('calories round after adding foods, including manual entries without calorie values', () => {
  const manual = { id: 'manual', name: 'Manual food', protein: 1, carbs: 2, fat: 3, fibre: 1 };
  assert.equal(lunch([manual]).calories, 39);
  const fractional = lunch([{ ...rice, calories: 100.4 }, { ...chicken, calories: 100.4 }]);
  assert.equal(fractional.calories, 200.8);
  assert.equal(totals([fractional]).calories, 201);
});
