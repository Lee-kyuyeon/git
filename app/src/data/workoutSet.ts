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
