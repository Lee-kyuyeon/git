import type { Exercise, Muscle, Profile } from './types.ts';
import { ALL_MUSCLES } from './types.ts';

/**
 * 부위별 시간 상수는 앱의 임의적 참고값이며 개인별 근기능 회복 시간을 측정하거나 검증한 값이 아닙니다.
 * 근단백질 합성의 시간 경과를 근육의 기능적 회복과 동일시하지 않습니다.
 */
export const RECOVERY_TAU_H: Record<Muscle, number> = {
  chest: 30, lats: 30, upperBack: 28, traps: 22,
  frontDelts: 24, sideDelts: 22, rearDelts: 22,
  biceps: 20, triceps: 20, forearms: 16,
  quads: 36, hamstrings: 36, glutes: 32, adductors: 30, calves: 18, core: 16,
};

/** 한 세션에서 부위가 "완전히 피로"하다고 보는 유효 세트 수 (세션당 볼륨 상한 ~10과 맞춤) */
const FULL_FATIGUE_SETS = 10;

export interface PerformedSet {
  exercise: Exercise;
  completedAt: Date;
  rpe?: number;
}

export type RecoveryContext = Pick<Profile, 'experience' | 'workActivity' | 'shiftWork'>;

/** 회복 속도 보정: 초보자, 육체노동, 교대근무는 느리게 (보수적 휴리스틱) */
export function tauFactor(ctx: Partial<RecoveryContext> = {}): number {
  let f = 1;
  if (ctx.experience === 'beginner') f *= 1.3;
  if (ctx.workActivity === 'manual') f *= 1.15;
  if (ctx.shiftWork) f *= 1.15;
  return f;
}

/**
 * 부위별 추정 회복도(0~100%)를 계산합니다.
 * 피로 = Σ 기여도 × exp(−경과시간 / τ). 주동근은 세트당 1, 보조근은 0.5.
 * 실패 세트(RPE 10)와 늘어난 위치 종목의 1.2배는 검증되지 않은 앱 편의 규칙입니다.
 */
export function recoveryByMuscle(sets: PerformedSet[], now: Date, ctx: Partial<RecoveryContext> = {}): Record<Muscle, number> {
  const fatigue = Object.fromEntries(ALL_MUSCLES.map((m) => [m, 0])) as Record<Muscle, number>;
  const tf = tauFactor(ctx);

  for (const s of sets) {
    const hours = (now.getTime() - s.completedAt.getTime()) / 3_600_000;
    if (hours < 0) continue;
    let w = 1;
    if ((s.rpe ?? 0) >= 10) w *= 1.2;
    if (s.exercise.lengthBias === 'lengthened') w *= 1.2;
    for (const m of s.exercise.primary) fatigue[m] += w * Math.exp(-hours / (RECOVERY_TAU_H[m] * tf));
    for (const m of s.exercise.secondary) fatigue[m] += 0.5 * w * Math.exp(-hours / (RECOVERY_TAU_H[m] * tf));
  }

  const result = {} as Record<Muscle, number>;
  for (const m of ALL_MUSCLES) {
    const f = Math.min(1, fatigue[m] / FULL_FATIGUE_SETS);
    result[m] = Math.round((1 - f) * 100);
  }
  return result;
}
