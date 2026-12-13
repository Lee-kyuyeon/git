import { getMedia, MediaError, type MediaItem } from './exerciseDb.ts';

export type PreviewKind = 'network' | 'rate' | 'service' | 'invalid' | 'image';
export interface PreviewFailure {
  attempts: number;
  retryAt: number | null;
  exhausted: boolean;
}
export const PREVIEW_COOLDOWN = 5 * 60_000;
const MAX_HISTORY = 256;
const HISTORY_TTL = 30 * 60_000;

/** Count actual failures, not calls rejected by an existing API cooldown. */
export function nextPreviewFailure(
  prior: PreviewFailure | undefined, kind: PreviewKind, now: number,
  serverRetryAt = 0, blocked = false,
): PreviewFailure {
  const previousAttempts = prior?.attempts ?? 0;
  if (blocked) return {
    attempts: previousAttempts,
    retryAt: Math.max(now + 1000, serverRetryAt, prior?.retryAt ?? 0),
    exhausted: prior?.exhausted ?? false,
  };
  const attempts = previousAttempts + 1;
  if (kind === 'invalid') return { attempts, retryAt: null, exhausted: true };
  const delays = kind === 'image' ? [5000, 15000] : [2000, 5000, 15000];
  const exhausted = attempts > delays.length;
  return {
    attempts,
    retryAt: Math.max(now + (exhausted ? PREVIEW_COOLDOWN : delays[attempts - 1]!), serverRetryAt),
    exhausted,
  };
}

type Stage = 'api' | 'image';
const history = new Map<string, { failure: PreviewFailure; updated: number }>();
const keyFor = (stage: Stage, key: string) => stage + ':' + key;

export function previewFailure(stage: Stage, key: string, reentered = false): PreviewFailure | undefined {
  const cacheKey = keyFor(stage, key);
  const entry = history.get(cacheKey);
  if (!entry) return undefined;
  const now = Date.now();
  const { failure } = entry;
  if (
    (reentered && failure.exhausted && failure.retryAt !== null && failure.retryAt <= now) ||
    (now - entry.updated >= HISTORY_TTL && (failure.retryAt === null || failure.retryAt <= now))
  ) {
    history.delete(cacheKey);
    return undefined;
  }
  return failure;
}

export function clearPreviewFailure(stage: Stage, key: string): void {
  history.delete(keyFor(stage, key));
}

export function recordPreviewFailure(stage: Stage, key: string, error?: unknown): PreviewFailure {
  const now = Date.now();
  const prior = previewFailure(stage, key);
  // Multiple mounted copies of the same failed image count as one attempt.
  if (stage === 'image' && prior && (prior.retryAt === null || prior.retryAt > now)) return prior;
  const kind = stage === 'image' ? 'image' : error instanceof MediaError ? error.kind : 'network';
  const failure = nextPreviewFailure(
    prior, kind, now,
    error instanceof MediaError ? error.retryAt : undefined,
    error instanceof MediaError && error.blocked,
  );
  const cacheKey = keyFor(stage, key);
  history.delete(cacheKey);
  history.set(cacheKey, { failure, updated: now });
  while (history.size > MAX_HISTORY) history.delete(history.keys().next().value!);
  return failure;
}

export type PreviewMedia = Pick<MediaItem, 'id' | 'gifUrl'>;
interface Job {
  id: string;
  promise: Promise<PreviewMedia | undefined>;
  resolve: (value: PreviewMedia | undefined) => void;
  reject: (error: unknown) => void;
  subscribers: number;
  started: boolean;
}
const jobs = new Map<string, Job>();
let running = 0;
const MAX_PREVIEW_REQUESTS = 3;

function pump(): void {
  if (running >= MAX_PREVIEW_REQUESTS) return;
  for (const job of jobs.values()) {
    if (running >= MAX_PREVIEW_REQUESTS) break;
    if (job.started || job.subscribers === 0) continue;
    job.started = true;
    running++;
    void getMedia(job.id).then(item => {
      clearPreviewFailure('api', job.id);
      job.resolve({ id: item.id, gifUrl: item.gifUrl });
    }, error => {
      recordPreviewFailure('api', job.id, error);
      job.reject(error);
    }).finally(() => {
      running--;
      jobs.delete(job.id);
      pump();
    });
  }
}

/** Only previews use this queue; getMedia's existing cache/pending map stays shared. */
export function subscribePreviewMedia(id: string): { promise: Promise<PreviewMedia | undefined>; cancel: () => void } {
  let job = jobs.get(id);
  if (!job) {
    let resolve!: Job['resolve'];
    let reject!: Job['reject'];
    const promise = new Promise<PreviewMedia | undefined>((res, rej) => { resolve = res; reject = rej; });
    job = { id, promise, resolve, reject, subscribers: 0, started: false };
    jobs.set(id, job);
  }
  const current = job;
  current.subscribers++;
  pump();
  let cancelled = false;
  return {
    promise: current.promise,
    cancel() {
      if (cancelled) return;
      cancelled = true;
      current.subscribers--;
      if (!current.started && current.subscribers === 0) {
        jobs.delete(id);
        current.resolve(undefined);
      }
    },
  };
}
