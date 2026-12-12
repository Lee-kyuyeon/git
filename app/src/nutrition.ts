import type { Session } from './store.tsx';

/** Net activity energy using the 2024 Adult Compendium resistance training general MET (3.5).
 * Session elapsed time includes rests, so this is a rough estimate, not a measurement.
 * https://pacompendium.com/conditioning-exercise/ */
export function workoutCalories(session: Session, bodyWeightKg?: number): number | null {
  if (!bodyWeightKg || bodyWeightKg < 20 || bodyWeightKg > 300 || !session.endedAt) return null;
  if (!session.exercises.some(e => e.sets.some(s => s.done))) return null;
  const hours = (session.endedAt - session.startedAt) / 3600000;
  if (!Number.isFinite(hours) || hours <= 0 || hours > 3) return null;
  return Math.round((3.5 - 1) * bodyWeightKg * hours);
}
export function todayWorkoutCalories(sessions: Session[], weight: number | undefined, today = new Date()): { kcal: number | null; incomplete: boolean } {
  const done = sessions.filter(s => s.endedAt && new Date(s.startedAt).toDateString() === today.toDateString());
  if (!done.length) return { kcal: null, incomplete: false };
  const estimates = done.map(s => workoutCalories(s, weight));
  const available = estimates.filter((n): n is number => n !== null);
  return { kcal: available.length ? available.reduce((a, b) => a + b, 0) : null, incomplete: available.length !== estimates.length };
}
