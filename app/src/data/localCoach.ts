/** Accept only a JSON cue index; generated text is never shown to the user. */
export function readCueIndex(text: unknown, cueCount: number): number | null {
  if (typeof text !== 'string') return null;
  try {
    const value: unknown = JSON.parse(text);
    if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
    const index = (value as Record<string, unknown>).cue;
    return typeof index === 'number' && Number.isInteger(index) && index >= 0 && index < cueCount ? index : null;
  } catch { return null; }
}
