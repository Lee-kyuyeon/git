import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseQuickMeal } from '../src/quickMeal.ts';
import { FOOD_REFERENCES } from '../src/food.ts';
test('splits Korean food descriptions and estimates only known units', () => {
  const foods=parseQuickMeal('밥 반 공기, 삶은 달걀 두 개',FOOD_REFERENCES);
  assert.equal(foods.length,2); assert.equal(foods[0]?.grams,100); assert.equal(foods[1]?.grams,100);
  assert.match(foods[0]?.name ?? '',/쌀밥/);
});
test('does not invent a match or amount for unclear items', () => {
  const foods=parseQuickMeal('김치찌개 한 그릇, 두부 한 조각, 밥 8000g',FOOD_REFERENCES);
  assert.equal(foods[0]?.reference,undefined); assert.equal(foods[1]?.grams,undefined); assert.equal(foods[2]?.grams,undefined);
});
