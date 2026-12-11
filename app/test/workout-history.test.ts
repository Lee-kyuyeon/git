import test from 'node:test';
import assert from 'node:assert/strict';
import { latestRecordedSets } from '../src/data/workoutHistory.ts';

test('display history retains completed sets with missing machine weights', () => {
  const sessions = [{ exercises: [{ exerciseId: 'machine_chest_press', sets: [{ done: true, isWarmup: false, weightKg: 0, reps: 8 }, { done: false, weightKg: 20, reps: 10 }] }] }] as Parameters<typeof latestRecordedSets>[0];
  assert.deepEqual(latestRecordedSets(sessions, 'machine_chest_press').map((set) => [set.weightKg, set.reps]), [[0, 8]]);
  assert.deepEqual(latestRecordedSets(sessions, 'unknown'), []);
});
