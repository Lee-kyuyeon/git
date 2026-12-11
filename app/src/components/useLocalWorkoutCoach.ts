import { useEffect, useRef, useState } from 'react';
import { readCueIndex } from '../data/localCoach.ts';

// The model can select only these prewritten messages, never create training instructions.
const CUES = ['움직임을 안정적으로 조절해요.', '힘들면 속도를 낮추고 편하게 호흡해요.', '자세를 유지하며 움직여요.'] as const;
type Status = 'off' | 'loading' | 'ready' | 'error';

export function useLocalWorkoutCoach(enabled: boolean, exerciseId: string, rpe?: number) {
  const [status, setStatus] = useState<Status>('off');
  const [cue, setCue] = useState<string>('');
  const worker = useRef<Worker>();
  const serial = useRef(0);
  const timeout = useRef<number>();
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!enabled) { setStatus('off'); return; }
    let w: Worker;
    try { w = new Worker(new URL('../coach.worker.ts', import.meta.url), { type: 'module' }); }
    catch { setStatus('error'); return; }
    worker.current = w;
    setStatus('loading');
    w.onmessage = (event) => {
      const m = event.data;
      if (m.type === 'ready') setStatus('ready');
      if (m.type === 'error') { window.clearTimeout(timeout.current); setStatus('error'); }
      if (m.type === 'workout-result' && m.requestId === serial.current) {
        window.clearTimeout(timeout.current);
        // Only a single, bounded JSON index is accepted; everything else is discarded.
        const index = readCueIndex(m.text, CUES.length);
        if (index !== null) setCue(CUES[index]!);
      }
    };
    w.onerror = () => setStatus('error');
    w.postMessage({ type: 'load' });
    return () => { window.clearTimeout(timeout.current); serial.current++; worker.current = undefined; w.terminate(); };
  }, [enabled, attempt]);
  useEffect(() => {
    setCue('');
    if (status !== 'ready' || !worker.current || !exerciseId) return;
    const requestId = ++serial.current;
    const difficulty = typeof rpe === 'number' && Number.isFinite(rpe) ? Math.max(1, Math.min(10, Math.round(rpe))) : 'unknown';
    worker.current.postMessage({ type: 'workout', requestId, prompt: `Exercise ID: ${exerciseId}. Previous set RPE: ${difficulty}. Select cue 0 for controlled movement, 1 for difficulty at RPE 9 or 10, 2 for posture.` });
    timeout.current = window.setTimeout(() => { if (serial.current === requestId) { serial.current++; setCue(''); } }, 20000);
    return () => window.clearTimeout(timeout.current);
  }, [status, exerciseId, rpe]);
  return { status, cue, retry: () => setAttempt((n) => n + 1) };
}
