import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { EXERCISE_BY_ID } from '../../core/src/exercises.ts';
import { MOTIONS } from '../src/data/motion.ts';
import { DEMOS } from '../src/data/demos.ts';

test('each demonstration is tied to a known exercise and available local media', () => {
  for (const [id, motion] of Object.entries(MOTIONS)) {
    assert.ok(EXERCISE_BY_ID.has(id), `unknown exercise ${id}`);
    const bytes = readFileSync(new URL(`../public/motion/${motion.source}/${motion.file}`, import.meta.url));
    assert.equal(bytes.toString('ascii', 0, 4), 'glTF');
    const jsonLength = bytes.readUInt32LE(12);
    const model = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString());
    assert.ok(model.animations?.length, `no animation for ${id}`);
    if (motion.clip) assert.ok(model.animations.some((a: {name: string}) => a.name === motion.clip), `missing clip ${id}`);
  }
  for (const id of Object.keys(DEMOS)) {
    assert.ok(EXERCISE_BY_ID.has(id), `unknown exercise ${id}`);
    assert.ok(!MOTIONS[id], `overlapping motion and video ${id}`);
    assert.ok(existsSync(new URL(`../public/demos/${id}.mp4`, import.meta.url)), `missing video ${id}`);
  }
});
