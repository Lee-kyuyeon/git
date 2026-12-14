import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { resolve } from 'node:path';
import { curatedProgram, rotatedDay, type Profile } from '../../core/src/index.ts';
const bundle = await build({ entryPoints: [resolve('src/logic.ts')], bundle: true, write: false, platform: 'browser', format: 'esm', alias: { '@core': resolve('../core/src/index.ts') } });
const logic = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0]!.contents).toString('base64')}`);
const profile: Profile = { goal: 'health', experience: 'beginner', daysPerWeek: 3, minutesPerSession: 45, equipment: ['dumbbell', 'bench', 'band', 'cable'], injuries: [] };
const program = curatedProgram(profile, 'health');
const plan = { id: 'p1', name: 'test', kind: 'recommended', goal: 'health', daysPerWeek: 3, minutesPerSession: 45, program, rotate: true, warmup: true, cooldown: true };
const session = (planId: string, dayIndex: number) => ({ id: `${planId}-${dayIndex}`, planId, dayIndex, startedAt: 1, endedAt: 2, exercises: [] });
test('displayed muscles are derived from actual exercises rather than a broad template', () => {
  const day = { ...program.days[0]!, focus: ['quads'], exercises: [{ ...program.days[0]!.exercises[0]!, exerciseId: 'push_up' }] };
  assert.deepEqual(logic.dayPrimaryMuscles(day), ['chest']);
});
test('session-specific pain is merged without mutating saved settings', () => {
  const p = { ...profile, injuries: ['knee'] };
  const result = logic.profileForSession(p, { readiness: 'uncomfortable', readinessJoints: ['shoulder'] });
  assert.deepEqual(result.injuries, ['knee', 'shoulder']);
  assert.deepEqual(p.injuries, ['knee']);
  assert.deepEqual(logic.profileForSession(p, { readiness: 'good', readinessJoints: ['shoulder'] }).injuries, ['knee']);
  assert.deepEqual(logic.profileForSession(p, { readiness: 'good', discomfortEvents: [{ exerciseId: 'push_up', at: 1, joints: ['wrist'] }] }).injuries, ['knee', 'wrist']);
  const today = logic.profileForSession({ ...profile, injuries: [] }, { readiness: 'uncomfortable', readinessJoints: ['shoulder'] });
  assert.equal(logic.sessionHasJointConflict({ exercises: [{ exerciseId: 'db_bench_press' }] }, today), true);
  assert.equal(logic.sessionHasJointConflict({ exercises: [{ exerciseId: 'db_bench_press' }] }, { ...profile, injuries: [] }), false);
});
test('mixed weights keep a consistent baseline and do not suggest a rise', () => {
  const bench = { exerciseId: 'db_bench_press', sets: 2, repMin: 8, repMax: 12, restSec: 90, targetRpe: 8 };
  const history = [{ id: 's', startedAt: 1, endedAt: 2, dayIndex: 0, dayName: 'day', exercises: [{ exerciseId: bench.exerciseId, plan: bench, sets: [{ weightKg: 4, reps: 12, rpe: 7, done: true }, { weightKg: 8, reps: 12, rpe: 7, done: true }, { weightKg: 8, reps: 12, rpe: 7, done: true }] }] }];
  const next = logic.buildExercise(bench, history, profile);
  assert.equal(next.suggestion, undefined);
  assert.ok(next.sets.filter((s: {isWarmup?: boolean}) => !s.isWarmup).every((s: {weightKg: number}) => s.weightKg === 8));
});
test('eligible progression keeps previous load until explicit confirmation', () => {
  const bench = { exerciseId: 'db_bench_press', sets: 2, repMin: 8, repMax: 12, restSec: 90, targetRpe: 8 };
  const history = [{ id: 's', startedAt: 1, endedAt: 2, dayIndex: 0, dayName: 'day', exercises: [{ exerciseId: bench.exerciseId, plan: bench, sets: [{ weightKg: 8, reps: 12, rpe: 7, done: true }, { weightKg: 8, reps: 12, rpe: 7, done: true }] }] }];
  const next = logic.buildExercise(bench, history, profile);
  assert.ok(next.suggestion);
  assert.ok(next.sets.filter((s: {isWarmup?: boolean}) => !s.isWarmup).every((s: {weightKg: number}) => s.weightKg === 8));
});
test('next day belongs to selected plan, not a different plan', () => {
  const data = { profile, program, plans: [plan], selectedPlanId: 'p1', sessions: [session('p1', 0), session('other', 1)] };
  assert.equal(logic.nextDayIndex(data), 1);
});
test('A/B rotation is based on completed sessions for the same plan and day', () => {
  const dayIndex = program.days.findIndex((day) => rotatedDay(day, profile).changed);
  assert.notEqual(dayIndex, -1);
  const data = { profile, program, plans: [plan], selectedPlanId: 'p1', sessions: [session('p1', dayIndex), session('other', dayIndex)] };
  const workout = logic.startSession(data, dayIndex);
  assert.equal(workout.planId, 'p1'); assert.equal(workout.variant, 'B');
  assert.deepEqual(workout.exercises.map((entry: { exerciseId: string }) => entry.exerciseId), rotatedDay(program.days[dayIndex]!, profile).day.exercises.map((entry) => entry.exerciseId));
  assert.equal(logic.startSession({ ...data, sessions: [session('other', dayIndex)] }, dayIndex).variant, 'A');
});
