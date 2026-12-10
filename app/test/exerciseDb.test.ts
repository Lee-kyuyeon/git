import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getMedia, searchMedia, listMedia, mediaIdFor, DEFAULT_MEDIA_MAP } from '../src/media/exerciseDb.ts';

test('validates metadata, deduplicates calls and sends no credentials', async () => {
  let calls = 0;
  globalThis.fetch = (async (input: string | URL | Request, options?: RequestInit) => {
    calls++; assert.match(String(input), /\/exercises\/Test123$/); assert.equal(options?.credentials, 'omit');
    return new Response(JSON.stringify({success:true,data:{exerciseId:'Test123',name:'example',gifUrl:'https://static.exercisedb.dev/media/Test123.gif',equipments:['barbell'],targetMuscles:['pectorals']}}), {status:200});
  }) as typeof fetch;
  const [a,b] = await Promise.all([getMedia('Test123'),getMedia('Test123')]);
  assert.equal(a.gifUrl,b.gifUrl); assert.equal(calls,1);
  await getMedia('Test123'); assert.equal(calls,1);
  assert.equal(mediaIdFor('bb_bench_press'), 'EIeI8Vf');
  assert.equal(mediaIdFor('bb_bench_press', {bb_bench_press:null}), undefined);
  await assert.rejects(getMedia('../bad'));
});
test('catalogue pagination requests only one page at a time', async () => {
  const urls: string[] = [];
  globalThis.fetch = (async (input: string | URL | Request) => {
    const url = String(input); urls.push(url);
    return new Response(JSON.stringify({success:true,meta:{total:1500,hasNextPage:urls.length === 1,nextCursor:'Next123'},data:[{exerciseId:urls.length === 1 ? 'First01' : 'Next123',name:'example'}]}),{status:200});
  }) as typeof fetch;
  const first = await listMedia(); assert.equal(first.total,1500); assert.equal(first.nextCursor,'Next123');
  const second = await listMedia(first.nextCursor); assert.equal(second.nextCursor,undefined);
  assert.equal(urls.length,2); assert.match(urls[1]!,/after=Next123/);
  await assert.rejects(listMedia('../bad'));
});
test('rejects untrusted URLs and handles offline and rate limits', async () => {
  globalThis.fetch = (async () => new Response(JSON.stringify({success:true,data:{exerciseId:'Bad123',name:'wrong',gifUrl:'https://attacker.invalid/a.gif'}}),{status:200})) as typeof fetch;
  await assert.rejects(getMedia('Bad123'));
  globalThis.fetch = (async () => { throw new Error('offline'); }) as typeof fetch;
  await assert.rejects(searchMedia('test offline'));
  let serviceCalls = 0;
  globalThis.fetch = (async () => { serviceCalls++; return new Response('',{status:503,headers:{'Retry-After':'60'}}); }) as typeof fetch;
  await assert.rejects(searchMedia('test service'), /service/);
  await assert.rejects(searchMedia('different search'), /service/);
  assert.equal(serviceCalls, 1);
  globalThis.fetch = (async () => new Response(JSON.stringify({success:true,data:{exerciseId:'Independent',name:'example',gifUrl:'https://static.exercisedb.dev/media/Independent.gif'}}), {status:200})) as typeof fetch;
  assert.equal((await getMedia('Independent')).id, 'Independent');
  globalThis.fetch = (async () => new Response('',{status:429,headers:{'Retry-After':'1'}})) as typeof fetch;
  await assert.rejects(getMedia('Throttle123'), /rate/);
  await assert.rejects(getMedia('Later123'), /rate/);
});

test('matching evidence detects differing equipment while remaining advisory', async () => {
  const { matchEvidence } = await import('../src/media/matchEvidence.ts');
  const { EXERCISES } = await import('../../core/src/index.ts');
  const ex = EXERCISES.find((e) => e.id === 'bb_bench_press')!;
  const item = { id:'sample', name:'barbell bench press', gifUrl:'https://static.exercisedb.dev/media/Test123.gif', equipment:['barbell'], muscles:['pectorals'], secondary:[], instructions:[] };
  assert.deepEqual(matchEvidence(ex,item), {name:true,equipment:'match',muscles:'match'});
  assert.equal(matchEvidence(ex,{...item,equipment:['dumbbell']}).equipment, 'different');
});


test('default mappings are unique and refer to existing exercises', async () => {
  const { EXERCISES } = await import('../../core/src/index.ts');
  const ids = new Set(EXERCISES.map((e) => e.id));
  assert.equal(new Set(Object.values(DEFAULT_MEDIA_MAP)).size, Object.keys(DEFAULT_MEDIA_MAP).length);
  for (const id of Object.keys(DEFAULT_MEDIA_MAP)) assert.ok(ids.has(id), id);
});

test('review states cover all local exercises without changing personal overrides', async () => {
  const { EXERCISES } = await import('../../core/src/index.ts');
  const { reviewStatus } = await import('../src/media/reviewStatus.ts');
  assert.equal(EXERCISES.length, 124);
  assert.equal(reviewStatus('db_pullover'), 'mismatch');
  assert.equal(reviewStatus('side_plank'), 'service');
  assert.equal(reviewStatus('unknown_exercise_for_test'), 'unchecked');
  assert.equal(mediaIdFor('bb_bench_press', {bb_bench_press:'CustomId'}), 'CustomId');
  assert.equal(mediaIdFor('bb_bench_press', {bb_bench_press:null}), undefined);
});

test('newly reviewed mappings use the verified exercise IDs', () => {
  assert.deepEqual(
    ['straight_arm_pulldown','incline_db_curl','cable_curl','overhead_cable_ext','close_grip_push_up','triceps_pushdown'].map((id) => mediaIdFor(id)),
    ['x69MAlq','ae9UoXQ','G08RZcQ','2IxROQ1','x6KpKpq','3ZflifB'],
  );
});

test('the confirmed leg press mapping uses the reviewed sled exercise', () => {
  assert.equal(mediaIdFor('leg_press'), '10Z2DXU');
});
