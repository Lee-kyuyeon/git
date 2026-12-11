import test from 'node:test';
import assert from 'node:assert/strict';
import { isKnownMismatch } from '../src/media/mediaEligibility.ts';

test('only the specific candidate recorded as mismatched is suppressed', () => {
  assert.equal(isKnownMismatch('single_arm_cable_row', 'vpp9Ku2'), true);
  assert.equal(isKnownMismatch('single_arm_cable_row', 'anotherId'), false);
  assert.equal(isKnownMismatch('farmer_carry', 'qPEzJjA'), false);
  assert.equal(isKnownMismatch('unknown', undefined), false);
});
