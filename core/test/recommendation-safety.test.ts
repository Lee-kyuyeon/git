import test from 'node:test';
import assert from 'node:assert/strict';
import { ALL_EQUIPMENT, CURATIONS, EXERCISE_BY_ID, GUIDES, NON_REP_EXERCISES, alternativesFor, curatedProgram, generateProgram, isAvailable, rotatedDay, sameMovementPattern, validateCoachChange, type Profile } from '../src/index.ts';

const base: Profile = { goal: 'health', experience: 'beginner', daysPerWeek: 3, minutesPerSession: 45, equipment: [], injuries: [] };

test('equipment-dependent movements are not treated as bodyweight or generic benches', () => {
  const available = (id: string, equipment: Profile['equipment']) => isAvailable(EXERCISE_BY_ID.get(id)!, { ...base, equipment });
  assert.equal(available('inverted_row', []), false);
  assert.equal(available('inverted_row', ['smithMachine']), true);
  assert.equal(available('inverted_row', ['barbell', 'squatRack']), true);
  assert.equal(available('preacher_curl', ['barbell', 'bench']), false);
  assert.equal(available('preacher_curl', ['barbell', 'preacherBench']), true);
  assert.equal(available('back_extension', ['bench']), false);
  assert.equal(available('back_extension', ['backExtensionBench']), true);
  assert.equal(available('bench_dip', []), false);
});

test('known row and vertical pull patterns are not presented as interchangeable', () => {
  const p = { ...base, experience: 'intermediate' as const, equipment: ALL_EQUIPMENT };
  assert.ok(!alternativesFor('db_row', p).some(ex => ex.id === 'lat_pulldown'));
});

test('unclassified patterns cannot become automatic coach substitutions', () => {
  const p = { ...base, equipment: ALL_EQUIPMENT, minutesPerSession: 90 };
  assert.equal(sameMovementPattern('cable_crunch', 'pallof_press'), false);
  const day = { name: 'synthetic', focus: [], exercises: [{ exerciseId: 'cable_crunch', sets: 2, repMin: 8, repMax: 12, restSec: 60, targetRpe: 7 }] };
  assert.equal(validateCoachChange({ action: 'swap', exerciseId: 'cable_crunch', replacementId: 'pallof_press' }, day, p).ok, false);
});

test('all generated and rotated routines exclude flagged joints and non-repetition exercises', () => {
  for (const injuries of [[], ['shoulder'], ['knee'], ['lowerBack']] as Profile['injuries'][]) {
    const profile = { ...base, equipment: ALL_EQUIPMENT, injuries };
    const programs = [generateProgram(profile), ...CURATIONS.map((c) => curatedProgram(profile, c.id))];
    for (const program of programs) for (const day of program.days) {
      for (const candidate of [day, rotatedDay(day, profile).day]) for (const p of candidate.exercises) {
        assert.equal(NON_REP_EXERCISES.has(p.exerciseId), false, p.exerciseId);
        assert.ok(!EXERCISE_BY_ID.get(p.exerciseId)!.stressedJoints.some((joint) => injuries.includes(joint)), p.exerciseId);
      }
    }
  }
});

test('the prior unsafe pain advice no longer encourages adjusting through pain', () => {
  for (const id of ['bb_bench_press','db_fly','db_overhead_ext','bench_dip','bb_squat','plank','deadlift','upright_row','parallel_dip','pallof_press']) {
    assert.match(GUIDES[id]!.feel, /통증.*멈춘다/, id);
  }
});
