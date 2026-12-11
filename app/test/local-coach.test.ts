import test from 'node:test';
import assert from 'node:assert/strict';
import { readCueIndex } from '../src/data/localCoach.ts';

test('only bounded numeric indices from JSON select a prewritten cue', () => {
  assert.equal(readCueIndex('{"cue":1}', 3), 1);
  for (const value of ['{"cue":3}', '{"cue":-1}', '{"cue":1.5}', '{"cue":"1"}', 'do 100 reps', 'null', '[]', undefined]) assert.equal(readCueIndex(value, 3), null);
});
