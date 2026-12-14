import { getMedia, getMediaCacheExpiry, mediaCooldown, MediaError, type MediaItem } from './exerciseDb.ts';
import { MEDIA_POLICY } from './mediaPolicy.ts';
import { mediaMetric } from './mediaDebug.ts';

export type MediaStatus = 'idle' | 'loading' | 'ready' | 'cooldown' | 'retryable-error' | 'permanent-error';
export interface MediaSnapshot { id: string; status: MediaStatus; media?: MediaItem; source?: 'api' | 'image'; retryAt?: number; imageRevision: number }
type Listener = (state: MediaSnapshot) => void;
type RecordState = MediaSnapshot & { listeners: Map<symbol, { notify: Listener; priority: number }>; apiFailures: number; imageFailures: number; mediaUntil: number; touched: number; timer?: ReturnType<typeof setTimeout>; queued: boolean; inFlight: boolean; sequence: number };
type Options = { now?: () => number; setTimer?: typeof setTimeout; clearTimer?: typeof clearTimeout; load?: (id: string) => Promise<MediaItem>; getExpiry?: (id: string) => number | undefined; cooldown?: typeof mediaCooldown; online?: boolean };

/** One retry state per media ID, shared by every visible consumer. */
export function createMediaRetryManager(options: Options = {}) {
  const now = options.now ?? Date.now;
  const setTimer = options.setTimer ?? setTimeout;
  const clearTimer = options.clearTimer ?? clearTimeout;
  const load = options.load ?? getMedia;
  const getExpiry = options.getExpiry ?? getMediaCacheExpiry;
  const cooldown = options.cooldown ?? mediaCooldown;
  const records = new Map<string, RecordState>();
  let online = options.online ?? (typeof navigator === 'undefined' || navigator.onLine !== false);
  let running = 0, sequence = 0;
  const snapshot = (r: RecordState): MediaSnapshot => ({ id: r.id, status: r.status, media: r.media, source: r.source, retryAt: r.retryAt, imageRevision: r.imageRevision });
  const emit = (r: RecordState) => { r.touched = now(); const value = snapshot(r); for (const { notify } of r.listeners.values()) notify(value); };
  const clear = (r: RecordState) => { if (r.timer !== undefined) clearTimer(r.timer); r.timer = undefined; };
  // Successful offscreen metadata remains in the bounded API cache, not a second unbounded cache.
  const releaseMedia = (r: RecordState) => { if (!r.listeners.size && r.status === 'ready' && r.imageFailures === 0) { r.media = undefined; r.mediaUntil = 0; r.status = 'idle'; } };
  const prune = () => {
    const inactive = [...records.values()].filter((r) => !r.listeners.size && !r.inFlight).sort((a,b) => a.touched - b.touched);
    for (const r of inactive) if (now() - r.touched >= MEDIA_POLICY.retryRecordTtlMs) { clear(r); records.delete(r.id); }
    const remaining = inactive.filter((r) => records.has(r.id));
    while (remaining.length > MEDIA_POLICY.retryRecordMaxEntries) { const r = remaining.shift()!; clear(r); records.delete(r.id); }
  };
  const get = (id: string) => {
    prune(); let r = records.get(id);
    if (!r) { r = { id, status: 'idle', imageRevision: 0, listeners: new Map(), apiFailures: 0, imageFailures: 0, mediaUntil: 0, touched: now(), queued: false, inFlight: false, sequence: ++sequence }; records.set(id, r); }
    return r;
  };
  const schedule = (r: RecordState) => {
    clear(r);
    if (!online || !r.listeners.size || r.retryAt === undefined) return;
    const delay = Math.min(MEDIA_POLICY.maxTimerDelayMs, Math.max(0, r.retryAt - now()));
    r.timer = setTimer(() => { r.timer = undefined; resume(r); }, delay);
  };
  const enqueue = (r: RecordState) => {
    if (!online || !r.listeners.size || r.inFlight || r.queued) return;
    r.queued = true; r.sequence = ++sequence; r.status = 'loading'; r.retryAt = undefined; emit(r); pump();
  };
  const fail = (r: RecordState, reason: unknown) => {
    const error = reason instanceof MediaError ? reason : new MediaError('network');
    r.source = 'api'; r.apiFailures++;
    if (error.kind === 'invalid') { r.status = 'permanent-error'; r.retryAt = undefined; }
    else {
      const auto = r.apiFailures <= MEDIA_POLICY.retryDelaysMs.length;
      r.status = auto && (error.kind === 'rate' || error.kind === 'service') ? 'cooldown' : 'retryable-error';
      r.retryAt = auto ? (error.retryAt ?? now() + MEDIA_POLICY.retryDelaysMs[r.apiFailures - 1]!) : undefined;
    }
    emit(r); schedule(r);
  };
  const start = (r: RecordState) => {
    r.queued = false; r.inFlight = true; running++; r.status = 'loading'; r.retryAt = undefined; emit(r);
    void load(r.id).then((media) => {
      if (records.get(r.id) !== r) return;
      r.media = media; r.mediaUntil = getExpiry(r.id) ?? now() + MEDIA_POLICY.cacheTtlMs; r.apiFailures = 0; r.status = 'ready'; r.source = undefined; r.retryAt = undefined; r.imageRevision++; emit(r); releaseMedia(r);
    }, (error) => { if (records.get(r.id) === r) fail(r, error); }).finally(() => { r.inFlight = false; running--; pump(); prune(); });
  };
  const priority = (r: RecordState) => Math.min(...[...r.listeners.values()].map((x) => x.priority));
  function pump() {
    if (!online) return;
    while (running < MEDIA_POLICY.maxConcurrentLoads) {
      const r = [...records.values()].filter((x) => x.queued && x.listeners.size).sort((a,b) => priority(a) - priority(b) || a.sequence - b.sequence)[0];
      if (!r) break;
      const block = cooldown('detail');
      if (block) { r.queued = false; r.status = 'cooldown'; r.source = 'api'; r.retryAt = Math.max(r.retryAt ?? 0, block.retryAt); mediaMetric('serverBlocks'); emit(r); schedule(r); continue; }
      start(r);
    }
  }
  function resume(r: RecordState) {
    if (!online || !r.listeners.size || r.inFlight || r.queued) return;
    if (r.retryAt !== undefined && now() < r.retryAt) { schedule(r); return; }
    if (r.status === 'permanent-error') return;
    if (r.status === 'ready') return;
    if ((r.status === 'retryable-error' || r.status === 'cooldown') && r.retryAt === undefined) return;
    const retry = r.status !== 'idle';
    if (retry) mediaMetric('retries');
    if (r.source === 'image' && r.media && now() < r.mediaUntil) {
      r.status = 'ready'; r.retryAt = undefined; r.imageRevision++; emit(r); return;
    }
    enqueue(r);
  }
  return {
    subscribe(id: string, notify: Listener, priority: 'detail' | 'list' = 'list') {
      const r = get(id); const token = Symbol(); r.listeners.set(token, { notify, priority: priority === 'detail' ? 0 : 1 }); notify(snapshot(r)); resume(r);
      return () => { r.listeners.delete(token); if (!r.listeners.size) { clear(r); r.queued = false; releaseMedia(r); } r.touched = now(); prune(); };
    },
    imageFailed(id: string, revision: number) {
      const r = records.get(id); if (!r || r.status !== 'ready' || revision !== r.imageRevision || !r.listeners.size) return false;
      mediaMetric('imageFailures'); r.imageFailures++; r.source = 'image'; r.status = 'retryable-error';
      r.retryAt = r.imageFailures <= MEDIA_POLICY.retryDelaysMs.length ? now() + MEDIA_POLICY.retryDelaysMs[r.imageFailures - 1]! : undefined;
      emit(r); schedule(r); return true;
    },
    imageLoaded(id: string, revision: number) {
      const r = records.get(id); if (!r || r.status !== 'ready' || revision !== r.imageRevision || !r.listeners.size) return false;
      r.imageFailures = 0; r.source = undefined; r.retryAt = undefined;
      return true;
    },
    retry(id: string) {
      const r = records.get(id); if (!r || !r.listeners.size || r.status === 'permanent-error' || r.inFlight || r.queued) return;
      r.apiFailures = 0; r.imageFailures = 0;
      const block = cooldown('detail');
      if (block) { r.status = 'cooldown'; r.source = 'api'; r.retryAt = block.retryAt; mediaMetric('serverBlocks'); emit(r); schedule(r); return; }
      r.retryAt = now(); r.status = 'retryable-error'; resume(r);
    },
    setOnline(value: boolean) {
      if (online === value) return;
      online = value;
      for (const r of records.values()) { if (!value) { clear(r); r.queued = false; if (r.status === 'loading' && !r.inFlight) { r.status = 'idle'; emit(r); } } else if (r.listeners.size) resume(r); }
      if (value) pump();
    },
  };
}
export const mediaRetryManager = createMediaRetryManager();
