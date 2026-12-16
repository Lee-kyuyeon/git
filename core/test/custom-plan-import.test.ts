import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { parseCustomPlanImport } from '../src/index.ts';
import type { Profile } from '../src/types.ts';

const profile: Profile = { goal: 'health', experience: 'beginner', daysPerWeek: 3, minutesPerSession: 30, equipment: [], injuries: ['knee'] };
const input = { version: 1, name: '테스트 플랜', goal: 'strength', minutesPerSession: 30, days: [{ name: 'Day A', exercises: [['leg_extension', 2, 8, 10, 90, 8]] }] };

test('custom routine import derives caution and focus and does not mutate the profile', () => {
  const before = structuredClone(profile);
  const result = parseCustomPlanImport(JSON.stringify({ ...input, profile: { injuries: [] }, id: 'existing', history: ['unexpected'] }), profile);
  assert.equal(result.name, '테스트 플랜');
  assert.equal(result.program.days.length, 1);
  assert.deepEqual(result.program.days[0]!.focus, ['quads']);
  assert.deepEqual(result.program.days[0]!.exercises[0], { exerciseId: 'leg_extension', sets: 2, repMin: 8, repMax: 10, restSec: 90, targetRpe: 7, caution: ['knee'] });
  assert.equal(Object.hasOwn(result, 'profile'), false);
  assert.equal(Object.hasOwn(result, 'id'), false);
  assert.deepEqual(profile, before);
});
test('rejects invalid, duplicate, unsupported or unknown exercises without partial import', () => {
  const row = input.days[0]!.exercises[0]!;
  for (const exercises of [[row, row], [['plank', 1, 8, 10, 20, 7]], [['missing', 1, 8, 10, 20, 7]], [['leg_extension', 0, 8, 10, 20, 7]], [['leg_extension', 2, 12, 10, 20, 7]], [['leg_extension', 2, 8, 10, 20, 11]]]) {
    assert.throws(() => parseCustomPlanImport(JSON.stringify({ ...input, days: [{ name: 'Day A', exercises }] }), profile));
  }
  assert.throws(() => parseCustomPlanImport('{', profile));
  assert.throws(() => parseCustomPlanImport(JSON.stringify({ ...input, version: 2 }), profile));
});
