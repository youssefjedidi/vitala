import test from 'node:test';
import assert from 'node:assert/strict';
import {
  defaultProfile, fitnessGoals, goalSelectionError, makePlan, planGoals,
  suggestedWorkoutDays, weekdays, workoutExercises, workoutPlanForDate,
} from '../src/model.js';

test('a legacy single-goal plan keeps its workout, menu and dose', () => {
  const plan = makePlan(defaultProfile);
  assert.deepEqual(plan.goals, ['Build strength']);
  assert.deepEqual(plan.moves, ['Goblet squat', 'Dumbbell row', 'Dumbbell floor press']);
  assert.deepEqual(plan.sessionDays, ['Mon', 'Wed', 'Fri']);
  assert.deepEqual(plan.meals.map(meal => meal.name), ['Yogurt and oat bowl', 'Chicken and cucumber couscous', 'Tomato and lentil pasta']);
  assert.deepEqual(workoutExercises(plan).slice(1, -1).map(exercise => [exercise.sets, exercise.reps]), [['3', '8'], ['3', '8'], ['3', '8']]);
  const legacy = { ...plan, goals: undefined, workouts: undefined };
  assert.deepEqual(planGoals(legacy), ['Build strength']);
  assert.equal(workoutPlanForDate(legacy, '2026-11-02'), legacy);
});

test('five selected days alternate strength and endurance, with the right session for each date', () => {
  const plan = makePlan({ ...defaultProfile, goals: ['Build strength', 'Improve endurance'], days: '5', sessionDays: weekdays.slice(0, 5) });
  assert.deepEqual(plan.workouts.map(workout => workout.goal), ['Build strength', 'Improve endurance', 'Build strength', 'Improve endurance', 'Build strength']);
  assert.deepEqual(plan.workouts.map(workout => workout.day), ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']);
  const tuesday = workoutPlanForDate(plan, '2026-11-03');
  assert.equal(tuesday.title, 'Endurance session');
  assert.equal(workoutExercises(tuesday).every(exercise => exercise.minutes && !exercise.sets), true);
  const monday = workoutPlanForDate(plan, '2026-11-02');
  assert.equal(monday.title, 'Full-body strength');
  assert.equal(workoutExercises(monday).some(exercise => exercise.sets === '3'), true);
});

test('one-day mixed sessions preserve every goal and combine strength sets with timed movement', () => {
  const plan = makePlan({ ...defaultProfile, goals: ['Build strength', 'Improve endurance', 'Stay active'], days: '1', sessionDays: ['Sun'], minutes: '15' });
  const session = workoutPlanForDate(plan, '2026-11-08');
  assert.deepEqual(session.goals, ['Build strength', 'Improve endurance', 'Stay active']);
  assert.equal(new Set(session.moves).size, session.moves.length);
  assert.equal(workoutExercises(session).filter(exercise => exercise.sets).length, 1);
  assert.equal(workoutExercises(session).filter(exercise => exercise.minutes).length, 4);
  assert.equal(session.blocks.reduce((sum, block) => sum + block.minutes, session.warmup + session.cooldown), 15);
});

test('conflicting or empty choices are rejected rather than silently discarded', () => {
  const conflicting = { ...defaultProfile, goals: ['Build strength', 'Lose weight', 'Maintain weight'] };
  assert.match(goalSelectionError(conflicting), /Choose either Lose weight or Maintain weight/);
  assert.throws(() => makePlan(conflicting), /Choose either Lose weight or Maintain weight/);
  assert.equal(goalSelectionError({ ...defaultProfile, goals: [] }), 'Select at least one goal.');
  assert.throws(() => makePlan({ ...defaultProfile, goals: [] }), /Select at least one goal/);
});

test('editing equipment, diet, days and meal swaps keeps all selected goals', () => {
  const original = makePlan({ ...defaultProfile, goals: ['Improve endurance', 'Build strength'] });
  const updated = makePlan({ ...original, equipment: 'Bodyweight only', diet: 'Vegetarian + no dairy', mealSwaps: ['Lunch'], days: '2', sessionDays: ['Sat', 'Tue'] });
  assert.deepEqual(updated.goals, ['Build strength', 'Improve endurance']);
  assert.deepEqual(updated.sessionDays, ['Tue', 'Sat']);
  assert.equal(updated.meals[0].name, 'Apple cinnamon oats');
  assert.equal(updated.meals[1].name, 'White bean and tomato salad');
  assert.equal(updated.workouts[0].moves[0], 'Chair squat');
  assert.equal(updated.workouts[1].moves[0], 'Standing march');
});

test('all supported goal combinations retain their goals across 1–7 days and all equipment', () => {
  let cases = 0;
  for (let mask = 1; mask < 2 ** fitnessGoals.length; mask += 1) {
    const goals = fitnessGoals.filter((_, index) => mask & (1 << index));
    if (goalSelectionError({ goals })) continue;
    for (let days = 1; days <= 7; days += 1) {
      for (const equipment of ['Dumbbells', 'Bodyweight only', 'Basic gym']) {
        for (const minutes of ['15', '20', '30', '45']) {
          const plan = makePlan({ ...defaultProfile, goals, days: String(days), minutes, equipment });
          assert.deepEqual(plan.sessionDays, suggestedWorkoutDays[days]);
          assert.equal(plan.workouts.length, days);
          assert.deepEqual(fitnessGoals.filter(goal => plan.workouts.some(workout => workout.goals.includes(goal))), goals);
          for (const workout of plan.workouts) {
            assert.equal(workout.blocks.reduce((sum, block) => sum + block.minutes, workout.warmup + workout.cooldown), Number(minutes));
            assert.equal(workout.blocks.every(block => block.minutes > 0), true);
            assert.equal(workoutExercises(workout).every(exercise => typeof exercise.cue === 'string'), true);
          }
          cases += 1;
        }
      }
    }
  }
  assert.equal(cases, 1932);
});
