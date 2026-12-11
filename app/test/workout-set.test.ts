import test from 'node:test';
import assert from 'node:assert/strict';
import { undoRecordedSet } from '../src/data/workoutSet.ts';
import type { Session } from '../src/store.tsx';

const session = {
  id: 'session', startedAt: 1, dayIndex: 0, dayName: 'test', restEndsAt: 100, restTotal: 60,
  lastDone: { ei: 0, si: 1 },
  exercises: [{ exerciseId: 'example', plan: {}, sets: [
    { weightKg: 10, reps: 8, done: true, rpe: 7 },
    { weightKg: 10, reps: 8, done: true, rpe: 8 },
  ] }],
} as unknown as Session;

test('undoing the last completed set clears its rest and preserves other sets', () => {
  const next = undoRecordedSet(session, 0, 1);
  assert.equal(next.exercises[0]!.sets[1]!.done, false);
  assert.equal(next.exercises[0]!.sets[1]!.rpe, undefined);
  assert.equal(next.exercises[0]!.sets[0]!.done, true);
  assert.equal(next.restEndsAt, undefined);
  assert.equal(next.lastDone, undefined);
  assert.equal(session.exercises[0]!.sets[1]!.done, true);
});

test('undoing an earlier set preserves the current rest timer', () => {
  const next = undoRecordedSet(session, 0, 0);
  assert.equal(next.exercises[0]!.sets[0]!.done, false);
  assert.equal(next.restEndsAt, 100);
  assert.deepEqual(next.lastDone, { ei: 0, si: 1 });
});

test('splitting an exercise keeps last completed set and current focus aligned', async () => {
  const { pointersAfterExerciseSplit } = await import('../src/data/workoutSet.ts');
  const session = { focusIndex: 1, lastDone: { ei: 1, si: 0 }, exercises: [{ sets: [{ done: true }, { done: false }] }, { sets: [{ done: true }] }] } as Parameters<typeof pointersAfterExerciseSplit>[0];
  assert.deepEqual(pointersAfterExerciseSplit(session, 0), { focusIndex: 2, lastDone: { ei: 2, si: 0 } });
  const same = { ...session, focusIndex: 0, lastDone: { ei: 0, si: 1 }, exercises: [{ sets: [{ done: false }, { done: true }] }] } as Parameters<typeof pointersAfterExerciseSplit>[0];
  assert.deepEqual(pointersAfterExerciseSplit(same, 0), { focusIndex: 1, lastDone: { ei: 0, si: 0 } });
});
