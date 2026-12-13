import test from 'node:test';
import assert from 'node:assert/strict';
import { cardioAdvice } from '../src/cardio.ts';

test('advice reflects available time, activity and recovery without forcing missed work', () => {
  const base = { activity: 'walk' as const, minutes: 20, tired: false, pain: false, strengthToday: false };
  assert.match(cardioAdvice(base), /걷기 20분/);
  assert.match(cardioAdvice({ ...base, pain: true }), /멈추/);
  assert.match(cardioAdvice({ ...base, tired: true }), /휴식/);
  assert.match(cardioAdvice({ ...base, strengthToday: true }), /같은 날/);
});
