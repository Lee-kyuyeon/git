import { test } from 'node:test';
import assert from 'node:assert/strict';
import { trainingSchedule } from '../src/schedule.ts';
test('optional workout days are flexible and roll across weeks',()=>{
 const monday=new Date(2025,7,18,12);
 assert.deepEqual(trainingSchedule([],monday),{scheduledToday:null,nextInDays:null});
 assert.deepEqual(trainingSchedule([1,3],monday),{scheduledToday:true,nextInDays:2});
 assert.deepEqual(trainingSchedule([0],monday),{scheduledToday:false,nextInDays:6});
 assert.deepEqual(trainingSchedule([9,-1],monday),{scheduledToday:null,nextInDays:null});
});
