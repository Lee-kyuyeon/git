import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { EXERCISE_BY_ID, setGymEquipmentStatus, isAvailable, generateProgram } from '../src/index.ts';
import type { Profile } from '../src/types.ts';

const original: Profile = { goal: 'health', experience: 'beginner', daysPerWeek: 3, minutesPerSession: 30, equipment: ['kettlebell', 'legPress', 'latPulldown'], equipmentStatus: { legPress: 'unknown', latPulldown: 'estimated' }, injuries: [] };
test('unconfirmed equipment is excluded and a single confirmed edit preserves other selections', () => {
  assert.equal(isAvailable(EXERCISE_BY_ID.get('leg_press')!, original), false);
  assert.equal(isAvailable(EXERCISE_BY_ID.get('lat_pulldown')!, original), false);
  const verified = setGymEquipmentStatus(original, 'legPress', 'confirmed');
  assert.equal(isAvailable(EXERCISE_BY_ID.get('leg_press')!, verified), true);
  assert.ok(verified.equipment.includes('kettlebell'));
  assert.equal(original.equipmentStatus?.legPress, 'unknown');
  assert.equal(isAvailable(EXERCISE_BY_ID.get('leg_press')!, setGymEquipmentStatus(verified, 'legPress', 'unknown')), false);
  for (const day of generateProgram(verified).days) for (const exercise of day.exercises) assert.ok(isAvailable(EXERCISE_BY_ID.get(exercise.exerciseId)!, verified));
});
test('flat bench and bench rack are not treated as incline bench or squat rack', () => {
  const p: Profile = { ...original, equipment: ['barbell', 'dumbbell', 'flatBench', 'benchPressRack'], equipmentStatus: undefined };
  assert.equal(isAvailable(EXERCISE_BY_ID.get('bb_bench_press')!, p), true);
  assert.equal(isAvailable(EXERCISE_BY_ID.get('db_bench_press')!, p), true);
  assert.equal(isAvailable(EXERCISE_BY_ID.get('incline_db_press')!, p), false);
  assert.equal(isAvailable(EXERCISE_BY_ID.get('bb_squat')!, p), false);
  assert.equal(isAvailable(EXERCISE_BY_ID.get('back_extension')!, p), false);
});
