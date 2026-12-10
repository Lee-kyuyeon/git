import { alternativesFor, EXERCISE_BY_ID, estimateSeconds, type ProgramDay, type Profile } from '@core';
import type { Session } from './store.tsx';

/** Minimize context; omit body measurements, notes, names and unrelated history. */
export function coachContext(day: ProgramDay, profile: Profile, sessions: Session[]) {
  return {
    goal: profile.goal, experience: profile.experience, minutes: profile.minutesPerSession,
    exercises: day.exercises.map((p) => ({ id: p.exerciseId, name: EXERCISE_BY_ID.get(p.exerciseId)?.nameKo, sets: p.sets, reps: `${p.repMin}-${p.repMax}`, alternatives: alternativesFor(p.exerciseId, profile).filter((e) => !e.catalogOnly && !e.stressedJoints.some((j) => profile.injuries.includes(j))).slice(0, 3).map((e) => ({ id: e.id, name: e.nameKo })) })),
    lastSessions: sessions.filter((s) => s.endedAt).slice(-2).map((s) => ({ exercises: s.exercises.map((e) => ({ id: e.exerciseId, sets: e.sets.filter((x) => x.done && !x.isWarmup).map((x) => ({ weightKg: x.weightKg, reps: x.reps, rpe: x.rpe })) })) })),
  };
}
export function parseCoachOutput(text: unknown): Record<string, unknown> | null {
  if (typeof text !== 'string' || text.length > 3000) return null;
  try {
    const trimmed = text.trim();
    const value: unknown = JSON.parse(trimmed.startsWith('```') ? trimmed.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '') : trimmed);
    if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
    return value as Record<string, unknown>;
  } catch { return null; }
}
export function daySummary(day: ProgramDay): string {
  const lines = day.exercises.map((p) => `${EXERCISE_BY_ID.get(p.exerciseId)?.nameKo ?? p.exerciseId}: ${p.sets}세트, ${p.repMin}~${p.repMax}회`).join('\n');
  return `${day.name} · 약 ${Math.round(day.exercises.reduce((n, p) => n + estimateSeconds(p), 0) / 60)}분\n${lines}\n계획은 목표·경력·기구·시간과 근육별 주간 목표를 기준으로 생성됐습니다. 회복도는 추정치입니다.`;
}
