import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { adjustSession, compositionTrend, EXERCISES, generateProgram, estimateSeconds, type Profile } from '../src/index.ts';
const profile: Profile = { goal: 'health', experience: 'beginner', daysPerWeek: 3, minutesPerSession: 45, equipment: ['dumbbell', 'bench'], injuries: [] };
test('profiles and frequencies affect available plans', () => {
  for (const days of [2, 3, 4]) {
    const program = generateProgram({ ...profile, daysPerWeek: days });
    assert.equal(program.days.length, days);
    assert.equal(program.split, days === 4 ? 'upperLower' : 'fullBody');
    for (const p of program.days.flatMap((d) => d.exercises)) assert.ok(EXERCISES.find((e) => e.id === p.exerciseId)!.equipment.every((q) => q === 'bodyweight' || profile.equipment.includes(q)));
  }
  assert.notDeepEqual(generateProgram(profile), generateProgram({ ...profile, goal: 'strength', experience: 'advanced' }));
});
test('time, fatigue, pain and return adjust plans conservatively', () => {
  const plans = generateProgram(profile).days[0]!.exercises;
  assert.ok(plans.length);
  assert.ok(adjustSession(plans, { minutes: 20 }).plans.reduce((a, p) => a + estimateSeconds(p), 0) <= 1200);
  assert.ok(adjustSession(plans, { tired: true, returnAfterBreak: true }).plans.every((p, i) => p.sets <= plans[i]!.sets && p.targetRpe <= 7));
  assert.ok(adjustSession(plans, { painfulJoints: ['knee'] }).plans.every((p) => !EXERCISES.find((e) => e.id === p.exerciseId)!.stressedJoints.includes('knee')));
});
test('composition requires a multiweek history', () => {
  assert.equal(compositionTrend([]).status, 'insufficient');
  const rows = [{ date: '2026-01-01', fatKg: 18, muscleKg: 25 }, { date: '2026-01-15', fatKg: 18, muscleKg: 25 }, { date: '2026-02-05', fatKg: 17, muscleKg: 24 }];
  assert.equal(compositionTrend(rows).status, 'review');
  assert.equal(compositionTrend([...rows.slice(0, 2), { ...rows[2]!, muscleKg: 26, weightKg: 70 }]).status, 'positive');
  assert.equal(compositionTrend([{ date: '2024-01-01', fatKg: 20, muscleKg: 22 }, { date: '2025-01-01', fatKg: 19, muscleKg: 23 }, { date: '2025-02-01', fatKg: 18, muscleKg: 23 }]).status, 'insufficient');
});
test('duplicate dates do not substitute for independent measurements and mixed changes remain uncertain', () => {
  const rows = [{ date: '2025-01-01', fatKg: 15, muscleKg: 25 }, { date: '2025-02-01', fatKg: 14, muscleKg: 26 }, { date: '2025-02-01', fatKg: 14, muscleKg: 26 }];
  assert.equal(compositionTrend(rows).status, 'insufficient');
  assert.equal(compositionTrend([rows[0]!, { date: '2025-01-15', fatKg: 15, muscleKg: 25 }, { date: '2025-02-01', fatKg: 16, muscleKg: 26 }]).status, 'uncertain');
});
