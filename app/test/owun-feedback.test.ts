import { test } from 'node:test';
import assert from 'node:assert/strict';
import { owunFeedback } from '../src/owunFeedback.ts';
import type { BodyComposition } from '../src/composition.ts';
const now = new Date('2025-03-01T12:00:00Z');
const rows: BodyComposition[] = [
  {id:'a',date:'2025-01-15',fatKg:20,muscleKg:30},
  {id:'b',date:'2025-02-01',fatKg:19.3,muscleKg:30.3},
  {id:'c',date:'2025-03-01',fatKg:19,muscleKg:30.8},
];
test('praises actual changes without assuming weight loss', () => {
  const f=owunFeedback(rows,'positive',now,2,0);
  assert.match(f.praise,/체지방량 −1\.0kg/); assert.match(f.praise,/골격근량 \+0\.8kg/); assert.doesNotMatch(f.praise,/체중/);
});
test('puts muscle decrease into constructive review without blame', () => {
  const f=owunFeedback([...rows.slice(0,2),{...rows[2]!,muscleKg:29}],'review',now,2,1);
  assert.match(f.review,/골격근량 측정값은 −1\.0kg/);assert.match(f.review,/점검/);assert.match(f.next,/회복/);
});
test('does not draw trends from insufficient or noisy measurements', () => {
  const missing=owunFeedback(rows.slice(0,1),'insufficient',now); assert.match(missing.review,/부족/); assert.doesNotMatch(missing.praise,/kg/);
  const noisy=owunFeedback(rows,'uncertain',now); assert.match(noisy.review,/단정하기 어려워/); assert.doesNotMatch(noisy.praise,/kg/);
});
test('muscle and fat increases are both mentioned with context', () => {
  const mixed=[...rows.slice(0,2),{...rows[2]!,fatKg:21,muscleKg:31}]; const f=owunFeedback(mixed,'positive',now);
  assert.match(f.praise,/골격근량 \+1\.0kg/);assert.match(f.review,/체지방량도 \+1\.0kg/);assert.doesNotMatch(f.review,/실패|잘못/);
});
