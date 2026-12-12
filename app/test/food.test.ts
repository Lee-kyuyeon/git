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

test('offline catalogue contains source-backed Korean search examples', () => {
  for (const term of ['쌀밥', '김치', '비빔밥', '달걀']) {
    const found = FOOD_REFERENCES.find((food) => food.name.includes(term));
    assert.ok(found, term);
    assert.ok(found.fdcId > 0);
    assert.ok(nutritionFor(found, 100));
  }
});

test('online results exclude incomplete or implausible data and preserve attribution', async () => {
  const { searchOnlineFoods } = await import('../src/food.ts');
  const previous = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({ products: [
    { code: '12345678', product_name: '음식', nutriments: { 'energy-kcal_100g': 100, proteins_100g: 5, carbohydrates_100g: 10, fat_100g: 3 } },
    { code: '12345679', product_name: '정보 부족', nutriments: { 'energy-kcal_100g': 100 } },
    { code: '12345670', product_name: '비정상', nutriments: { 'energy-kcal_100g': 1900, proteins_100g: 5, carbohydrates_100g: 10, fat_100g: 3 } },
  ] }), { status: 200 });
  try { const results = await searchOnlineFoods('음식'); assert.equal(results.length, 1); assert.equal(results[0]?.source, 'Open Food Facts'); assert.equal(results[0]?.sourceUrl, 'https://world.openfoodfacts.org/product/12345678'); }
  finally { globalThis.fetch = previous; }
});
