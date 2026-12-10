import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FOOD_REFERENCES, nutritionFor } from '../src/food.ts';

test('calories and macros scale by the user-confirmed amount', () => {
  const food = FOOD_REFERENCES.find((f) => f.label === 'hamburger')!;
  assert.deepEqual(nutritionFor(food, 150), { kcal: 432, protein: 26.3, fat: 21.6, carbs: 31 });
  assert.equal(nutritionFor(food, 0), null);
  assert.equal(nutritionFor(food, NaN), null);
  assert.equal(nutritionFor(food, 5001), null);
});
