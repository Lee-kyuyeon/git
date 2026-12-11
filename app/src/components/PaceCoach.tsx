import { useCallback, useEffect, useRef, useState } from 'react';
import { useStore } from '../store.tsx';
import { initialPace, paceFor } from '../data/paceProfiles.ts';

/** A metronome, never a measurement of the user's repetitions. */
export function PaceCoach({ exerciseId, target, voiceEnabled, coachingCue, recentRpe }: {
  exerciseId: string; target: number; voiceEnabled: boolean; coachingCue?: string; recentRpe?: number;
}) {
  const profile = paceFor(exerciseId);
  const { data, update } = useStore();
  const saved = data.settings.pacePreferences?.[exerciseId];
  const [seconds, setSeconds] = useState(() => initialPace(exerciseId, saved, recentRpe));
  const secondsRef = useRef(seconds);
  const tickRef = useRef<() => void>(() => {});
  const introRef = useRef(false);
  const introTimer = useRef<number>();
  const speechStartTimer = useRef<number>();
  const changeSpeed = (value: number) => {
    const next = Math.max(2, Math.min(8, value));
    secondsRef.current = next; setSeconds(next);
    update((d) => ({ ...d, settings: { ...d.settings, pacePreferences: { ...d.settings.pacePreferences, [exerciseId]: next } } }));
    if (runningRef.current && !introRef.current && timer.current !== undefined) { window.clearTimeout(timer.current); timer.current = window.setTimeout(() => tickRef.current(), next * 1000); }
  };
  const [count, setCount] = useState(0);
  const [running, setRunning] = useState(false);
  const [message, setMessage] = useState('');
  const timer = useRef<number>();
  const countRef = useRef(0);
  const runningRef = useRef(false);
  const ownsSpeech = useRef(false);
  const speechToken = useRef(0);
  const stop = useCallback(() => {
    window.clearTimeout(timer.current);
    timer.current = undefined;
    window.clearTimeout(introTimer.current);
    window.clearTimeout(speechStartTimer.current);
    introRef.current = false;
    runningRef.current = false;
    setRunning(false);
    speechToken.current += 1;
    if (ownsSpeech.current && 'speechSynthesis' in window) window.speechSynthesis.cancel();
    ownsSpeech.current = false;
  }, []);

  useEffect(() => {
    const visibility = () => {
      if (document.visibilityState !== 'visible' && runningRef.current) {
        stop();
        setMessage('화면이 가려져 박자 안내를 일시정지했어요.');
      }
    };
    const otherVoice = () => { if (runningRef.current) { stop(); setMessage('자세 음성 안내를 위해 박자를 일시정지했어요.'); } };
    const pauseForPanel = () => { if (runningRef.current) { stop(); setMessage('안내 화면을 열어 박자를 일시정지했어요.'); } };
    document.addEventListener('visibilitychange', visibility);
    window.addEventListener('owun:guide-voice', otherVoice);
    window.addEventListener('owun:pause-pace', pauseForPanel);
    return () => { document.removeEventListener('visibilitychange', visibility); window.removeEventListener('owun:guide-voice', otherVoice); window.removeEventListener('owun:pause-pace', pauseForPanel); stop(); };
  }, [stop]);

  useEffect(() => { stop(); countRef.current = 0; setCount(0); setMessage(''); }, [target, stop]);

  const announce = (text: string, finished?: () => void, started?: () => void) => {
    if (!voiceEnabled) {
      setMessage('음성 안내가 꺼져 있어 화면에만 박자를 표시해요.');
      started?.(); finished?.(); return;
    }
    if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
      setMessage('이 기기에서는 음성을 사용할 수 없어 화면에만 박자를 표시해요.');
      started?.(); finished?.(); return;
    }
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'ko-KR';
    const token = ++speechToken.current;
    let didStart = false;
    const markStarted = () => { if (didStart || speechToken.current !== token) return; didStart = true; window.clearTimeout(speechStartTimer.current); started?.(); };
    u.onstart = markStarted;
    u.onend = () => { if (speechToken.current === token) { markStarted(); ownsSpeech.current = false; finished?.(); } };
    u.onerror = (event) => { if (speechToken.current === token) { ownsSpeech.current = false; if (event.error !== 'interrupted' && event.error !== 'canceled') { setMessage('음성을 재생하지 못해 화면에만 박자를 표시해요.'); markStarted(); finished?.(); } } };
    try {
      window.speechSynthesis.cancel();
      ownsSpeech.current = true;
      window.speechSynthesis.speak(u);
      if (started) speechStartTimer.current = window.setTimeout(() => { if (!didStart && speechToken.current === token) { window.speechSynthesis.cancel(); ownsSpeech.current = false; setMessage('음성 시작을 확인할 수 없어 화면 박자를 표시해요.'); markStarted(); } }, 800);
    } catch {
      ownsSpeech.current = false;
      setMessage('음성을 재생하지 못해 화면에만 박자를 표시해요.');
      markStarted(); finished?.();
    }
  };

  const start = () => {
    if (countRef.current >= target) { countRef.current = 0; setCount(0); }
    setMessage('');
    window.dispatchEvent(new Event('owun:pace-voice'));
    runningRef.current = true;
    setRunning(true);
    const tick = () => {
      timer.current = undefined;
      if (!runningRef.current) return;
      const next = countRef.current + 1;
      announce(String(next), undefined, () => {
        if (!runningRef.current) return;
        countRef.current = next;
        setCount(next);
        if (next >= target) {
          runningRef.current = false;
          setRunning(false);
          setMessage('박자 안내가 끝났어요. 실제 횟수를 확인한 뒤 세트를 완료하세요.');
        } else timer.current = window.setTimeout(tick, secondsRef.current * 1000);
      });
    };
    tickRef.current = tick;
    introRef.current = true;
    const beginTicks = () => {
      if (!introRef.current || !runningRef.current) return;
      introRef.current = false;
      window.clearTimeout(introTimer.current);
      timer.current = window.setTimeout(tick, secondsRef.current * 1000);
    };
    // Some speech engines never emit an end event; do not leave the coach stuck.
    introTimer.current = window.setTimeout(() => { if (ownsSpeech.current && 'speechSynthesis' in window) window.speechSynthesis.cancel(); beginTicks(); }, 12000);
    announce(countRef.current ? '다시 시작' : `${profile.kind === 'reps' ? profile.cue : ''} ${coachingCue ?? ''} 시작`, beginTicks);
  };

  if (profile.kind === 'self') return <section className="stage-self-cue" aria-label="운동 속도 안내">{profile.cue}</section>;
  return <section className="stage-pace" aria-label="박자 음성 안내">
    <button className={`stage-tool stage-voice ${running ? 'on' : ''}`} aria-label={`${voiceEnabled ? '음성 코칭' : '화면 박자'} ${running ? '일시정지' : count > 0 && count < target ? '이어 하기' : '시작'} · 박자 ${count}/${target}`} onClick={running ? stop : start}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4Zm12-1a6 6 0 0 1 0 8m2-11a10 10 0 0 1 0 14" /></svg>
      <span>{running ? '일시정지' : count > 0 && count < target ? '이어 하기' : voiceEnabled ? '음성 카운트' : '화면 카운트'}</span>
    </button>
    <details className="stage-pace-settings"><summary className="stage-tool" aria-label="박자 설정"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v2m0 14v2M3 12h2m14 0h2M5.6 5.6 7 7m10 10 1.4 1.4m0-12.8L17 7M7 17l-1.4 1.4"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/></svg></summary><div className="stage-pace-popover">
      <label>한 회당 <select aria-label="박자 간격" value={seconds} onChange={(event) => changeSpeed(Number(event.target.value))}>
        {[2, 3, 4, 5, 6, 7, 8].map((value) => <option key={value} value={value}>{value}초</option>)}
      </select></label>
      <button onClick={() => { stop(); countRef.current = 0; setCount(0); setMessage(''); }}>카운트 초기화</button>
      <p>{profile.specific ? '종목별 시작 박자' : '기본 시작 박자'} · 최적 속도 검증 전. 자세와 몸 상태에 맞게 조절하세요.{saved === undefined && recentRpe != null && recentRpe >= 9 && recentRpe <= 10 ? ' 최근 난이도가 높아 시작 간격을 1초 늘렸어요.' : ''}</p>
    </div></details>
    <div className="stage-count" aria-live="off" aria-label={`안내 박자 ${count}/${target}회`}><div><strong>{count}</strong><span> / {target}회</span></div><small>안내 박자 · 실제 횟수는 직접 확인해 주세요</small></div>
    {running && <div className="pace-quick"><button onClick={() => changeSpeed(seconds + 1)} disabled={seconds >= 8}>느리게</button><span>{seconds}초 / 회</span><button onClick={() => changeSpeed(seconds - 1)} disabled={seconds <= 2}>빠르게</button></div>}
    {message && <p className="stage-notice" role="status">{message}</p>}
  </section>;
}
