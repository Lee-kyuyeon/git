import { useEffect, useRef, useState } from 'react';
import { readCueIndex } from '../data/localCoach.ts';
import { localModelSession } from '../data/localModelSession.ts';

// The model can select only these prewritten messages, never create training instructions.
const CUES = ['움직임을 안정적으로 조절해요.', '힘들면 속도를 낮추고 편하게 호흡해요.', '자세를 유지하며 움직여요.'] as const;
type Status = 'off' | 'loading' | 'ready' | 'error';
let nextRequestId = 0;

export function useLocalWorkoutCoach(enabled: boolean, exerciseId: string, rpe?: number) {
  const [status, setStatus] = useState<Status>('off');
  const [cue, setCue] = useState<string>('');
  const [modelSnapshot, setModelSnapshot] = useState(localModelSession.getSnapshot);
  const serial = useRef(0);
  const timeout = useRef<number>();
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!enabled) { setStatus('off'); return; }
    const sync = () => {
      const current = localModelSession.getSnapshot().status;
      setStatus(current === 'idle' ? 'loading' : current);
    };
    const unsubscribe = localModelSession.subscribe((snapshot, m) => {
      setModelSnapshot(snapshot);
      setStatus(snapshot.status === 'idle' ? 'loading' : snapshot.status);
      if (m?.type === 'error' && m.phase === 'workout' && m.requestId === serial.current) {
        window.clearTimeout(timeout.current); setCue('');
      }
      if (m?.type === 'workout-result' && m.requestId === serial.current) {
        window.clearTimeout(timeout.current);
        const index = readCueIndex(m.text, CUES.length);
        if (index !== null) setCue(CUES[index]!);
      }
    });
    sync(); localModelSession.load();
    return () => { window.clearTimeout(timeout.current); serial.current = 0; unsubscribe(); };
  }, [enabled, attempt]);
  useEffect(() => {
    setCue('');
    if (status !== 'ready' || !exerciseId) return;
    const requestId = ++nextRequestId; serial.current = requestId;
    const difficulty = typeof rpe === 'number' && Number.isFinite(rpe) ? Math.max(1, Math.min(10, Math.round(rpe))) : 'unknown';
    localModelSession.post({ type: 'workout', requestId, prompt: `Exercise ID: ${exerciseId}. Previous set RPE: ${difficulty}. Select cue 0 for controlled movement, 1 for difficulty at RPE 9 or 10, 2 for posture.` });
    timeout.current = window.setTimeout(() => { if (serial.current === requestId) { serial.current = 0; setCue(''); } }, 20000);
    return () => window.clearTimeout(timeout.current);
  }, [status, exerciseId, rpe]);
  return { status, cue, progress: modelSnapshot.progress, storage: modelSnapshot.storage, reason: modelSnapshot.reason, retry: () => setAttempt((n) => n + 1) };
}
