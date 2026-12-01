import test from 'node:test';
import assert from 'node:assert/strict';
import { parsePortion, workoutDurationNote } from '../src/model.js';

test('the minimum-duration note applies only to a positive sub-minute timer', () => {
  for (const elapsed of [1, 7000, 59999]) {
    assert.equal(workoutDurationNote(elapsed), 'The timer rounds durations under 1 minute up to 1 minute. You can edit the duration before saving.');
  }
  for (const elapsed of [0, 60000, 760000]) assert.equal(workoutDurationNote(elapsed), '');
});

test('blank portion guidance matches the selected unit and preserves the food limits', () => {
  assert.equal(parsePortion('', 0, 'g').error, 'Enter how much you ate, for example 100 g. Use a number from 1 to 5000.');
  assert.match(parsePortion('  ', 0, 'oz').error, /5 oz.*between 1 g and 5 kg/);
  assert.match(parsePortion('', 0, 'cup').error, /1 cup.*between 1 g and 5 kg/);
  assert.ok(parsePortion('', 100, 'g').error);
});

test('nonblank portions keep V3 validation and gram-based conversion values', () => {
  for (const grams of [1, 100, 5 * 28.349523125, 250, 5000]) {
    assert.deepEqual(parsePortion('1', grams, 'g'), { value: grams });
  }
  for (const grams of [0, -1, 0.5, 5001, NaN, Infinity]) {
    assert.ok(parsePortion('1', grams, 'g').error);
  }
});
