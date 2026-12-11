import type { LoggedSet, Session } from '../store.tsx';

/** Display history includes completed sets even if a machine weight was omitted. */
export function latestRecordedSets(sessions: Session[], exerciseId: string): LoggedSet[] {
  for (let i = sessions.length - 1; i >= 0; i--) {
    const sets = sessions[i]!.exercises.filter((exercise) => exercise.exerciseId === exerciseId)
      .flatMap((exercise) => exercise.sets.filter((set) => set.done && !set.isWarmup && set.reps > 0));
    if (sets.length) return sets;
  }
  return [];
}
