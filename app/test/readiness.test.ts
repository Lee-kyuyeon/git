import { test } from 'node:test';
import assert from 'node:assert/strict';
import { recoveryConcern } from '../src/readiness.ts';
test('uses optional symptoms without treating a menstrual cycle as an automatic restriction',()=>{
 assert.equal(recoveryConcern({}),false); assert.equal(recoveryConcern({readiness:'good',preSleepHours:7,soreness:'mild'}),false);
 assert.equal(recoveryConcern({preSleepHours:4}),true); assert.equal(recoveryConcern({soreness:'high'}),true); assert.equal(recoveryConcern({menstrualDiscomfort:true}),true);
 assert.equal(recoveryConcern({preSleepHours:NaN}),false);
});
