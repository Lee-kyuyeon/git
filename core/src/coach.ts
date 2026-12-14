import { EXERCISES } from './exercises.ts';
import { alternativesFor, estimateSeconds, isAvailable, sameMovementPattern } from './routineGenerator.ts';
import type { Joint, PlannedExercise, Profile, ProgramDay } from './types.ts';

export type CoachChange = { action: 'remove' | 'reduce' | 'swap'; exerciseId: string; replacementId?: string; sets?: number };
export type CoachResult = { ok: true; day: ProgramDay; description: string } | { ok: false; reason: string };

/** Treat every model response as untrusted. Only a single conservative edit is supported. */
export function validateCoachChange(input: unknown, day: ProgramDay, profile: Profile, context: { painfulJoints?: Joint[]; minutes?: number } = {}): CoachResult {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return { ok: false, reason: '변경 형식을 확인할 수 없습니다.' };
  const c = input as Record<string, unknown>;
  if (!['remove', 'reduce', 'swap'].includes(String(c.action)) || typeof c.exerciseId !== 'string') return { ok: false, reason: '지원하지 않는 변경입니다.' };
  const index = day.exercises.findIndex((p) => p.exerciseId === c.exerciseId);
  if (index < 0) return { ok: false, reason: '현재 루틴에 없는 운동입니다.' };
  const old = day.exercises[index]!;
  const original = EXERCISES.find((e) => e.id === old.exerciseId);
  if (!original) return { ok: false, reason: '운동 정보를 찾을 수 없습니다.' };
  const plans: PlannedExercise[] = day.exercises.map((p) => ({ ...p }));
  let description = '';
  if (c.action === 'remove') {
    if (plans.length <= 1) return { ok: false, reason: '마지막 운동은 제거할 수 없습니다.' };
    plans.splice(index, 1);
    description = `${original.nameKo} 제외`;
  } else if (c.action === 'reduce') {
    if (!Number.isInteger(c.sets) || (c.sets as number) < 1 || (c.sets as number) >= old.sets) return { ok: false, reason: '세트 수는 기존보다 적은 양의 정수여야 합니다.' };
    plans[index] = { ...old, sets: c.sets as number };
    description = `${original.nameKo}: ${old.sets}세트 → ${c.sets}세트`;
  } else {
    if (typeof c.replacementId !== 'string') return { ok: false, reason: '대체 운동이 없습니다.' };
    const replacement = EXERCISES.find((e) => e.id === c.replacementId);
    const pain = [...profile.injuries, ...(context.painfulJoints ?? [])];
    if (!replacement || replacement.catalogOnly || !isAvailable(replacement, profile) || !sameMovementPattern(old.exerciseId, replacement.id) || !alternativesFor(old.exerciseId, profile).some((e) => e.id === replacement.id) || replacement.stressedJoints.some((j) => pain.includes(j)) || plans.some((p) => p.exerciseId === replacement.id)) return { ok: false, reason: '동작 분류, 기구, 근육, 통증 또는 중복 조건을 확인할 수 없는 대체 운동입니다.' };
    plans[index] = { ...old, exerciseId: replacement.id, caution: undefined };
    description = `${original.nameKo} → ${replacement.nameKo} (동일 세트·반복 범위, 무게는 새로 확인)`;
  }
  const limit = Math.min(profile.minutesPerSession, context.minutes ?? Infinity);
  // Reject edits that create or worsen a time overrun. Existing overrun may be reduced incrementally.
  const total = plans.reduce((n, p) => n + estimateSeconds(p), 0);
  const before = day.exercises.reduce((n, p) => n + estimateSeconds(p), 0);
  if (total > limit * 60 && total >= before) return { ok: false, reason: '운동 가능 시간에 맞지 않습니다.' };
  return { ok: true, day: { ...day, exercises: plans }, description };
}
