import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { ALL_EQUIPMENT, EXERCISE_BY_ID, PROVIDED_GYM, applyProvidedGym, setGymEquipmentStatus, isAvailable, generateProgram } from '../src/index.ts';
import type { Profile } from '../src/types.ts';

const original: Profile = { goal: 'health', experience: 'beginner', daysPerWeek: 3, minutesPerSession: 30, equipment: ['kettlebell'], injuries: [] };
test('제공된 장비는 빠짐없이 등록하고 추정과 미확정은 보유 기구에서 제외한다', () => {
  assert.equal(new Set(PROVIDED_GYM.map((item) => item.id)).size, PROVIDED_GYM.length);
  for (const item of PROVIDED_GYM) assert.ok(ALL_EQUIPMENT.includes(item.id), item.id);
  const p = applyProvidedGym(original);
  assert.equal(PROVIDED_GYM.length, 27);
  for (const item of PROVIDED_GYM) assert.equal(p.equipment.includes(item.id), item.status === 'confirmed', item.id);
  assert.equal(p.equipmentStatus?.shoulderPressMachine, 'estimated');
  assert.equal(p.equipmentStatus?.legPress, 'unknown');
  assert.ok(!original.equipmentStatus && original.equipment.includes('kettlebell'));
  const program = generateProgram(p);
  for (const day of program.days) for (const exercise of day.exercises) assert.ok(isAvailable(EXERCISE_BY_ID.get(exercise.exerciseId)!, p));
});
test('확인 전 기구는 오래된 보유 배열에 남아 있어도 루틴에 쓰지 않는다', () => {
  const p = { ...applyProvidedGym(original), equipment: ['legPress', 'latPulldown'] as Profile['equipment'] };
  assert.equal(isAvailable(EXERCISE_BY_ID.get('leg_press')!, p), false);
  assert.equal(isAvailable(EXERCISE_BY_ID.get('lat_pulldown')!, p), false);
  const verified = setGymEquipmentStatus(p, 'legPress', 'confirmed');
  assert.equal(isAvailable(EXERCISE_BY_ID.get('leg_press')!, verified), true);
  assert.equal(isAvailable(EXERCISE_BY_ID.get('leg_press')!, setGymEquipmentStatus(verified, 'legPress', 'unknown')), false);
});
test('플랫벤치와 벤치프레스 랙은 인클라인 벤치나 스쿼트 랙으로 취급하지 않는다', () => {
  const p = applyProvidedGym(original);
  assert.equal(isAvailable(EXERCISE_BY_ID.get('bb_bench_press')!, p), true);
  assert.equal(isAvailable(EXERCISE_BY_ID.get('db_bench_press')!, p), true);
  assert.equal(isAvailable(EXERCISE_BY_ID.get('incline_db_press')!, p), false);
  assert.equal(isAvailable(EXERCISE_BY_ID.get('bb_squat')!, p), false);
  assert.equal(isAvailable(EXERCISE_BY_ID.get('back_extension')!, p), false);
});
