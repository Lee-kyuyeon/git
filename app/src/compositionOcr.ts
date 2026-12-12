import type { BodyComposition } from './composition.ts';

export type ExtractedComposition = Partial<Pick<BodyComposition, 'date' | 'weightKg' | 'muscleKg' | 'fatKg' | 'fatPercent' | 'waterL'>>;
/** OCR is only a suggestion. Do not infer missing values or use raw OCR text as stored data. */
export function parseCompositionText(raw: string): ExtractedComposition {
  const result: ExtractedComposition = {};
  const dates = [...raw.matchAll(/(?:20\d{2})[.\-/년]\s*(?:1[0-2]|0?[1-9])[.\-/월]\s*(?:3[01]|[12]\d|0?[1-9])(?!\d)(?:일)?/g)].map(match => {
    const parts = match[0].match(/\d+/g)?.map(Number); if (parts?.length !== 3) return '';
    const [y,m,d] = parts; const iso = `${y}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`; return validDate(iso) ? iso : '';
  }).filter(Boolean);
  if (new Set(dates).size === 1) result.date = dates[0];
  const labels: Array<[keyof ExtractedComposition, RegExp, number, number]> = [
    ['muscleKg', /골격\s*근\s*량|skeletal\s*muscle\s*mass/i, 1, 100],
    ['fatKg', /체지방\s*량|body\s*fat\s*mass/i, 0.1, 200],
    ['fatPercent', /체지방\s*률|percent\s*body\s*fat/i, 1, 75],
    ['weightKg', /체\s*중|body\s*weight/i, 20, 300],
    ['waterL', /체\s*수\s*분|total\s*body\s*water/i, 5, 100],
  ];
  for (const line of raw.split(/[\r\n]+/)) for (const [key, label, min, max] of labels) {
    if (result[key] !== undefined) continue;
    const match = label.exec(line); if (!match) continue;
    const tail = line.slice(match.index + match[0].length).replace(/^\s*\([^)]*\)/, '');
    const value = tail.match(/(?<![\d.])\d{1,3}\.\d{1,2}(?!\d)/); if (!value) continue;
    const n = Number(value[0]); if (n >= min && n <= max) (result as Record<string, unknown>)[key] = n;
  }
  return result;
}
export function validDate(date: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const d = new Date(`${date}T00:00:00Z`); return Number.isFinite(d.getTime()) && d.toISOString().slice(0,10) === date;
}
