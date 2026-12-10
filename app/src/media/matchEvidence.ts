import type { Exercise, Muscle, Equipment } from '@core';
import type { MediaItem } from './exerciseDb.ts';
const muscleNames: Partial<Record<Muscle, string[]>> = {
  chest: ['pectorals'], lats: ['lats', 'latissimus dorsi'], upperBack: ['upper back'], traps: ['traps', 'trapezius'],
  frontDelts: ['deltoids'], sideDelts: ['deltoids'], rearDelts: ['deltoids'], biceps: ['biceps'], triceps: ['triceps'],
  forearms: ['forearms'], quads: ['quads', 'quadriceps'], hamstrings: ['hamstrings'], glutes: ['glutes'], calves: ['calves'], core: ['abdominals'], adductors: ['adductors'],
};
const equipmentNames: Partial<Record<Equipment, string[]>> = {
  barbell: ['barbell'], dumbbell: ['dumbbell'], kettlebell: ['kettlebell'], cable: ['cable'],
  bodyweight: ['body weight', 'bodyweight'], band: ['band', 'resistance band'],
  latPulldown: ['cable'], chestPressMachine: ['leverage machine'], shoulderPressMachine: ['leverage machine'],
};
/** Heuristic evidence only: never sufficient for an automatic mapping. */
export function matchEvidence(ex: Exercise, item: MediaItem): { name: boolean; equipment: 'match' | 'different' | 'unknown'; muscles: 'match' | 'different' | 'unknown' } {
  const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ');
  const tokens = (s: string) => normalize(s).split(' ').filter((x) => x.length > 2 && !['the','with'].includes(x));
  const at = tokens(ex.nameEn); const bt = new Set(tokens(item.name));
  const name = !!at.length && at.every((x) => bt.has(x));
  const recognized = ex.equipment.flatMap((e) => equipmentNames[e] ?? []);
  const reported = item.equipment.map(normalize);
  const equipment = !recognized.length || !reported.length ? 'unknown' : recognized.some((x) => reported.includes(normalize(x))) ? 'match' : 'different';
  const primary = ex.primary.flatMap((m) => muscleNames[m] ?? []);
  const targets = item.muscles.map(normalize);
  const muscles = !primary.length || !targets.length ? 'unknown' : primary.some((x) => targets.includes(normalize(x))) ? 'match' : 'different';
  return { name, equipment, muscles };
}
