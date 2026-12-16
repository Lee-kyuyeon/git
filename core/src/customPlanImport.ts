import { EXERCISE_BY_ID, NON_REP_EXERCISES } from './exercises.ts';
import { weeklyTargets } from './routineGenerator.ts';
import type { Goal, Muscle, PlannedExercise, Profile, Program, ProgramDay } from './types.ts';

const GOALS: Goal[] = ['hypertrophy', 'strength', 'fatLoss', 'health'];
const TIMES = [20, 30, 45, 60, 75, 90];
const SPLITS: Program['split'][] = ['fullBody', 'upperLower', 'upperLowerPpl', 'pushPullLegs'];
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const isInt = (value: unknown, min: number, max: number): value is number => typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max;
const named = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0 && value.trim().length <= 40;

export interface ImportedCustomPlan {
  name: string;
  goal: Goal;
  minutesPerSession: number;
  program: Program;
}

/** Import only the exercise plan. Never accept profile, ID, history or settings from the input. */
export function parseCustomPlanImport(text: string, profile: Profile): ImportedCustomPlan {
  if (text.length > 32000) throw new Error('가져올 내용이 너무 길어요.');
  let value: unknown;
  try { value = JSON.parse(text); } catch { throw new Error('JSON 형식을 확인해 주세요.'); }
  if (!isRecord(value) || value.version !== 1 || !named(value.name)) throw new Error('버전과 플랜 이름을 확인해 주세요.');
  const { name, goal, minutesPerSession, days, split = 'fullBody' } = value;
  if (!GOALS.includes(goal as Goal) || !TIMES.includes(minutesPerSession as number) || !SPLITS.includes(split as Program['split'])) throw new Error('운동 목적, 시간 또는 분할을 확인해 주세요.');
  if (!Array.isArray(days) || days.length < 1 || days.length > 6) throw new Error('운동일은 1~6개로 구성해 주세요.');
  const programDays: ProgramDay[] = days.map((day: unknown, index: number) => {
    if (!isRecord(day) || !named(day.name) || !Array.isArray(day.exercises) || !day.exercises.length || day.exercises.length > 30) throw new Error(`Day ${index + 1}의 이름과 운동을 확인해 주세요.`);
    const seen = new Set<string>();
    const focus = new Set<Muscle>();
    const exercises: PlannedExercise[] = day.exercises.map((row: unknown, rowIndex: number) => {
      const fail = () => new Error(`Day ${index + 1}의 ${rowIndex + 1}번째 운동 ID, 세트, 반복, 휴식, 강도를 확인해 주세요.`);
      if (!Array.isArray(row) || row.length !== 6) throw fail();
      const [exerciseId, sets, repMin, repMax, restSec, targetRpe] = row as unknown[];
      if (typeof exerciseId !== 'string' || !isInt(sets, 1, 10) || !isInt(repMin, 1, 100) || !isInt(repMax, repMin, 100) || !isInt(restSec, 0, 600) || !isInt(targetRpe, 1, 10)) throw fail();
      const exercise = EXERCISE_BY_ID.get(exerciseId);
      if (!exercise || NON_REP_EXERCISES.has(exerciseId) || seen.has(exerciseId)) throw fail();
      seen.add(exerciseId);
      exercise.primary.forEach((muscle) => focus.add(muscle));
      const caution = exercise.stressedJoints.filter((joint) => profile.injuries.includes(joint));
      return { exerciseId, sets, repMin, repMax, restSec, targetRpe: caution.length ? Math.min(targetRpe, 7) : targetRpe, ...(caution.length ? { caution } : {}) };
    });
    return { name: day.name.trim(), focus: [...focus], exercises };
  });
  return { name: name.trim(), goal: goal as Goal, minutesPerSession: minutesPerSession as number, program: { split: split as Program['split'], days: programDays, weeklyTargets: weeklyTargets({ ...profile, goal: goal as Goal }) } };
}
