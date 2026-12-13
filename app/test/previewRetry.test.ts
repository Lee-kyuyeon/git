import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nextPreviewFailure, previewFailure, recordPreviewFailure, clearPreviewFailure, subscribePreviewMedia } from '../src/media/previewRetry.ts';
import { getMedia, searchMedia, MediaError } from '../src/media/exerciseDb.ts';

const ok = (id: string) => new Response(JSON.stringify({
  success: true, data: { exerciseId: id, name: 'example', gifUrl: 'https://static.exercisedb.dev/media/' + id + '.gif' },
}), { status: 200 });

test('retry budget is bounded, respects server deadlines and does not count blocked calls', () => {
  const first = nextPreviewFailure(undefined, 'network', 1000);
  assert.deepEqual(first, { attempts: 1, retryAt: 3000, exhausted: false });
  const blocked = nextPreviewFailure(first, 'rate', 3000, 33000, true);
  assert.equal(blocked.attempts, 1);
  assert.equal(blocked.retryAt, 33000);
  const second = nextPreviewFailure(blocked, 'service', 33000, 93000);
  assert.equal(second.retryAt, 93000);
  const third = nextPreviewFailure(second, 'network', 93000);
  const exhausted = nextPreviewFailure(third, 'network', 108000);
  assert.deepEqual(exhausted, { attempts: 4, retryAt: 408000, exhausted: true });
  assert.equal(nextPreviewFailure(undefined, 'invalid', 0).retryAt, null);
});

test('image failure history is shared, separate from metadata and resets on success or eligible reentry', () => {
  const originalNow = Date.now;
  let now = 1000;
  Date.now = () => now;
  const url = 'https://static.exercisedb.dev/media/RetryImage.gif';
  try {
    assert.equal(recordPreviewFailure('image', url).retryAt, 6000);
    assert.equal(recordPreviewFailure('image', url).attempts, 1);
    assert.equal(previewFailure('api', 'RetryImage'), undefined);
    now = 6000;
    assert.equal(recordPreviewFailure('image', url).retryAt, 21000);
    now = 21000;
    assert.equal(recordPreviewFailure('image', url).exhausted, true);
    assert.equal(previewFailure('image', url, true)?.exhausted, true);
    now += 300000;
    assert.equal(previewFailure('image', url, true), undefined);
    recordPreviewFailure('image', url);
    clearPreviewFailure('image', url);
    assert.equal(previewFailure('image', url), undefined);
  } finally { Date.now = originalNow; clearPreviewFailure('image', url); }
});

test('preview queue merges duplicate consumers, limits requests and drops cancelled waiting jobs', async () => {
  const oldFetch = globalThis.fetch;
  const started: string[] = [];
  const releases: Array<() => void> = [];
  globalThis.fetch = (async input => {
    const id = String(input).split('/').pop()!;
    started.push(id);
    return new Promise<Response>(resolve => releases.push(() => resolve(ok(id))));
  }) as typeof fetch;
  const ids = ['QueueA', 'QueueB', 'QueueC', 'QueueD', 'QueueE'];
  const jobs = ids.map(subscribePreviewMedia);
  const duplicate = subscribePreviewMedia(ids[0]!);
  try {
    assert.deepEqual(started, ids.slice(0, 3));
    jobs[3]!.cancel();
    assert.equal(await jobs[3]!.promise, undefined);
    releases[0]!();
    assert.equal((await jobs[0]!.promise)?.id, ids[0]);
    assert.equal((await duplicate.promise)?.id, ids[0]);
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(started, [ids[0], ids[1], ids[2], ids[4]]);
    releases.slice(1).forEach(release => release());
    await Promise.all(jobs.map(job => job.promise));
  } finally {
    jobs.forEach(job => job.cancel());
    duplicate.cancel();
    releases.forEach(release => release());
    globalThis.fetch = oldFetch;
  }
});

test('invalid detail response is not cached; 404 is permanent', async () => {
  const oldFetch = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = (async () => {
    calls++;
    if (calls === 1) return ok('WrongId');
    if (calls === 2) return ok('FixedId');
    return new Response('', { status: 404 });
  }) as typeof fetch;
  try {
    await assert.rejects(getMedia('FixedId'), /invalid/);
    assert.equal((await getMedia('FixedId')).id, 'FixedId');
    assert.equal((await getMedia('FixedId')).id, 'FixedId');
    assert.equal(calls, 2);
    await assert.rejects(getMedia('MissingId'), (error: unknown) => error instanceof MediaError && error.kind === 'invalid' && error.status === 404);
  } finally { globalThis.fetch = oldFetch; }
});

test('429 and scoped 503 deadlines are available and existing cooldowns do not send requests', async () => {
  const oldFetch = globalThis.fetch;
  const originalNow = Date.now;
  let now = 100000;
  let calls = 0;
  Date.now = () => now;
  globalThis.fetch = (async input => {
    calls++;
    const url = String(input);
    if (url.includes('/search')) return new Response('', { status: 503, headers: { 'Retry-After': '10' } });
    if (url.endsWith('/GlobalRate')) return new Response('', { status: 429, headers: { 'Retry-After': '30' } });
    return ok(url.split('/').pop()!);
  }) as typeof fetch;
  try {
    await assert.rejects(searchMedia('retry search'), (e: unknown) => e instanceof MediaError && e.kind === 'service' && e.retryAt === 110000 && !e.blocked);
    await assert.rejects(searchMedia('other search'), (e: unknown) => e instanceof MediaError && e.blocked && e.retryAt === 110000);
    assert.equal((await getMedia('IndependentRetry')).id, 'IndependentRetry');
    await assert.rejects(getMedia('GlobalRate'), (e: unknown) => e instanceof MediaError && e.kind === 'rate' && e.retryAt === 130000);
    assert.equal((await getMedia('IndependentRetry')).id, 'IndependentRetry');
    await assert.rejects(getMedia('AfterRate'), (e: unknown) => e instanceof MediaError && e.blocked && e.retryAt === 130000);
    assert.equal(calls, 3);
    now = 130000;
    assert.equal((await getMedia('AfterRate')).id, 'AfterRate');
    assert.equal(calls, 4);
  } finally { globalThis.fetch = oldFetch; Date.now = originalNow; }
});
