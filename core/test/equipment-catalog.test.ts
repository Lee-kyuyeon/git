import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { ALL_EQUIPMENT, EXTRA_EQUIPMENT, EXERCISE_BY_ID, GUIDES, isAvailable } from '../src/index.ts';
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

test('new machine exercises require the matching equipment and have guidance', () => {
  const profile: Profile = { goal: 'health', experience: 'beginner', daysPerWeek: 3, minutesPerSession: 30, equipment: [], injuries: [] };
  for (const id of ['smith_squat', 'smith_bench_press', 'machine_incline_press', 'machine_seated_row', 'machine_lateral_raise', 'assisted_pull_up', 'machine_preacher_curl', 'machine_crunch', 'assisted_dip', 'total_hip_extension', 'total_hip_abduction']) {
    const exercise = EXERCISE_BY_ID.get(id)!;
    assert.ok(exercise, id);
    assert.ok(GUIDES[id]?.setup.length && GUIDES[id]?.steps.length, id);
    assert.equal(exercise.catalogOnly, true, id);
    assert.equal(isAvailable(exercise, profile), false, id);
    assert.equal(isAvailable(exercise, { ...profile, equipment: exercise.equipment }), true, id);
  }
});
