import { test } from 'node:test';
import assert from 'node:assert/strict';
import { workoutCalories, todayWorkoutCalories } from '../src/nutrition.ts';
import type { Session } from '../src/store.tsx';
const session = { id: 'synthetic', startedAt: 1700000000000, endedAt: 1700003600000, dayIndex: null, dayName: '운동', exercises: [{ exerciseId: 'test', plan: {}, sets: [{ done: true, reps: 10, weightKg: 10 }] }] } as unknown as Session;
test('workout estimates use completed activity, duration and supplied weight', () => {
  assert.equal(workoutCalories(session, 70), 175);
  assert.equal(workoutCalories(session), null);
  assert.equal(workoutCalories({ ...session, endedAt: undefined }, 70), null);
  assert.equal(workoutCalories({ ...session, endedAt: session.startedAt + 4 * 3600000 }, 70), null);
  assert.equal(workoutCalories({ ...session, exercises: [] }, 70), null);
});
test('daily summary does not invent missing estimates', () => {
  assert.deepEqual(todayWorkoutCalories([session], undefined, new Date(session.startedAt)), { kcal: null, incomplete: true });
  assert.deepEqual(todayWorkoutCalories([], 70, new Date(session.startedAt)), { kcal: null, incomplete: false });
});
