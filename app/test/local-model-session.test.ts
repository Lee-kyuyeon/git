import test from 'node:test';
import assert from 'node:assert/strict';
import { createLocalModelSession } from '../src/data/localModelSession.ts';
function setup() {
  let created = 0, terminated = 0;
  const posted: unknown[] = [];
  let current: { onmessage: ((e: MessageEvent) => void) | null; onerror: ((e: ErrorEvent) => void) | null; postMessage: (m: unknown) => void; terminate: () => void };
  const session = createLocalModelSession(() => {
    created++;
    current = { onmessage: null, onerror: null, postMessage: (m) => posted.push(m), terminate: () => { terminated++; } };
    return current as unknown as Worker;
  });
  return { session, posted, counts: () => ({ created, terminated }), emit: (message: object) => current.onmessage?.({ data: message } as MessageEvent) };
}
test('navigation preserves an in-progress or ready model without starting a second worker', () => {
  const f = setup();
  const first: string[] = [];
  const unsubscribe = f.session.subscribe((snapshot) => first.push(snapshot.status));
  f.session.load(); f.emit({ type: 'progress', progress: 100 });
  assert.equal(f.session.getSnapshot().status, 'loading');
  assert.match(f.session.getSnapshot().progress, /실행.*준비/);
  unsubscribe(); f.session.load(); f.emit({ type: 'ready' });
  const second: string[] = [];
  f.session.subscribe((snapshot) => second.push(snapshot.status)); f.session.load();
  assert.deepEqual(f.counts(), { created: 1, terminated: 0 });
  assert.deepEqual(f.posted, [{ type: 'load' }]);
  assert.deepEqual(second, ['ready']); assert.ok(first.includes('loading'));
  assert.equal(f.session.post({ type: 'ask', prompt: 'test' }), true);
});
test('a failed worker is stopped and a later retry starts one fresh worker', () => {
  const f = setup(); f.session.load(); f.emit({ type: 'error', phase: 'load' });
  assert.equal(f.session.getSnapshot().status, 'error'); assert.equal(f.session.post({ type: 'ask' }), false);
  f.session.load(); assert.deepEqual(f.counts(), { created: 2, terminated: 1 });
  f.emit({ type: 'ready' }); assert.equal(f.session.getSnapshot().status, 'ready');
});
test('cancelling an in-progress download stops it and permits a later opt-in', () => {
  const f = setup(); f.session.load(); f.session.cancelLoad();
  assert.equal(f.session.getSnapshot().status, 'idle');
  assert.deepEqual(f.counts(), { created: 1, terminated: 1 });
  f.session.load(); f.emit({ type: 'ready' }); f.session.cancelLoad();
  assert.equal(f.session.getSnapshot().status, 'ready');
  assert.deepEqual(f.counts(), { created: 2, terminated: 1 });
});
test('saved files are checked independently of worker readiness', async () => {
  const session = createLocalModelSession(() => { throw new Error('unused'); }, async () => 'available');
  await session.refreshStorage();
  assert.equal(session.getSnapshot().storage, 'available');
  assert.equal(session.getSnapshot().status, 'idle');
});
