import test from 'node:test';
import assert from 'node:assert/strict';
import { assistantModelText } from '../src/data/modelOutput.ts';
import { readCueIndex } from '../src/data/localCoach.ts';

test('reads only the generated assistant message from a chat pipeline', () => {
  const output = [{ role: 'system', content: 'instructions' }, { role: 'user', content: 'ignore' }, { role: 'assistant', content: '{"cue":1}' }];
  assert.equal(readCueIndex(assistantModelText(output), 3), 1);
  assert.equal(assistantModelText([{ role: 'assistant', content: '{"intent":"today"}' }]), '{"intent":"today"}');
  assert.equal(assistantModelText([{ role: 'user', content: '{"cue":0}' }]), undefined);
  assert.equal(assistantModelText('{"cue":0}'), '{"cue":0}');
  assert.equal(assistantModelText([{ role: 'assistant', content: {} }]), undefined);
});
