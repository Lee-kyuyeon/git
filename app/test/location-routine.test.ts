import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { resolve } from 'node:path';

const bundle = await build({ entryPoints: [resolve('src/logic.ts')], bundle: true, write: false, platform: 'browser', format: 'esm', alias: { '@core': resolve('../core/src/index.ts') } });
const { locationDay, startSession } = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0]!.contents).toString('base64')}`);
const plan = (exerciseId: string) => ({ exerciseId, sets: 3, repMin: 8, repMax: 12, restSec: 90, targetRpe: 7 });
const day = { name: '전신', focus: [], exercises: [plan('seated_cable_row'), plan('wood_chop'), plan('push_up')] };
const gym = { id: 'gym', name: '헬스장', equipment: ['cable', 'dumbbell'] };
const home = { id: 'home', name: '집', equipment: ['dumbbell'] };
const base = { version: 1, profile: { goal: 'health', experience: 'beginner', daysPerWeek: 2, minutesPerSession: 45, equipment: gym.equipment, injuries: [] }, program: { split: 'fullBody', days: [day], weeklyTargets: {} }, locations: [gym, home], activeLocationId: 'gym', sessions: [], notes: {}, settings: {} };

test('location changes the preview and session while preserving the saved plan', () => {
  const homeData = { ...base, activeLocationId: 'home', profile: { ...base.profile, equipment: home.equipment } };
  const result = locationDay(homeData, 0);
  assert.equal(result.replaced, 1);
  assert.equal(result.omitted, 1);
  assert.equal(result.day.exercises[0].exerciseId, 'db_bent_row');
  assert.deepEqual(result.day.exercises.map((e: { exerciseId: string }) => e.exerciseId), startSession(homeData, 0).exercises.map((e: { exerciseId: string }) => e.exerciseId));
  assert.deepEqual(day.exercises.map(e => e.exerciseId), ['seated_cable_row', 'wood_chop', 'push_up']);
  assert.deepEqual(locationDay(base, 0).day.exercises.map((e: { exerciseId: string }) => e.exerciseId), ['seated_cable_row', 'wood_chop', 'push_up']);
});

test('unconfirmed equipment and conflicting alternatives are excluded, and alternatives are not duplicated', () => {
  const profile = { ...base.profile, equipment: ['cable', 'dumbbell'], equipmentStatus: { cable: 'estimated' }, injuries: ['lowerBack'] };
  const d = { ...base, profile, program: { ...base.program, days: [{ ...day, exercises: [plan('seated_cable_row'), plan('db_row')] }] } };
  const result = locationDay(d, 0);
  assert(!result.day.exercises.some((e: { exerciseId: string }) => e.exerciseId === 'seated_cable_row'));
  assert.equal(new Set(result.day.exercises.map((e: { exerciseId: string }) => e.exerciseId)).size, result.day.exercises.length);
});

test('a home with no equipment never receives unavailable cable exercises', () => {
  const d = { ...base, activeLocationId: 'home', profile: { ...base.profile, equipment: [] } };
  const result = locationDay(d, 0);
  assert.deepEqual(result.day.exercises.map((e: { exerciseId: string }) => e.exerciseId), ['push_up']);
  assert.equal(result.omitted, 2);
  assert.deepEqual(startSession(d, 0).exercises.map((e: { exerciseId: string }) => e.exerciseId), ['push_up']);
});
