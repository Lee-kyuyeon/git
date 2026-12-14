import test from 'node:test';
import assert from 'node:assert/strict';
import { getMedia, listMedia, searchMedia, mediaCooldown, MediaError } from '../src/media/exerciseDb.ts';
const item = (id: string, url = `https://static.exercisedb.dev/media/${id}.gif`) => new Response(JSON.stringify({ success: true, data: { exerciseId: id, name: 'example', gifUrl: url } }), { status: 200 });

test('validated metadata is deduplicated, expires after five minutes, and invalid data is never cached', async (t) => {
  let now = 1_000_000, calls = 0;
  t.mock.method(Date, 'now', () => now);
  const old = globalThis.fetch;
  try {
    globalThis.fetch = (async () => { calls++; return item('CacheId'); }) as typeof fetch;
    const values = await Promise.all(Array.from({ length: 10 }, () => getMedia('CacheId')));
    assert.equal(calls, 1); assert.equal(values[0]!.gifUrl, values[9]!.gifUrl);
    now += 299_999; await getMedia('CacheId'); assert.equal(calls, 1);
    now++; await getMedia('CacheId'); assert.equal(calls, 2);
    globalThis.fetch = (async () => { calls++; return calls === 3 ? item('InvalidUrl', 'https://attacker.invalid/media/a.gif') : item('InvalidUrl'); }) as typeof fetch;
    await assert.rejects(getMedia('InvalidUrl'), (error: unknown) => error instanceof MediaError && error.kind === 'invalid');
    assert.equal((await getMedia('InvalidUrl')).id, 'InvalidUrl'); assert.equal(calls, 4);
    globalThis.fetch = (async () => new Response('', { status: 404 })) as typeof fetch;
    await assert.rejects(getMedia('MissingId'), (error: unknown) => error instanceof MediaError && error.kind === 'invalid' && error.status === 404);
    await assert.rejects(getMedia('../bad'), (error: unknown) => error instanceof MediaError && error.kind === 'invalid');
  } finally { globalThis.fetch = old; }
});

test('service cooldowns are scope-specific and 429 cooldown cannot be shortened by concurrent responses', async (t) => {
  let now = 2_000_000; t.mock.method(Date, 'now', () => now); const old = globalThis.fetch;
  try {
    let calls = 0;
    globalThis.fetch = (async (url: string | URL | Request) => { calls++; const path = String(url); if (path.includes('/search?')) return new Response('', { status: 503, headers: { 'Retry-After': '20' } }); if (path.includes('?limit=')) return new Response(JSON.stringify({ success:true, data:[], meta:{ hasNextPage:false } }), {status:200}); return item('ScopeId'); }) as typeof fetch;
    await assert.rejects(searchMedia('blocked search'), (e: unknown) => e instanceof MediaError && e.kind === 'service' && e.retryAt === now + 20_000 && e.status === 503);
    await assert.rejects(searchMedia('another search'), (e: unknown) => e instanceof MediaError && e.kind === 'service');
    assert.deepEqual((await listMedia()).items, []); assert.equal((await getMedia('ScopeId')).id, 'ScopeId'); assert.equal(calls, 3);
    now += 21_000;
    globalThis.fetch = (async (url: string | URL | Request) => String(url).includes('/search?') ? new Response(JSON.stringify({success:true,data:[]}), {status:200}) : new Response('', {status:503,headers:{'Retry-After':'20'}})) as typeof fetch;
    await assert.rejects(listMedia('CursorA'), (e: unknown) => e instanceof MediaError && e.kind === 'service');
    await assert.rejects(listMedia('CursorB'), (e: unknown) => e instanceof MediaError && e.kind === 'service');
    await assert.rejects(getMedia('DetailA'), (e: unknown) => e instanceof MediaError && e.kind === 'service');
    await assert.rejects(getMedia('DetailB'), (e: unknown) => e instanceof MediaError && e.kind === 'service');
    assert.deepEqual(await searchMedia('search now clear'), []);
    now += 21_000;
    const releases: Array<(value: Response) => void> = [];
    globalThis.fetch = (() => new Promise<Response>((resolve) => { releases.push(resolve); })) as typeof fetch;
    const a = getMedia('RateA'), b = getMedia('RateB');
    assert.equal(releases.length, 2);
    releases[0]!(new Response('', { status:429, headers:{ 'Retry-After':'120' } }));
    await assert.rejects(a, (e: unknown) => e instanceof MediaError && e.retryAt === now + 120_000);
    releases[1]!(new Response('', { status:429, headers:{ 'Retry-After':'2' } }));
    await assert.rejects(b, (e: unknown) => e instanceof MediaError && e.retryAt === now + 120_000);
    assert.equal(mediaCooldown('detail')?.retryAt, now + 120_000);
    await assert.rejects(getMedia('RateC'), (e: unknown) => e instanceof MediaError && e.kind === 'rate' && e.status === 429);
    assert.equal(releases.length, 2);
  } finally { globalThis.fetch = old; }
});

test('a stalled API request aborts after ten seconds', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] }); const old = globalThis.fetch; let aborted = false;
  try {
    globalThis.fetch = ((_url: string | URL | Request, init?: RequestInit) => new Promise<Response>((_resolve, reject) => { init?.signal?.addEventListener('abort', () => { aborted = true; reject(new Error('aborted')); }); })) as typeof fetch;
    const call = getMedia('TimeoutId'); const failed = assert.rejects(call, (e: unknown) => e instanceof MediaError && e.kind === 'network');
    t.mock.timers.tick(9_999); assert.equal(aborted, false); t.mock.timers.tick(1); await failed; assert.equal(aborted, true);
  } finally { globalThis.fetch = old; }
});

test('the timeout remains active while the response body is loading', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] }); const old=globalThis.fetch; let aborted=false;
  try {
    globalThis.fetch=(async (_url:string|URL|Request, init?:RequestInit) => ({ok:true,status:200,json:()=>new Promise((_resolve,reject)=>init?.signal?.addEventListener('abort',()=>{aborted=true;reject(new Error('aborted'));}))}) as Response) as typeof fetch;
    const call=getMedia('BodyTimeout'); const failed=assert.rejects(call,(e:unknown)=>e instanceof MediaError && e.kind==='network');
    await Promise.resolve(); t.mock.timers.tick(10_000); await failed; assert.equal(aborted,true);
  } finally {globalThis.fetch=old;}
});

test('concurrent 503 responses cannot shorten a scoped cooldown and HTTP dates are honored', async (t) => {
  const now=4_000_000; t.mock.method(Date, 'now', () => now); const old=globalThis.fetch;
  try {
    const releases: Array<(response: Response) => void> = [];
    globalThis.fetch = (() => new Promise<Response>((resolve) => releases.push(resolve))) as typeof fetch;
    const a=getMedia('ServiceA'), b=getMedia('ServiceB');
    releases[0]!(new Response('',{status:503,headers:{'Retry-After':new Date(now+120_000).toUTCString()}}));
    await assert.rejects(a,(e:unknown)=>e instanceof MediaError && e.retryAt===now+120_000);
    releases[1]!(new Response('',{status:503,headers:{'Retry-After':'2'}}));
    await assert.rejects(b,(e:unknown)=>e instanceof MediaError && e.retryAt===now+120_000);
    assert.equal(mediaCooldown('detail')?.retryAt,now+120_000);
  } finally { globalThis.fetch=old; }
});

test('missing or invalid Retry-After falls back to 60 seconds', async (t) => {
  const now=5_000_000; t.mock.method(Date, 'now', () => now); const old=globalThis.fetch;
  try {
    globalThis.fetch=(async()=>new Response('',{status:429,headers:{'Retry-After':'not-a-date'}})) as typeof fetch;
    await assert.rejects(getMedia('FallbackWait'),(e:unknown)=>e instanceof MediaError && e.kind==='rate' && e.retryAt===now+60_000);
  } finally { globalThis.fetch=old; }
});

test('invalid list and search payloads are not stored as successful responses', async (t) => {
  t.mock.method(Date, 'now', () => 6_000_000); const old=globalThis.fetch; let calls=0;
  try {
    globalThis.fetch=(async (url:string|URL|Request)=>{calls++;const search=String(url).includes('/search?');return new Response(JSON.stringify({success:true,data: calls%2 ? {} : [],...(search?{}:{meta:{hasNextPage:false}})}),{status:200});}) as typeof fetch;
    await assert.rejects(listMedia('Validate1'),(e:unknown)=>e instanceof MediaError && e.kind==='invalid');
    assert.deepEqual((await listMedia('Validate1')).items,[]);
    await assert.rejects(searchMedia('validate invalid'),(e:unknown)=>e instanceof MediaError && e.kind==='invalid');
    assert.deepEqual(await searchMedia('validate invalid'),[]); assert.equal(calls,4);
  } finally { globalThis.fetch=old; }
});

test('the metadata cache retains at most 50 entries', async (t) => {
  t.mock.method(Date, 'now', () => 7_000_000); const old=globalThis.fetch; let calls=0;
  try {
    globalThis.fetch=(async (url:string|URL|Request)=>{calls++;return item(new URL(String(url)).pathname.split('/').at(-1)!);}) as typeof fetch;
    for(let i=0;i<51;i++) await getMedia(`Evict${i}`);
    assert.equal(calls,51); await getMedia('Evict0'); assert.equal(calls,52);
  } finally { globalThis.fetch=old; }
});
