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
