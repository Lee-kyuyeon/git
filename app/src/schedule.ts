/** User-selected days are a flexible preference, not a requirement to train or catch up. */
export function trainingSchedule(days: number[] | undefined, now = new Date()) {
  const valid = [...new Set((days ?? []).filter(d => Number.isInteger(d) && d >= 0 && d <= 6))];
  if (!valid.length) return { scheduledToday: null, nextInDays: null };
  const scheduledToday = valid.includes(now.getDay());
  const nextInDays = Array.from({length:7},(_,i)=>i+1).find(offset => valid.includes((now.getDay()+offset)%7)) ?? null;
  return { scheduledToday, nextInDays };
}
