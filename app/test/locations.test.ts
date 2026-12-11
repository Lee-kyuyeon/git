import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { resolve } from 'node:path';

const bundle = await build({ entryPoints: [resolve('src/store.tsx')], bundle: true, write: false, platform: 'browser', format: 'esm', alias: { '@core': resolve('../core/src/index.ts') } });
const store = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0]!.contents).toString('base64')}`);
const profile = { goal: 'strength', experience: 'beginner', daysPerWeek: 2, minutesPerSession: 45, equipment: ['dumbbell'], injuries: [] };
const legacy = { version: 1, profile, program: { days: [] }, sessions: [{ id: 'old' }], notes: {}, settings: {} };

test('legacy settings and records migrate once and backups retain them', () => {
  const d = store.migrate(legacy);
  assert.deepEqual(d.locations[0].equipment, ['dumbbell']);
  assert.deepEqual(d.sessions, legacy.sessions);
  assert.deepEqual(store.migrate(d), d);
  assert.deepEqual(JSON.parse(JSON.stringify(store.migrate(JSON.parse(JSON.stringify(d))))), JSON.parse(JSON.stringify(d)));
});

test('switching locations changes equipment without changing shared program or history', () => {
  const d = store.migrate(legacy);
  const added = store.saveLocation(d, { id: 'home', name: 'Home', equipment: [] });
  const selected = store.selectLocation(added, 'home');
  assert.deepEqual(selected.profile.equipment, []);
  assert.equal(selected.program, d.program);
  assert.equal(selected.sessions, d.sessions);
  assert.deepEqual(store.selectLocation(selected, 'legacy').profile.equipment, ['dumbbell']);
  assert.equal(store.selectLocation({ ...selected, active: { id: 'workout' } }, 'legacy').activeLocationId, 'home');
});

test('editing equipment updates only the matching active location', () => {
  const d = store.migrate(legacy);
  const next = store.saveLocation(d, { ...d.locations[0], equipment: ['cable'] });
  assert.deepEqual(next.profile.equipment, ['cable']);
  assert.deepEqual(next.locations[0].equipment, ['cable']);
  assert.deepEqual(d.locations[0].equipment, ['dumbbell']);
});
