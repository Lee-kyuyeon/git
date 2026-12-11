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
  assert.ok(EXERCISES.length >= 130);
  assert.equal(reviewStatus('db_pullover'), 'mismatch');
  assert.equal(reviewStatus('side_plank'), 'mismatch');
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

test('pec deck uses the reviewed seated fly animation', async () => {
  const { reviewFinding } = await import('../src/media/reviewFindings.ts');
  assert.equal(mediaIdFor('pec_deck'), 'v3xmPAR');
  assert.equal(reviewFinding('pec_deck', 'v3xmPAR')?.outcome, 'matched');
  assert.equal(reviewFinding('pec_deck', 'other'), undefined);
});

test('parallel dip uses the visually reviewed parallel bar animation', async () => {
  const { reviewFinding } = await import('../src/media/reviewFindings.ts');
  assert.equal(mediaIdFor('parallel_dip'), 'X6C6i5Y');
  assert.match(reviewFinding('parallel_dip', 'X6C6i5Y')!.observation, /평행봉/);
});

test('review notes describe the reviewed candidate, not a user replacement', async () => {
  const { reviewFinding } = await import('../src/media/reviewFindings.ts');
  assert.equal(reviewFinding('chest_supported_row', mediaIdFor('chest_supported_row'))?.candidateId, '7vG5o25');
  assert.equal(reviewFinding('concentration_curl', mediaIdFor('concentration_curl'))?.candidateId, 'gvsWLQw');
  assert.equal(reviewFinding('reverse_wrist_curl', mediaIdFor('reverse_wrist_curl'))?.candidateId, '3tAXPQ6');
  assert.equal(reviewFinding('band_lat_pulldown', mediaIdFor('band_lat_pulldown'))?.candidateId, '4LoWllp');
  assert.equal(reviewFinding('db_pullover', mediaIdFor('db_pullover'))?.candidateId, '9XjtHvS');
  assert.equal(reviewFinding('wrist_curl', mediaIdFor('wrist_curl'))?.candidateId, 'D1xYJAU');
  assert.equal(reviewFinding('rope_pushdown', mediaIdFor('rope_pushdown'))?.candidateId, 'dU605di');
  assert.equal(reviewFinding('wood_chop', mediaIdFor('wood_chop'))?.candidateId, 'fhZQPlV');
  assert.equal(reviewFinding('low_cable_fly', mediaIdFor('low_cable_fly'))?.candidateId, 'FVmZVhk');
  assert.equal(reviewFinding('rope_hammer_curl', mediaIdFor('rope_hammer_curl'))?.candidateId, 'HPlPoQA');
  assert.equal(reviewFinding('cable_rear_delt_fly', mediaIdFor('cable_rear_delt_fly'))?.candidateId, 'P5p0j8B');
  assert.equal(reviewFinding('farmer_carry', mediaIdFor('farmer_carry'))?.candidateId, 'qPEzJjA');
  assert.equal(reviewFinding('cable_crunch', mediaIdFor('cable_crunch'))?.candidateId, 'WW95auq');
  assert.equal(reviewFinding('chin_up')?.outcome, 'uncertain');
  assert.equal(reviewFinding('cable_lateral_raise', mediaIdFor('cable_lateral_raise'))?.candidateId, 'wEulIzp');
  assert.equal(reviewFinding('single_leg_rdl')?.outcome, 'mismatch');
  assert.equal(reviewFinding('cable_kickback', mediaIdFor('cable_kickback'))?.candidateId, 'Kpajagk');
  assert.equal(reviewFinding('dead_bug')?.outcome, 'mismatch');
  assert.equal(reviewFinding('side_plank')?.outcome, 'mismatch');
  assert.equal(reviewFinding('single_leg_bridge')?.outcome, 'mismatch');
  assert.equal(reviewFinding('single_arm_pulldown')?.outcome, 'mismatch');
  assert.equal(reviewFinding('single_arm_cable_row')?.outcome, 'mismatch');
  assert.equal(mediaIdFor('single_arm_cable_row'), undefined);
  assert.equal(mediaIdFor('single_arm_pulldown'), undefined);
  assert.equal(mediaIdFor('side_plank'), undefined);
  assert.equal(mediaIdFor('single_leg_bridge'), undefined);
  assert.equal(mediaIdFor('dead_bug'), undefined);
  assert.equal(mediaIdFor('single_leg_rdl'), undefined);
  assert.equal(mediaIdFor('chin_up'), undefined);
  assert.equal(reviewFinding('chest_supported_row', 'Other123'), undefined);
  assert.equal(reviewFinding('front_squat')?.outcome, 'mismatch');
  assert.equal(reviewFinding('lat_pulldown', mediaIdFor('lat_pulldown'))?.candidateId, 'RVwzP10');
  assert.ok(reviewFinding('lat_pulldown', mediaIdFor('lat_pulldown'))?.displayNote);
  assert.equal(reviewFinding('seated_leg_curl', mediaIdFor('seated_leg_curl'))?.candidateId, 'Zg3XY7P');
  assert.equal(reviewFinding('band_curl', mediaIdFor('band_curl'))?.candidateId, '3omWx6P');
  assert.equal(reviewFinding('smith_squat', mediaIdFor('smith_squat'))?.candidateId, 'jFtipLl');
  assert.equal(reviewFinding('smith_bench_press', mediaIdFor('smith_bench_press'))?.candidateId, 'trqKQv2');
  assert.equal(reviewFinding('machine_seated_row', mediaIdFor('machine_seated_row'))?.candidateId, '7I6LNUG');
  assert.equal(reviewFinding('machine_lateral_raise', mediaIdFor('machine_lateral_raise'))?.candidateId, 'dRTfGZT');
  assert.equal(reviewFinding('machine_preacher_curl', mediaIdFor('machine_preacher_curl'))?.candidateId, 'b6hQYMb');
  assert.equal(reviewFinding('machine_crunch', mediaIdFor('machine_crunch'))?.candidateId, 'Wgaz7pm');
  assert.equal(reviewFinding('assisted_dip', mediaIdFor('assisted_dip'))?.candidateId, 'J60bN17');
  assert.equal(mediaIdFor('machine_incline_press'), undefined);
  assert.equal(mediaIdFor('assisted_pull_up'), 'kiJ4Z2K');
  assert.equal(reviewFinding('db_kickback', mediaIdFor('db_kickback'))?.candidateId, 'UmpPAAe');
  assert.equal(reviewFinding('crunch')?.candidateId, 'TFqbd8t');
  assert.equal(reviewFinding('crunch')?.outcome, 'uncertain');
  assert.equal(mediaIdFor('crunch'), undefined);
  assert.equal(reviewFinding('db_row', mediaIdFor('db_row'))?.candidateId, 'C0MA9bC');
  assert.equal(reviewFinding('incline_db_press', mediaIdFor('incline_db_press'))?.candidateId, 'ns0SIbU');
  assert.ok(reviewFinding('incline_db_press', mediaIdFor('incline_db_press'))?.displayNote);
  assert.equal(reviewFinding('front_squat')?.guideCheck, 'pending');
});
