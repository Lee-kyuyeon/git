/** Three-way merge for independently edited records. Conflicts are never silently overwritten. */
export class SaveConflict extends Error {}
const equal = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
function identity(values: unknown[]): 'id' | 'date' | null {
  if (!values.length || !values.every(object)) return null;
  for (const key of ['id', 'date'] as const) {
    const ids = values.map((v) => (v as Record<string, unknown>)[key]);
    if (ids.every((id) => typeof id === 'string' && id !== '') && new Set(ids).size === ids.length) return key;
  }
  return null;
}
export function mergeChanges(base: unknown, changed: unknown, latest: unknown): unknown {
  if (equal(base, changed)) return latest;
  if (equal(latest, base) || equal(latest, changed)) return changed;
  if (base === undefined && Array.isArray(changed) && Array.isArray(latest)) base = [];
  if (base === undefined && object(changed) && object(latest)) base = {};
  if (Array.isArray(base) && Array.isArray(changed) && Array.isArray(latest)) {
    const all = [...base, ...changed, ...latest];
    const key = identity(base) ?? identity(changed) ?? identity(latest);
    if (key && all.every((v) => object(v) && typeof v[key] === 'string')) {
      const get = (arr: unknown[], id: unknown) => arr.find((v) => (v as Record<string, unknown>)[key] === id);
      const ids = [...new Set([...latest, ...changed, ...base].map((v) => (v as Record<string, unknown>)[key]))];
      return ids.map((id) => mergeChanges(get(base, id), get(changed, id), get(latest, id))).filter((v) => v !== undefined);
    }
    throw new SaveConflict('같은 목록이 다른 화면에서도 수정되었습니다.');
  }
  if (object(base) && object(changed) && object(latest)) {
    const result: Record<string, unknown> = {};
    for (const key of new Set([...Object.keys(base), ...Object.keys(changed), ...Object.keys(latest)])) {
      const value = mergeChanges(base[key], changed[key], latest[key]);
      if (value !== undefined) result[key] = value;
    }
    return result;
  }
  throw new SaveConflict('같은 기록이 다른 화면에서도 수정되었습니다.');
}
