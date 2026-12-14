import test from 'node:test';
import assert from 'node:assert/strict';
import { createMediaRetryManager, type MediaSnapshot } from '../src/media/mediaRetry.ts';
import { MediaError, type MediaItem } from '../src/media/exerciseDb.ts';
import { MEDIA_POLICY } from '../src/media/mediaPolicy.ts';
const media = (id: string): MediaItem => ({ id, name: id, gifUrl:`https://static.exercisedb.dev/media/${id}.gif`, equipment:[], muscles:[], secondary:[], instructions:[] });
class Clock {
  now = 1000; next = 1; timers = new Map<number, { at:number; fn:()=>void }>();
  set = ((fn: () => void, delay = 0) => { const id = this.next++; this.timers.set(id, { at:this.now + delay, fn }); return id; }) as unknown as typeof setTimeout;
  clear = ((id: number) => { this.timers.delete(id); }) as unknown as typeof clearTimeout;
  async tick(ms: number) { const end = this.now + ms; for (;;) { const first = [...this.timers].sort((a,b) => a[1].at - b[1].at)[0]; if (!first || first[1].at > end) break; this.now = first[1].at; this.timers.delete(first[0]); first[1].fn(); await flush(); } this.now = end; await flush(); }
}
const flush = async () => { for (let i=0; i<8; i++) await Promise.resolve(); };

test('network failures retry twice, keep history across offscreen re-entry, then require manual retry', async () => {
  const c = new Clock(); let calls = 0; const seen: MediaSnapshot[] = [];
  const m = createMediaRetryManager({ now:()=>c.now, setTimer:c.set, clearTimer:c.clear, cooldown:()=>undefined, load:async id => { calls++; if (calls <= 3) throw new MediaError('network'); return media(id); } });
  let stop = m.subscribe('Row1', s=>seen.push(s)); await flush(); assert.equal(calls,1); assert.equal(seen.at(-1)?.retryAt,c.now + 2000);
  stop(); assert.equal(c.timers.size,0); await c.tick(2500); assert.equal(calls,1);
  stop = m.subscribe('Row1', s=>seen.push(s)); await flush(); assert.equal(calls,2); assert.equal(seen.at(-1)?.retryAt,c.now+8000);
  stop(); await c.tick(8000); stop = m.subscribe('Row1',s=>seen.push(s)); await flush(); assert.equal(calls,3); assert.equal(seen.at(-1)?.retryAt,undefined);
  stop(); await c.tick(60000); stop = m.subscribe('Row1',s=>seen.push(s)); await flush(); assert.equal(calls,3);
  m.retry('Row1'); await flush(); assert.equal(calls,4); assert.equal(seen.at(-1)?.status,'ready'); stop();
});

test('image errors have a separate two-remount budget and ignore stale revisions', async () => {
  const c = new Clock(); let calls=0; let state!:MediaSnapshot;
  const m = createMediaRetryManager({ now:()=>c.now, setTimer:c.set, clearTimer:c.clear, cooldown:()=>undefined, load:async id=>{ calls++; return media(id); } });
  const stop = m.subscribe('Img1',s=>{state=s}); await flush(); const first=state.imageRevision;
  m.imageFailed('Img1',first); m.imageFailed('Img1',first); assert.equal(state.source,'image'); assert.equal(state.retryAt,c.now+2000);
  await c.tick(2000); const second=state.imageRevision; assert.notEqual(second,first); m.imageFailed('Img1',first); assert.equal(state.status,'ready');
  m.imageFailed('Img1',second); await c.tick(8000); const third=state.imageRevision; m.imageFailed('Img1',third); assert.equal(state.retryAt,undefined);
  await c.tick(30000); assert.equal(state.status,'retryable-error'); assert.equal(calls,1);
  m.retry('Img1'); assert.equal(state.status,'ready'); m.imageLoaded('Img1',state.imageRevision);
  m.imageFailed('Img1',state.imageRevision); assert.equal(state.retryAt,c.now+2000); stop();
});

test('expired metadata is refreshed on image recovery after re-entry', async () => {
  const c = new Clock(); let calls=0; let state!:MediaSnapshot;
  const m = createMediaRetryManager({ now:()=>c.now, setTimer:c.set, clearTimer:c.clear, cooldown:()=>undefined, load:async id=>{calls++;return media(id)} });
  let stop=m.subscribe('OldImg',s=>{state=s}); await flush(); m.imageFailed('OldImg',state.imageRevision); stop();
  await c.tick(MEDIA_POLICY.cacheTtlMs); stop=m.subscribe('OldImg',s=>{state=s}); await flush(); assert.equal(calls,2); assert.equal(state.status,'ready'); stop();
});

test('metadata reused from an older shared cache respects its original expiry', async () => {
  const c=new Clock(); let calls=0; let state!:MediaSnapshot;
  const expiry=c.now+1000;
  const m=createMediaRetryManager({now:()=>c.now,setTimer:c.set,clearTimer:c.clear,cooldown:()=>undefined,getExpiry:()=>expiry,load:async id=>{calls++;return media(id)}});
  const stop=m.subscribe('OldCache',s=>{state=s}); await flush(); m.imageFailed('OldCache',state.imageRevision);
  await c.tick(2000); assert.equal(calls,2); stop();
});

test('repeated server errors stop automatically and retain server limits for manual retry', async () => {
  const c=new Clock(); let calls=0, blockedUntil=0; let state!:MediaSnapshot;
  const block=()=>blockedUntil>c.now?{kind:'service' as const,status:503,retryAt:blockedUntil}:undefined;
  const m=createMediaRetryManager({now:()=>c.now,setTimer:c.set,clearTimer:c.clear,cooldown:block,load:async()=>{calls++;blockedUntil=c.now+5000;throw new MediaError('service',{status:503,retryAt:blockedUntil})}});
  const stop=m.subscribe('Service',s=>{state=s}); await flush();
  await c.tick(5000); await c.tick(5000); assert.equal(calls,3); assert.equal(state.status,'retryable-error');
  await c.tick(50000); assert.equal(calls,3);
  blockedUntil=c.now+5000; m.retry('Service'); assert.equal(calls,3); assert.equal(state.status,'cooldown');
  await c.tick(5000); assert.equal(calls,4); stop();
});

test('inactive permanent failures are bounded and can expire', async () => {
  const c=new Clock(); let calls=0;
  const m=createMediaRetryManager({now:()=>c.now,setTimer:c.set,clearTimer:c.clear,cooldown:()=>undefined,load:async()=>{calls++;throw new MediaError('invalid')}});
  for(let i=0;i<=MEDIA_POLICY.retryRecordMaxEntries;i++){const stop=m.subscribe(`Failure${i}`,()=>{}); await flush(); stop();}
  assert.equal(calls,MEDIA_POLICY.retryRecordMaxEntries+1);
  const stop=m.subscribe('Failure0',()=>{}); await flush(); assert.equal(calls,MEDIA_POLICY.retryRecordMaxEntries+2); stop();
});

test('offline waits, resumes only while subscribed, and manual retry cannot bypass server cooldown', async () => {
  const c=new Clock(); let calls=0, blockedUntil=0; let state!:MediaSnapshot;
  const m=createMediaRetryManager({now:()=>c.now,setTimer:c.set,clearTimer:c.clear,online:false,cooldown:()=>blockedUntil>c.now?{kind:'rate',status:429,retryAt:blockedUntil}:undefined,load:async id=>{calls++;return media(id)}});
  const stop=m.subscribe('Offline',s=>{state=s}); await flush(); assert.equal(calls,0);
  blockedUntil=c.now+10000; m.setOnline(true); assert.equal(state.status,'cooldown'); m.retry('Offline'); assert.equal(calls,0);
  m.setOnline(false); assert.equal(c.timers.size,0); await c.tick(12000); assert.equal(calls,0);
  m.setOnline(true); await flush(); assert.equal(calls,1); assert.equal(state.status,'ready'); stop();
});

test('strict-mode resubscription shares in-flight work and detail wins the next slot', async () => {
  const c=new Clock(); const started:string[]=[]; const resolve=new Map<string,(m:MediaItem)=>void>();
  const m=createMediaRetryManager({now:()=>c.now,setTimer:c.set,clearTimer:c.clear,cooldown:()=>undefined,load:id=>{started.push(id);return new Promise(r=>resolve.set(id,r))}});
  const stop=m.subscribe('A',()=>{}); stop(); const stopAgain=m.subscribe('A',()=>{});
  for(const id of ['B','C','D'])m.subscribe(id,()=>{});
  const cancel=m.subscribe('Queued',()=>{}); m.subscribe('Detail',()=>{},'detail'); cancel();
  assert.deepEqual(started,['A','B','C','D']); resolve.get('A')!(media('A')); await flush();
  assert.deepEqual(started,['A','B','C','D','Detail']); assert.equal(started.filter(x=>x==='A').length,1); stopAgain();
});

test('invalid errors are permanent until bounded record expiry', async () => {
  const c=new Clock(); let calls=0;let state!:MediaSnapshot;
  const m=createMediaRetryManager({now:()=>c.now,setTimer:c.set,clearTimer:c.clear,cooldown:()=>undefined,load:async()=>{calls++;throw new MediaError('invalid',{status:404})}});
  let stop=m.subscribe('Gone',s=>{state=s}); await flush(); assert.equal(state.status,'permanent-error'); m.retry('Gone'); await c.tick(10000); assert.equal(calls,1);
  stop(); await c.tick(MEDIA_POLICY.retryRecordTtlMs); stop=m.subscribe('Gone',s=>{state=s}); await flush(); assert.equal(calls,2); stop();
});
