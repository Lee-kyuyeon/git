import { analyzeComposition } from './composition.ts';
import type { AppData } from './store.tsx';

/** Signals inform a conservative starting proposal, not a diagnosis. */
export function planContext(data: AppData, now = Date.now()) {
  const analysis = analyzeComposition(data, now);
  const last = data.sessions.reduce((latest, session) => session.endedAt && session.endedAt <= now ? Math.max(latest, session.endedAt) : latest, 0);
  const returning = last > 0 && now - last > 28 * 86400000;
  const repeatedFatigue = analysis.tiredWorkouts >= 2;
  return { ...analysis, returning, repeatedFatigue, suggestRecovery: returning || repeatedFatigue };
}
