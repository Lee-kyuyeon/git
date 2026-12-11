import type { Session } from '../store.tsx';

/** Undo a recorded set without disturbing an unrelated rest timer. */
export function undoRecordedSet(session: Session, exerciseIndex: number, setIndex: number): Session {
  const undoLast = session.lastDone?.ei === exerciseIndex && session.lastDone.si === setIndex;
  return {
    ...session,
    exercises: session.exercises.map((item, i) => i !== exerciseIndex ? item : {
      ...item,
      sets: item.sets.map((set, j) => j !== setIndex ? set : { ...set, done: false, rpe: undefined }),
    }),
    ...(undoLast ? { restEndsAt: undefined, restTotal: undefined, lastDone: undefined } : {}),
  };
}

/** Keep pointers aimed at the same recorded sets when a swap inserts an exercise. */
export function pointersAfterExerciseSplit(session: Session, index: number): Pick<Session, 'focusIndex' | 'lastDone'> {
  const exercise = session.exercises[index];
  if (!exercise?.sets.some((set) => set.done)) return { focusIndex: session.focusIndex, lastDone: session.lastDone };
  let lastDone = session.lastDone;
  if (lastDone && lastDone.ei > index) lastDone = { ...lastDone, ei: lastDone.ei + 1 };
  else if (lastDone && lastDone.ei === index) {
    const original = lastDone.si;
    lastDone = exercise.sets[original]?.done ? { ...lastDone, si: exercise.sets.slice(0, original).filter((set) => set.done).length } : undefined;
  }
  const focus = session.focusIndex ?? Math.max(0, session.exercises.findIndex((item) => item.sets.some((set) => !set.done)));
  return { focusIndex: focus >= index ? focus + 1 : session.focusIndex, lastDone };
}
