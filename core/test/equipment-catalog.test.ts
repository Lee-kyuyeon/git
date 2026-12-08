import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { ALL_EQUIPMENT, EXTRA_EQUIPMENT, EXERCISE_BY_ID, isAvailable } from '../src/index.ts';
import type { Profile } from '../src/types.ts';

test('equipment catalog entries have unique ids and valid exercise references', () => {
  const ids = EXTRA_EQUIPMENT.map((item) => item.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(new Set(ALL_EQUIPMENT).size, ALL_EQUIPMENT.length);
  for (const item of EXTRA_EQUIPMENT) {
    assert.ok(ALL_EQUIPMENT.includes(item.id));
    for (const id of item.exerciseIds) assert.ok(EXERCISE_BY_ID.has(id), `${item.id}: ${id}`);
  }
});

test('a catalog relationship does not make an unverified machine a different machine', () => {
  const profile: Profile = { goal: 'health', experience: 'intermediate', daysPerWeek: 3, minutesPerSession: 30, equipment: ['plateChest'], injuries: [] };
  assert.equal(isAvailable(EXERCISE_BY_ID.get('machine_chest_press')!, profile), false);
});
