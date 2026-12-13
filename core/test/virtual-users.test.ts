import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adjustSession, curatedProgram, estimateSeconds, EXERCISE_BY_ID, isAvailable, type Profile } from '../src/index.ts';

// Fictional cases, chosen to exercise different goals and constraints.
const base: Profile = { goal: 'health', experience: 'beginner', daysPerWeek: 3, minutesPerSession: 45, equipment: [], injuries: [] };
const cases: Array<{ name: string; profile: Profile; kind: Parameters<typeof curatedProgram>[1] }> = [
  { name: 'beginner home', profile: { ...base, daysPerWeek: 2 }, kind: 'beginner' },
  { name: 'returning with dumbbells', profile: { ...base, equipment: ['dumbbell', 'bench'] }, kind: 'health' },
  { name: 'strength gym', profile: { ...base, goal: 'strength', experience: 'intermediate', daysPerWeek: 4, equipment: ['barbell', 'squatRack', 'bench', 'dumbbell'] }, kind: 'strength' },
  { name: 'composition focus', profile: { ...base, goal: 'fatLoss', equipment: ['band', 'dumbbell'] }, kind: 'fatLoss' },
  { name: 'short session', profile: { ...base, daysPerWeek: 2, minutesPerSession: 20, equipment: ['dumbbell'] }, kind: 'health' },
  { name: 'knee discomfort', profile: { ...base, injuries: ['knee'], equipment: ['dumbbell', 'bench'] }, kind: 'upper' },
  { name: 'shoulder discomfort', profile: { ...base, injuries: ['shoulder'], equipment: ['band', 'dumbbell'] }, kind: 'lower' },
  { name: 'different gym', profile: { ...base, experience: 'intermediate', daysPerWeek: 4, equipment: ['cable', 'latPulldown', 'chestPressMachine'] }, kind: 'back' },
  { name: 'manual work and shift', profile: { ...base, workActivity: 'manual', shiftWork: true, equipment: ['dumbbell'] }, kind: 'posterior' },
  { name: 'core and limited equipment', profile: { ...base, focusMuscles: ['core'], equipment: ['band'] }, kind: 'core' },
];

for (const user of cases) test(`synthetic profile: ${user.name}`, () => {
  const program = curatedProgram(user.profile, user.kind);
  assert.equal(program.days.length, user.profile.daysPerWeek);
  for (const day of program.days) {
    assert.ok(day.exercises.reduce((total, item) => total + estimateSeconds(item), 0) <= user.profile.minutesPerSession * 60);
    for (const plan of day.exercises) {
      const exercise = EXERCISE_BY_ID.get(plan.exerciseId)!;
      assert.ok(exercise && isAvailable(exercise, user.profile));
      assert.ok(!exercise.stressedJoints.some(j => user.profile.injuries.includes(j)));
    }
    const recovery = adjustSession(day.exercises, { tired: true, minutes: 20 });
    assert.ok(recovery.plans.every(plan => plan.targetRpe <= 7));
    assert.ok(recovery.plans.reduce((total, item) => total + estimateSeconds(item), 0) <= 1200);
  }
});
