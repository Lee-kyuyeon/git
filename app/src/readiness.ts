import type { Session } from './store.tsx';
/** App-specific conservative prompt, not a diagnosis or measured recovery score. */
export function recoveryConcern(session: Pick<Session, 'readiness' | 'preSleepHours' | 'soreness' | 'menstrualDiscomfort'>): boolean {
  return session.readiness === 'tired' || (session.preSleepHours !== undefined && Number.isFinite(session.preSleepHours) && session.preSleepHours >= 0 && session.preSleepHours < 5) || session.soreness === 'high' || session.menstrualDiscomfort === true;
}
