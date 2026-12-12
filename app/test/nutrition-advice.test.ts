import { test } from 'node:test';
import assert from 'node:assert/strict';
import { localDay, nutritionAdvice } from '../src/nutritionAdvice.ts';
import type { AppData } from '../src/store.tsx';
const now = new Date(2025, 7, 20, 12);
const day = (n: number) => { const d = new Date(now); d.setDate(d.getDate()-n); return d; };
const meals = [0,1,2].map((n) => ({ id: String(n), at: day(n).getTime(), name:'가상 음식', grams: 100, kcal: 250, protein: 25, fat: 5, carbs: 20, source:'가상' }));
const base = { version: 1, sessions: [{ id:'test', startedAt:day(3).getTime(), endedAt:day(3).getTime()+1000, dayIndex:null, dayName:'가상', exercises:[] }], meals, notes:{}, settings:{sound:false,voice:false}, profile:{goal:'health',experience:'beginner',daysPerWeek:3,minutesPerSession:45,equipment:[],injuries:[], bodyWeightKg:70} } as unknown as AppData;
test('incomplete logs are never interpreted as low or zero intake', () => {
  const result = nutritionAdvice(base, now);
  assert.equal(result.todayProtein,25); assert.equal(result.average,null); assert.equal(result.confirmedDays,0);
  assert.ok(!result.messages.some(x=>x.includes('식사마다')));
  assert.equal(nutritionAdvice({...base, meals:[]},now).todayProtein,null);
});
test('confirmed days enable cautious comparison and dynamic weight', () => {
  const mealDaysComplete = Object.fromEntries([0,1,2].map(n=>[localDay(day(n)),true]));
  const result = nutritionAdvice({...base, mealDaysComplete}, now);
  assert.equal(result.confirmedDays,3); assert.equal(result.average,25); assert.deepEqual(result.range,{low:98,high:140});
  assert.ok(result.messages.some(x=>x.includes('식사마다')));
  const newer = nutritionAdvice({...base, mealDaysComplete, compositionRecords:[{id:'synthetic', date:localDay(day(1)),weightKg:80}]}, now);
  assert.deepEqual(newer.range,{low:112,high:160});
  assert.equal(nutritionAdvice({...base, mealDaysComplete, sessions:[]},now).range, undefined);
});
test('future and absent confirmed days are ignored', () => {
  const future=day(-1);
  const result=nutritionAdvice({...base, meals:[...meals,{...meals[0]!,id:'future',at:future.getTime()}],mealDaysComplete:{[localDay(future)]:true}},now);
  assert.equal(result.confirmedDays,0);
});
