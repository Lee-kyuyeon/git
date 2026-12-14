import type { Exercise, PlannedExercise, SetLog } from './types.ts';
import { weightForReps } from './oneRepMax.ts';

export interface Recommendation {
  weightKg: number;
  targetReps: number;
  action: 'increase' | 'repeat' | 'addReps' | 'deload' | 'coldStart';
  reason: string;
}

/** 증량 단위: 덤벨은 한 쪽 기준 2kg, 하체 컴파운드는 5kg, 나머지는 2.5kg */
export function incrementFor(ex: Exercise): number {
  if (ex.equipment.includes('dumbbell') || ex.equipment.includes('kettlebell')) return 2;
  if (ex.lowerBody && ex.mechanic === 'compound') return 5;
  return 2.5;
}

export function roundToPlate(weightKg: number, step: number): number {
  return Math.max(0, Math.round(weightKg / step) * step);
}

/**
 * 더블 프로그레션 + RPE 보정으로 다음 세션의 무게와 목표 반복 수를 추천합니다.
 *
 * - 계획한 세트를 모두 하고, 모두 repMax에 도달하고, 평균 RPE ≤ 8.5이면 → 증량, 목표 반복은 repMin으로 리셋
 * - repMax에 도달했지만 힘들었으면(RPE > 8.5) → 같은 무게로 한 번 더
 * - repMin 미달: 무게를 유지하고 반복 미달이 지속되면 실제 기구 단위를 확인해 조정하도록 안내
 *   (실패 자체는 디로드 사유가 아님. 근비대는 실패에 가까울수록 오히려 유리: Robinson 외 2024)
 * - 그 외 → 같은 무게로 반복 +1
 *
 * RPE 자가 보고는 실제보다 약 1회 여유를 적게 말하는 경향이 있어(Halperin 외), 증량 기준은 8.5로 둡니다.
 */
export function recommendNext(
  ex: Exercise, plan: PlannedExercise, lastSets: SetLog[], previousSessionSets: SetLog[] = [],
): Recommendation {
  const work = workSets(lastSets);
  const step = incrementFor(ex);

  if (work.length === 0) {
    return { weightKg: 0, targetReps: plan.repMin, action: 'coldStart', reason: '이전 기록이 없습니다' };
  }

  const { weight, minReps, avgRpe, count } = summarize(work);

  if (new Set(work.map((set) => set.weightKg)).size > 1) {
    return { weightKg: weight, targetReps: Math.min(plan.repMax, minReps), action: 'repeat', reason: '지난 세트의 무게가 달라 증량을 보류했어요. 기준 무게와 자세를 확인하세요.' };
  }

  if (minReps < plan.repMin) {
    const prev = workSets(previousSessionSets);
    const prevMissed = prev.length > 0 && summarize(prev).weight >= weight && summarize(prev).minReps < plan.repMin;
    if (prevMissed) {
      return { weightKg: weight, targetReps: plan.repMin, action: 'repeat', reason: '2회 연속 목표 반복에 미달했어요. 회복을 살피고 실제 기구 단위에 맞춰 무게를 직접 낮추는 것을 고려하세요.' };
    }
    return { weightKg: weight, targetReps: plan.repMin, action: 'repeat', reason: '한 번 미달은 컨디션 영향일 수 있어 같은 무게로 다시' };
  }
  if (work.some((set) => set.rpe === undefined)) {
    return { weightKg: weight, targetReps: Math.min(plan.repMax, minReps), action: 'repeat', reason: '난이도를 기록하지 않아 무게와 횟수를 유지해요' };
  }
  if (minReps >= plan.repMax && avgRpe <= 8.5 && count < plan.sets) {
    return { weightKg: weight, targetReps: plan.repMax, action: 'repeat', reason: `지난번 ${count}/${plan.sets}세트만 해서 같은 무게로 다 채워 봐요` };
  }
  if (minReps >= plan.repMax && avgRpe <= 8.5 && weight === 0) {
    // 맨몸(무게 0) 종목은 원판 단위로 올릴 수 없으니 무게를 추천하지 않음
    return { weightKg: 0, targetReps: plan.repMax, action: 'repeat', reason: `모든 세트 ${plan.repMax}회 달성. 더 어려운 변형이나 중량을 더해 보세요` };
  }
  if (minReps >= plan.repMax && avgRpe <= 8.5) {
    return { weightKg: weight + step, targetReps: plan.repMin, action: 'increase', reason: `모든 세트 ${plan.repMax}회 달성, +${step}kg` };
  }
  if (minReps >= plan.repMax) {
    return { weightKg: weight, targetReps: plan.repMax, action: 'repeat', reason: '반복은 달성했지만 힘들었습니다. 같은 무게로 한 번 더' };
  }
  if (avgRpe > 8.5) {
    return { weightKg: weight, targetReps: minReps, action: 'repeat', reason: '많이 힘들었다면 무게와 횟수를 유지하고 자세에 집중해요' };
  }
  const target = Math.min(plan.repMax, minReps + 1);
  return { weightKg: weight, targetReps: target, action: 'addReps', reason: `같은 무게로 ${target}회를 목표로` };
}

/**
 * 기록이 없을 때 첫 추천 무게. 온보딩에서 입력한 추정 1RM이 있으면 RIR 2 정도로,
 * 없으면 0(사용자가 입력)을 반환합니다. 플랜핏 리뷰의 "첫 추천이 너무 낮다"는 문제를 피하기 위함입니다.
 */
export function coldStartWeight(ex: Exercise, plan: PlannedExercise, known1RM?: number): number {
  if (!known1RM) return 0;
  return roundToPlate(weightForReps(known1RM, plan.repMax + 2), incrementFor(ex));
}

function workSets(sets: SetLog[]): SetLog[] {
  return sets.filter((s) => !s.isWarmup && s.reps > 0);
}

function summarize(work: SetLog[]): { weight: number; minReps: number; avgRpe: number; count: number } {
  // 가장 많이 사용한 무게를 기준 무게로 사용
  const weight = mode(work.map((s) => s.weightKg));
  const atWeight = work.filter((s) => s.weightKg === weight);
  const minReps = Math.min(...atWeight.map((s) => s.reps));
  const rpes = atWeight.map((s) => s.rpe).filter((r): r is number => r !== undefined);
  const avgRpe = rpes.length ? rpes.reduce((a, b) => a + b, 0) / rpes.length : Number.POSITIVE_INFINITY;
  return { weight, minReps, avgRpe, count: atWeight.length };
}

function mode(nums: number[]): number {
  const counts = new Map<number, number>();
  for (const n of nums) counts.set(n, (counts.get(n) ?? 0) + 1);
  let best = nums[0]!;
  let bestCount = 0;
  for (const [n, c] of counts) {
    if (c > bestCount || (c === bestCount && n < best)) {
      best = n;
      bestCount = c;
    }
  }
  return best;
}
