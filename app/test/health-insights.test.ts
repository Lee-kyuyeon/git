import { test } from 'node:test';
import assert from 'node:assert/strict';
import { healthInsights } from '../src/healthInsights.ts';
import { localDay } from '../src/nutritionAdvice.ts';
import type { AppData } from '../src/store.tsx';
const now=new Date(2025,7,20,12), date=(n:number)=>new Date(now.getTime()-n*86400000);
const data={version:1,sessions:[],notes:{},settings:{sound:false,voice:false}} as AppData;
test('missing records remain unknown, not zero averages',()=>{
 const x=healthInsights(data,now); assert.equal(x.proteinAverage,null); assert.equal(x.sleepAverage,null); assert.equal(x.changes.fat,null); assert.equal(x.todayFood,0);
});
test('only complete meal days are averaged and date ranges are respected',()=>{
 const meals=[0,1,2,20].map(n=>({id:`m${n}`,at:date(n).getTime(),name:'synthetic',grams:100,kcal:200,protein:20,fat:2,carbs:10,source:'synthetic'}));
 const mealDaysComplete=Object.fromEntries([0,1,2,20].map(n=>[localDay(date(n)),true]));
 const diary=[{date:localDay(date(1)),sleepHours:7,tags:[],note:''}];
 const records=[{id:'1',date:localDay(date(20)),fatKg:20,muscleKg:30},{id:'2',date:localDay(date(2)),fatKg:19,muscleKg:30.4}];
 const week=healthInsights({...data,meals,mealDaysComplete,diary,compositionRecords:records},now,7);
 assert.equal(week.completeDays,3); assert.equal(week.proteinAverage,20); assert.equal(week.sleepAverage,7); assert.equal(week.changes.fat,null);
 const month=healthInsights({...data,meals,mealDaysComplete,diary,compositionRecords:records},now,28);
 assert.equal(month.completeDays,4); assert.equal(month.changes.fat?.delta,-1);
});
