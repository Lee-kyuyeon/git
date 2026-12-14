import test from 'node:test';
import assert from 'node:assert/strict';
import { CURATIONS, curatedProgram, rotatedDay, EXERCISE_BY_ID, isAvailable, type Profile } from '../src/index.ts';
const profile: Profile = { goal: 'health', experience: 'beginner', daysPerWeek: 3, minutesPerSession: 45, equipment: ['dumbbell', 'bench', 'band'], injuries: ['shoulder'] };
test('curated plans respect days, availability and painful joints', () => {
  for (const days of [2, 3, 4, 5, 6]) for (const card of CURATIONS) {
    const program = curatedProgram({ ...profile, daysPerWeek: days }, card.id);
    assert.equal(program.days.length, days);
    for (const p of program.days.flatMap((day) => day.exercises)) { const ex = EXERCISE_BY_ID.get(p.exerciseId)!; assert.ok(isAvailable(ex, profile)); assert.ok(!ex.stressedJoints.includes('shoulder')); }
  }
});
test('rotation preserves core movements and never duplicates or selects unavailable equipment', () => {
  const day = curatedProgram({ ...profile, injuries: [] }, 'health').days[0]!;
  const rotated = rotatedDay(day, profile).day;
  assert.equal(new Set(rotated.exercises.map((p) => p.exerciseId)).size, rotated.exercises.length);
  day.exercises.forEach((p, i) => { if (EXERCISE_BY_ID.get(p.exerciseId)!.mechanic === 'compound') assert.equal(rotated.exercises[i]!.exerciseId, p.exerciseId); });
  for (const p of rotated.exercises) assert.ok(isAvailable(EXERCISE_BY_ID.get(p.exerciseId)!, profile));
});
test('three training days vary when the available pool supports it', () => {
  const p = { ...profile, injuries: [] as Profile['injuries'] };
  const days = curatedProgram(p, 'health').days;
  assert.equal(new Set(days.map((day) => day.exercises.map((item) => item.exerciseId).join(','))).size, days.length);
  assert.ok(days.every((day) => day.exercises.length >= 2));
});

test('three-day split is selectable and the generated exercises fit each day and available equipment', () => {
  const p = { ...profile, injuries: [] as Profile['injuries'], equipment: ['dumbbell', 'bench', 'band'] as Profile['equipment'] };
  const upper = curatedProgram(p, 'health', { split: 'upperFirst' });
  const lower = curatedProgram(p, 'health', { split: 'lowerFirst' });
  assert.deepEqual(upper.days.map(d => d.name), ['상체 근력 1', '하체 근력 1', '상체 근력 2']);
  assert.deepEqual(lower.days.map(d => d.name), ['하체 근력 1', '상체 근력 1', '하체 근력 2']);
  for (const program of [upper, lower]) for (const day of program.days) {
    assert.ok(day.exercises.length > 0);
    for (const plan of day.exercises) {
      const ex = EXERCISE_BY_ID.get(plan.exerciseId)!;
      assert.ok(isAvailable(ex, p));
      const lowerMuscles = ['quads', 'hamstrings', 'glutes', 'adductors', 'calves', 'core'];
      assert.equal(ex.primary.some(m => lowerMuscles.includes(m)), day.name.startsWith('하체'), ex.id);
    }
  }
});

test('recovery proposal never adds exercises or increases sets or target intensity', () => {
  const p = { ...profile, injuries: [] as Profile['injuries'] };
  const normal = curatedProgram(p, 'hypertrophy');
  const recovery = curatedProgram(p, 'hypertrophy', { recovery: true });
  for (let i = 0; i < normal.days.length; i++) {
    const before = normal.days[i]!.exercises;
    const after = recovery.days[i]!.exercises;
    assert.deepEqual(after.map(item => item.exerciseId), before.map(item => item.exerciseId));
    after.forEach((item, index) => {
      assert.ok(item.sets <= before[index]!.sets);
      assert.ok(item.targetRpe <= 7 && item.targetRpe <= before[index]!.targetRpe);
    });
  }
});

test('different goals and profiles lead to different targets without inventing equipment', () => {
  const p = { ...profile, injuries: [] as Profile['injuries'], experience: 'intermediate' as const };
  const arms = curatedProgram(p, 'arms');
  const lower = curatedProgram(p, 'lower');
  assert.ok(arms.weeklyTargets.biceps > lower.weeklyTargets.biceps);
  assert.ok(lower.weeklyTargets.glutes > arms.weeklyTargets.glutes);
  for (const days of [2, 3, 4]) {
    const limited = { ...p, daysPerWeek: days, minutesPerSession: 20, equipment: [] as Profile['equipment'] };
    const plan = curatedProgram(limited, 'back');
    assert.equal(plan.days.length, days);
    for (const item of plan.days.flatMap(day => day.exercises)) assert.ok(isAvailable(EXERCISE_BY_ID.get(item.exerciseId)!, limited));
  }
});
