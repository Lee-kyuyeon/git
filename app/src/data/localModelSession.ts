import { inspectModelStorage, type ModelStorage } from './modelAssets.ts';

/** Keep one model worker alive while navigating the app. Model files may still be
 * evicted by the browser; readiness is only asserted after this worker loads. */
export type ModelStatus = 'idle' | 'loading' | 'ready' | 'error';
export type ModelEvent = { type: string; status?: string; file?: string; progress?: number; index?: number; total?: number; requestId?: number; text?: unknown; phase?: string; reason?: 'storage' | 'network' | 'runtime' };
type ModelSnapshot = { status: ModelStatus; progress: string; storage: ModelStorage; reason?: ModelEvent['reason'] };
type WorkerLike = Pick<Worker, 'postMessage' | 'terminate' | 'onmessage' | 'onerror'>;
type Listener = (snapshot: ModelSnapshot, event?: ModelEvent) => void;

export function createLocalModelSession(makeWorker: () => WorkerLike, checkStorage: () => Promise<ModelStorage> = () => inspectModelStorage(typeof caches === 'undefined' ? undefined : caches)) {
  let worker: WorkerLike | undefined;
  let snapshot: ModelSnapshot = { status: 'idle', progress: '', storage: 'unknown' };
  const listeners = new Set<Listener>();
  const emit = (event?: ModelEvent) => { for (const listener of listeners) listener(snapshot, event); };
  const stop = () => { worker?.terminate(); worker = undefined; };
  let storageCheck = 0;
  const refreshStorage = async () => {
    const check = ++storageCheck;
    const storage = await checkStorage().catch(() => 'unavailable' as const);
    if (check !== storageCheck) return;
    snapshot = { ...snapshot, storage }; emit();
  };
  const load = () => {
    if (snapshot.status === 'loading' || snapshot.status === 'ready') return;
    stop();
    snapshot = { ...snapshot, status: 'loading', progress: '저장된 모델 파일을 확인하고 있어요.', reason: undefined }; emit();
    try {
      const next = makeWorker();
      worker = next;
      next.onmessage = (event: MessageEvent<ModelEvent>) => {
        if (worker !== next) return;
        const message = event.data;
        if (message.type === 'progress') {
          const pct = message.progress;
          snapshot = { ...snapshot, status: 'loading', progress: message.status === 'saving'
            ? `모델 파일 저장 중 ${message.index ?? ''}/${message.total ?? ''} · 큰 파일은 시간이 걸려요.`
            : typeof pct === 'number' && Number.isFinite(pct)
            ? pct >= 100 ? '파일 하나를 읽었어요 · 나머지 파일과 실행 준비를 확인하고 있어요.' : `저장된 모델 파일을 읽는 중 ${Math.max(0, Math.min(100, Math.round(pct)))}%`
            : '모델 파일을 확인하고 있어요.' };
        } else if (message.type === 'ready') { snapshot = { ...snapshot, status: 'ready', progress: '' }; void refreshStorage(); }
        else if (message.type === 'error' && (message.phase === 'load' || snapshot.status === 'loading')) {
          stop(); snapshot = { ...snapshot, status: 'error', progress: '', reason: message.reason ?? 'runtime' }; void refreshStorage();
        }
        emit(message);
      };
      next.onerror = () => { if (worker !== next) return; stop(); snapshot = { ...snapshot, status: 'error', progress: '', reason: 'runtime' }; emit({ type: 'error', phase: 'load', reason: 'runtime' }); void refreshStorage(); };
      next.postMessage({ type: 'load' });
    } catch { stop(); snapshot = { ...snapshot, status: 'error', progress: '', reason: 'runtime' }; emit({ type: 'error', phase: 'load', reason: 'runtime' }); }
  };
  return {
    getSnapshot: () => snapshot,
    subscribe: (listener: Listener) => { listeners.add(listener); listener(snapshot); return () => { listeners.delete(listener); }; },
    refreshStorage,
    load,
    // Only cancel a download in progress; an already prepared shared model is
    // kept for the separate chat coach.
    cancelLoad: () => { if (snapshot.status === 'loading') { stop(); snapshot = { ...snapshot, status: 'idle', progress: '' }; emit(); void refreshStorage(); } },
    post: (message: unknown) => { if (snapshot.status !== 'ready' || !worker) return false; worker.postMessage(message); return true; },
  };
}

export const localModelSession = createLocalModelSession(() => new Worker(new URL('../coach.worker.ts', import.meta.url), { type: 'module' }));
