import test from 'node:test';
import assert from 'node:assert/strict';
import { paceFor } from '../src/data/paceProfiles.ts';

test('pace differs for controlled squat and pulldown and never counts holds or carries as reps', () => {
  assert.deepEqual([paceFor('bb_squat').kind, paceFor('lat_pulldown').kind], ['reps', 'reps']);
  const squat = paceFor('bb_squat'); const pulldown = paceFor('lat_pulldown');
  if (squat.kind === 'reps' && pulldown.kind === 'reps') assert.notEqual(squat.seconds, pulldown.seconds);
  for (const id of ['plank', 'wall_sit', 'side_plank', 'farmer_carry', 'kb_swing']) assert.equal(paceFor(id).kind, 'self');
  const unknown = paceFor('unknown');
  assert.equal(unknown.kind === 'reps' && unknown.specific, false);
});

test('saved speed wins over recent difficulty and invalid settings are bounded', async () => {
  const { initialPace } = await import('../src/data/paceProfiles.ts');
  assert.equal(initialPace('machine_chest_press', undefined, 9), 4);
  assert.equal(initialPace('machine_chest_press', 2, 10), 2);
  assert.equal(initialPace('machine_chest_press', 20, 9), 8);
  assert.equal(initialPace('machine_chest_press', NaN, 8), 3);
  assert.equal(initialPace('machine_chest_press', undefined, 11), 3);
});

test('single sided movements do not assume when the user changes sides', () => {
  for (const id of ['db_split_squat', 'single_arm_pulldown', 'step_up', 'single_leg_rdl']) assert.equal(paceFor(id).kind, 'self');
});
