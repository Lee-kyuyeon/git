import type { AppData } from './store.tsx';
import { localDay } from './nutritionAdvice.ts';
export function healthInsights(data: AppData, now = new Date(), days = 7) {
  const start = new Date(now); start.setHours(0,0,0,0); start.setDate(start.getDate() - (days - 1));
  const startKey=localDay(start), endKey=localDay(now);
  const sessions = data.sessions.filter(s => s.endedAt && s.endedAt >= start.getTime() && s.endedAt <= now.getTime());
  const meals = (data.meals ?? []).filter(m => Number.isFinite(m.at) && m.at >= start.getTime() && m.at <= now.getTime());
  const diary = (data.diary ?? []).filter(d => d.date >= startKey && d.date <= endKey);
  const recordedDays = new Set(meals.map(m => localDay(new Date(m.at))));
  const completeDays = [...recordedDays].filter(d => data.mealDaysComplete?.[d] && meals.filter(m => localDay(new Date(m.at)) === d).every(m => Number.isFinite(m.protein) && m.protein >= 0));
  const dailyProtein = completeDays.map(date => meals.filter(m => localDay(new Date(m.at)) === date).reduce((n,m) => n + m.protein, 0));
  const sleep = diary.map(d => d.sleepHours).filter((n): n is number => n !== undefined && Number.isFinite(n) && n >= 0 && n <= 24);
  const records = [...(data.compositionRecords ?? [])].filter(r => r.date >= startKey && r.date <= endKey).sort((a,b)=>a.date.localeCompare(b.date));
  const values = (key: 'fatKg' | 'muscleKg' | 'fatPercent') => records.filter(r => typeof r[key] === 'number' && Number.isFinite(r[key])).map(r => ({ date:r.date, value:r[key]! }));
  const change = (key: 'fatKg' | 'muscleKg' | 'fatPercent') => { const items=values(key); if (items.length < 2 || items[0]!.date === items[items.length-1]!.date) return null; return { from:items[0]!, to:items[items.length-1]!, delta: Math.round((items[items.length-1]!.value - items[0]!.value)*10)/10 }; };
  const todayDiary=diary.find(d=>d.date===endKey);
  return { startKey, endKey, sessions:sessions.length, sets:sessions.reduce((n,s)=>n+s.exercises.reduce((x,e)=>x+e.sets.filter(set=>set.done&&!set.isWarmup).length,0),0), foodDays:recordedDays.size, completeDays:completeDays.length, proteinAverage:dailyProtein.length>=3 ? Math.round(dailyProtein.reduce((a,b)=>a+b,0)/dailyProtein.length) : null, sleepAverage:sleep.length ? Math.round(sleep.reduce((a,b)=>a+b,0)/sleep.length*10)/10 : null, sleepDays:sleep.length, changes:{fat:change('fatKg'),muscle:change('muscleKg'),fatPercent:change('fatPercent')}, todayDiary, todayFood:meals.filter(m=>localDay(new Date(m.at))===endKey).length, todaySessions:sessions.filter(s=>localDay(new Date(s.endedAt!))===endKey).length };
}
