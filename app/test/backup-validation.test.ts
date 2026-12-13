import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { resolve } from 'node:path';
import { curatedProgram, type Profile } from '../../core/src/index.ts';

const bundle = await build({ entryPoints: [resolve('src/backupValidation.ts')], bundle: true, write: false, platform: 'browser', format: 'esm', alias: { '@core': resolve('../core/src/index.ts') } });
const { validBackup } = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0]!.contents).toString('base64')}`);
const profile: Profile = { goal: 'health', experience: 'beginner', daysPerWeek: 2, minutesPerSession: 30, equipment: [], injuries: [] };
const program = curatedProgram(profile, 'health');
const plan = program.days[0]!.exercises[0]!;
const exercise = { exerciseId: plan.exerciseId, plan, sets: [{ weightKg: 0, reps: 8, done: true }] };
const valid = { version: 1, profile, program, sessions: [{ id: 'synthetic', startedAt: 123, dayName: 'synthetic', dayIndex: 0, exercises: [exercise] }], notes: {}, settings: {} };
test('valid current and empty backups remain compatible', () => {
  assert.equal(validBackup(valid), true);
  assert.equal(validBackup({ version: 1, sessions: [], notes: {}, settings: {} }), true);
});
test('a JSON round trip preserves synthetic workout data and validates for restore', () => {
  const restored: unknown = JSON.parse(JSON.stringify(valid));
  assert.equal(validBackup(restored), true);
  assert.deepEqual(restored, valid);
});
test('malformed sessions, plans and unknown exercise identifiers cannot replace data', () => {
  assert.equal(validBackup({ ...valid, sessions: [{ id: 's', startedAt: 1, exercises: null }] }), false);
  assert.equal(validBackup({ ...valid, sessions: [{ id: 's', startedAt: 1, exercises: [{ ...exercise, exerciseId: 'unknown' }] }] }), false);
  assert.equal(validBackup({ ...valid, program: { ...program, days: [] } }), false);
  assert.equal(validBackup({ ...valid, plans: [{ id: 'x', program: {} }] }), false);
  assert.equal(validBackup({ ...valid, meals: ['invalid'] }), false);
});
