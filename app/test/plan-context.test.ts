import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { resolve } from 'node:path';

const bundle = await build({ entryPoints: [resolve('src/planContext.ts')], bundle: true, write: false, platform: 'browser', format: 'esm', alias: { '@core': resolve('../core/src/index.ts') } });
const { planContext } = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0]!.contents).toString('base64')}`);
const now = Date.UTC(2025, 5, 1);
const base = { sessions: [], notes: {}, settings: {}, version: 1 };
const session = (days: number, readiness?: string) => ({ id: String(days), startedAt: now - days * 86400000, endedAt: now - days * 86400000, exercises: [], readiness });

test('recovery proposal uses actual recent fatigue or a recorded long break', () => {
  assert.equal(planContext(base, now).suggestRecovery, false);
  assert.equal(planContext({ ...base, sessions: [session(2, 'tired')] }, now).suggestRecovery, false);
  assert.equal(planContext({ ...base, sessions: [session(2, 'tired'), session(5, 'tired')] }, now).suggestRecovery, true);
  assert.equal(planContext({ ...base, sessions: [session(30)] }, now).returning, true);
  assert.equal(planContext({ ...base, sessions: [session(-1, 'tired')] }, now).suggestRecovery, false);
});

test('one composition measurement never triggers an exercise reduction', () => {
  const result = planContext({ ...base, compositionRecords: [{ id: 'synthetic', date: '2025-05-30', fatKg: 18, muscleKg: 28 }] }, now);
  assert.equal(result.trend.status, 'insufficient');
  assert.equal(result.suggestRecovery, false);
});
test('old composition records cannot be presented as a current trend', () => {
  const compositionRecords = [
    { id: 'a', date: '2024-01-01', fatKg: 20, muscleKg: 23 },
    { id: 'b', date: '2024-01-15', fatKg: 19, muscleKg: 24 },
    { id: 'c', date: '2024-02-01', fatKg: 18, muscleKg: 25 },
  ];
  assert.equal(planContext({ ...base, compositionRecords }, now).trend.status, 'insufficient');
});
