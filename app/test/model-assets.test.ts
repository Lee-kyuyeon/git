import test from 'node:test';
import assert from 'node:assert/strict';
import { ensureModelAssets, inspectModelStorage, MODEL_FILES } from '../src/data/modelAssets.ts';

function mockStorage() {
  const entries = new Map<string, Response>();
  let fail = false;
  const cache = { match: async (url: string) => entries.get(url)?.clone(), put: async (url: string, response: Response) => { if (fail) throw new Error('quota'); entries.set(url, response.clone()); } };
  return { entries, storage: { open: async () => cache } as unknown as CacheStorage, setFail: (value: boolean) => { fail = value; } };
}
test('download streams into cache, verifies every file and reuses it after restart', async () => {
  const mock = mockStorage();
  let requests = 0;
  const fetcher = (async () => { requests++; return new Response('asset'); }) as typeof fetch;
  assert.equal(await inspectModelStorage(mock.storage), 'missing');
  await ensureModelAssets(mock.storage, fetcher, () => {});
  assert.equal(requests, MODEL_FILES.length);
  assert.equal(await inspectModelStorage(mock.storage), 'available');
  await ensureModelAssets(mock.storage, fetcher, () => {});
  assert.equal(requests, MODEL_FILES.length);
});
test('a failed save is reported and a retry only fetches missing files', async () => {
  const mock = mockStorage();
  let requests = 0;
  const fetcher = (async () => { requests++; if (requests === 2) mock.setFail(true); return new Response('asset'); }) as typeof fetch;
  await assert.rejects(ensureModelAssets(mock.storage, fetcher, () => {}), /storage write failed/);
  assert.equal(await inspectModelStorage(mock.storage), 'missing');
  mock.setFail(false);
  await ensureModelAssets(mock.storage, fetcher, () => {});
  assert.equal(requests, MODEL_FILES.length + 1);
  assert.equal(await inspectModelStorage(mock.storage), 'available');
});
test('unavailable storage or failed network cannot report a saved model', async () => {
  assert.equal(await inspectModelStorage(undefined), 'unavailable');
  await assert.rejects(ensureModelAssets(undefined, fetch, () => {}), /storage unavailable/);
  const mock = mockStorage();
  await assert.rejects(ensureModelAssets(mock.storage, (async () => new Response('', { status: 503 })) as typeof fetch, () => {}), /network/);
  assert.equal(await inspectModelStorage(mock.storage), 'missing');
});
