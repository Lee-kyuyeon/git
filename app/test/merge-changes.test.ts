import test from 'node:test';
import assert from 'node:assert/strict';
import { mergeChanges, SaveConflict } from '../src/data/mergeChanges.ts';

test('concurrent independent meal entries are preserved and replay is idempotent', () => {
  const base = { meals: [], settings: { voice: true } };
  const a = { ...base, meals: [{ id: 'a', name: 'A' }] };
  const b = { ...base, meals: [{ id: 'b', name: 'B' }] };
  const merged = mergeChanges(base, b, a) as typeof a;
  assert.deepEqual(merged.meals.map((meal) => meal.id), ['a', 'b']);
  assert.deepEqual(mergeChanges(base, b, merged), merged);
});
test('same field and unkeyed list conflicts are reported', () => {
  assert.throws(() => mergeChanges({ x: 1 }, { x: 2 }, { x: 3 }), SaveConflict);
  assert.throws(() => mergeChanges({ sets: [1] }, { sets: [1, 2] }, { sets: [1, 3] }), SaveConflict);
});
test('independent keys in the same record merge', () => {
  assert.deepEqual(mergeChanges({ settings: { voice: true, sound: true } }, { settings: { voice: false, sound: true } }, { settings: { voice: true, sound: false } }), { settings: { voice: false, sound: false } });
});
