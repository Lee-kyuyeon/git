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
