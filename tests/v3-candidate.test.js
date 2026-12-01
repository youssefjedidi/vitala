import test from 'node:test';
import assert from 'node:assert/strict';
import { guidedWorkoutReviewMinutes, workoutDurationRule, parseNumber, appendWorkout, freshData, inPeriod, sampleDay, calorieProgressDetails, storageKey } from '../src/model.js';

const session = (exercises, elapsed = 0, startedAt = null) => ({ exercises, elapsed, startedAt, minutes: 30 });

test('an untouched guided workout cannot save, including an undone set', () => {
  assert.equal(guidedWorkoutReviewMinutes(session([{ completed: false }, { loggedSets: [], nextSet: { reps: 8, load: 5 } }]), 1000), null);
});
test('a logged set or completed timed exercise requires a manually entered duration without a timer', () => {
  assert.equal(guidedWorkoutReviewMinutes(session([{ loggedSets: [{ reps: 8, load: 5 }] }]), 1000), '');
  assert.equal(guidedWorkoutReviewMinutes(session([{ completed: true }]), 1000), '');
});
test('elapsed time still rounds with a minimum of one minute', () => {
  assert.equal(guidedWorkoutReviewMinutes(session([{}], 1000), 1000), '1');
  assert.equal(guidedWorkoutReviewMinutes(session([{}], 95000), 100000), '2');
  assert.equal(guidedWorkoutReviewMinutes(session([{}], 0, 1000), 121000), '2');
});
test('calorie labels describe intake, target and remaining amount', () => {
  assert.deepEqual(calorieProgressDetails(1540, 2100), { intake: '1,540 kcal eaten of 2,100 kcal daily target', balance: '560 kcal remaining', value: 1540 });
});
test('calorie balance at and above target remains correct', () => {
  assert.equal(calorieProgressDetails(2100, 2100).balance, '0 kcal remaining');
  assert.deepEqual(calorieProgressDetails(2300, 2100), { intake: '2,300 kcal eaten of 2,100 kcal daily target', balance: '200 kcal over target', value: 2100 });
});
test('V3 storage is isolated from the frozen V1 and V2 keys', () => {
  assert.equal(storageKey, 'vitala-phase3-v3');
});


test('duration confirmation rejects blank, zero, fractional and out-of-range minutes', () => {
  for (const raw of ['', '0', '2.5', '361', 'abc']) assert.ok(parseNumber(raw, workoutDurationRule).error);
  assert.equal(parseNumber('12', workoutDurationRule).value, 12);
});
test('confirmed minutes, not planned minutes, update weekly totals exactly once', () => {
  const data = freshData();
  const entry = { id: 'confirmed', date: sampleDay, activity: 'Guided', minutes: 12 };
  const saved = appendWorkout(data, entry);
  assert.equal(inPeriod(saved.workouts, 'Week').reduce((sum, w) => sum + w.minutes, 0), 132);
  assert.equal(appendWorkout(saved, entry).workouts.length, 5);
  assert.equal(data.workouts.length, 4);
});
