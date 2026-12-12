import { EXERCISE_BY_ID, EXERCISES } from './exercises.ts';
import { alternativesFor, estimateSeconds, generateProgram, isAvailable } from './routineGenerator.ts';
import type { Goal, Muscle, Profile, Program, ProgramDay } from './types.ts';

export type CurationKind = 'health' | 'beginner' | 'strength' | 'hypertrophy' | 'fatLoss' | 'upper' | 'lower' | 'arms' | 'shoulder';
export const CURATIONS: ReadonlyArray<{ id: CurationKind; name: string; description: string; goal: Goal; focus: Muscle[] }> = [
  { id: 'health', name: '전신 건강', description: '전신을 균형 있게 움직이며 기초 체력을 기릅니다.', goal: 'health', focus: [] },
  { id: 'beginner', name: '운동 시작', description: '적은 세트와 여유 있는 강도로 자세를 익힙니다.', goal: 'health', focus: [] },
  { id: 'strength', name: '근력 향상', description: '기본 동작을 꾸준히 연습하며 근력을 기릅니다.', goal: 'strength', focus: [] },
  { id: 'hypertrophy', name: '근육 발달', description: '전신 근육을 균형 있게 단련합니다.', goal: 'hypertrophy', focus: [] },
  { id: 'fatLoss', name: '체지방 관리', description: '전신 근력 운동을 꾸준히 이어가는 플랜입니다.', goal: 'fatLoss', focus: [] },
  { id: 'upper', name: '상체 집중', description: '등과 가슴을 우선하되 전신의 균형도 고려합니다.', goal: 'hypertrophy', focus: ['chest', 'lats'] },
  { id: 'arms', name: '팔 집중', description: '팔 앞뒤 근육을 우선하며 상체를 함께 단련합니다.', goal: 'hypertrophy', focus: ['biceps', 'triceps'] },
  { id: 'shoulder', name: '어깨 균형', description: '어깨 주변 근육을 고르게 단련합니다.', goal: 'hypertrophy', focus: ['sideDelts', 'rearDelts'] },
  { id: 'lower', name: '하체 · 둔근 집중', description: '하체와 둔근을 우선하되 전신의 균형도 고려합니다.', goal: 'hypertrophy', focus: ['glutes', 'quads'] },
];
export function curatedProgram(profile: Profile, kind: CurationKind): Program {
  const definition = CURATIONS.find((item) => item.id === kind)!;
  const adjusted: Profile = { ...profile, goal: definition.goal, experience: kind === 'beginner' ? 'beginner' : profile.experience, focusMuscles: [...new Set([...(profile.focusMuscles ?? []), ...definition.focus])] };
  // Avoid recommending an exercise that stresses a user-reported painful joint.
  const safe = EXERCISES.filter((ex) => !ex.stressedJoints.some((joint) => profile.injuries.includes(joint)));
  const program = generateProgram(adjusted, safe);
  return { ...program, days: program.days.map((day) => {
    const exercises = [...day.exercises];
    // A sparse day is not presented as a complete session when safe choices remain.
    for (const ex of safe.filter((item) => !item.catalogOnly && item.mechanic === 'compound' && isAvailable(item, adjusted))) {
      if (exercises.length >= 2) break;
      if (exercises.some((plan) => plan.exerciseId === ex.id)) continue;
      const plan = { exerciseId: ex.id, sets: 2, repMin: 8, repMax: 12, restSec: 90, targetRpe: 7 };
      if (exercises.reduce((sum, item) => sum + estimateSeconds(item), 0) + estimateSeconds(plan) <= adjusted.minutesPerSession * 60) exercises.push(plan);
    }
    return { ...day, exercises, focus: [...new Set(exercises.flatMap((plan) => EXERCISE_BY_ID.get(plan.exerciseId)?.primary ?? []))] };
  }) };
}
/** The alternative is chosen deterministically and only from eligible isolation movements. */
export function rotatedDay(day: ProgramDay, profile: Profile): { day: ProgramDay; changed: boolean } {
  const used = new Set(day.exercises.map((plan) => plan.exerciseId));
  let changed = false;
  const exercises = day.exercises.map((plan) => {
    const ex = EXERCISE_BY_ID.get(plan.exerciseId);
    if (!ex || ex.mechanic !== 'isolation') return plan;
    const alt = alternativesFor(ex.id, profile).find((candidate) => candidate.mechanic === 'isolation' && !candidate.catalogOnly && !used.has(candidate.id) && isAvailable(candidate, profile) && !candidate.stressedJoints.some((joint) => profile.injuries.includes(joint)) && candidate.primary.some((muscle) => ex.primary.includes(muscle)));
    if (!alt) return plan;
    used.add(alt.id); changed = true;
    return { ...plan, exerciseId: alt.id, caution: undefined };
  });
  return { day: { ...day, exercises }, changed };
}
