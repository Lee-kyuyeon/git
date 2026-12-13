/** Keep one model worker alive while navigating the app. Model files may still be
 * evicted by the browser; readiness is only asserted after this worker loads. */
export type ModelStatus = 'idle' | 'loading' | 'ready' | 'error';
export type ModelEvent = { type: string; status?: string; file?: string; progress?: number; requestId?: number; text?: unknown; phase?: string };
type ModelSnapshot = { status: ModelStatus; progress: string };
type WorkerLike = Pick<Worker, 'postMessage' | 'terminate' | 'onmessage' | 'onerror'>;
type Listener = (snapshot: ModelSnapshot, event?: ModelEvent) => void;

export function createLocalModelSession(makeWorker: () => WorkerLike) {
  let worker: WorkerLike | undefined;
  let snapshot: ModelSnapshot = { status: 'idle', progress: '' };
  const listeners = new Set<Listener>();
  const emit = (event?: ModelEvent) => { for (const listener of listeners) listener(snapshot, event); };
  const stop = () => { worker?.terminate(); worker = undefined; };
  const load = () => {
    if (snapshot.status === 'loading' || snapshot.status === 'ready') return;
    stop();
    snapshot = { status: 'loading', progress: '모델 파일을 확인하고 있어요.' }; emit();
    try {
      const next = makeWorker();
      worker = next;
      next.onmessage = (event: MessageEvent<ModelEvent>) => {
        if (worker !== next) return;
        const message = event.data;
        if (message.type === 'progress') {
          const pct = message.progress;
          snapshot = { status: 'loading', progress: typeof pct === 'number' && Number.isFinite(pct)
            ? pct >= 100 ? '파일 확인 완료 · 모델 실행을 준비하고 있어요.' : `모델 파일 준비 중 ${Math.max(0, Math.round(pct))}%`
            : '모델 파일을 확인하고 있어요.' };
        } else if (message.type === 'ready') snapshot = { status: 'ready', progress: '' };
        else if (message.type === 'error' && (message.phase === 'load' || snapshot.status === 'loading')) {
          stop(); snapshot = { status: 'error', progress: '' };
        }
        emit(message);
      };
      next.onerror = () => { if (worker !== next) return; stop(); snapshot = { status: 'error', progress: '' }; emit({ type: 'error', phase: 'load' }); };
      next.postMessage({ type: 'load' });
    } catch { stop(); snapshot = { status: 'error', progress: '' }; emit({ type: 'error', phase: 'load' }); }
  };
  return {
    getSnapshot: () => snapshot,
    subscribe: (listener: Listener) => { listeners.add(listener); listener(snapshot); return () => { listeners.delete(listener); }; },
    load,
    // Only cancel a download in progress; an already prepared shared model is
    // kept for the separate chat coach.
    cancelLoad: () => { if (snapshot.status === 'loading') { stop(); snapshot = { status: 'idle', progress: '' }; emit(); } },
    post: (message: unknown) => { if (snapshot.status !== 'ready' || !worker) return false; worker.postMessage(message); return true; },
  };
}

export const localModelSession = createLocalModelSession(() => new Worker(new URL('../coach.worker.ts', import.meta.url), { type: 'module' }));
