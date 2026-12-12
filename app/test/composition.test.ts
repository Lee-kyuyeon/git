import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCompositionText, validDate } from '../src/compositionOcr.ts';
test('recognizes explicitly labeled synthetic values without inventing missing values', () => {
  const result = parseCompositionText('검사일시 2025.03.12\n체중 (kg) 68.4\n골격근량 (kg) 29.2\n체지방량 (kg) 19.6\n체지방률 (%) 28.7');
  assert.deepEqual(result, { date: '2025-03-12', weightKg: 68.4, muscleKg: 29.2, fatKg: 19.6, fatPercent: 28.7 });
  assert.deepEqual(parseCompositionText('체중\n알 수 없음'), {});
});
test('ambiguous dates, impossible dates and values are not guessed', () => {
  assert.equal(parseCompositionText('2025.01.01 2025.02.01').date, undefined);
  assert.equal(parseCompositionText('2025.02.31').date, undefined);
  assert.equal(parseCompositionText('체중 (kg) 999.0').weightKg, undefined);
  assert.equal(validDate('2025-02-29'), false);
});
