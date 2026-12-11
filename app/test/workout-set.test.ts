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
