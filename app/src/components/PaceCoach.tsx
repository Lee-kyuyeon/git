import { useCallback, useEffect, useRef, useState } from 'react';
import { paceFor } from '../data/paceProfiles.ts';

/** A metronome, never a measurement of the user's repetitions. */
export function PaceCoach({ exerciseId, target, voiceEnabled, restLabel, completeLabel, onComplete }: {
  exerciseId: string; target: number; voiceEnabled: boolean; restLabel: string; completeLabel: string; onComplete: () => void;
}) {
  const profile = paceFor(exerciseId);
  const [seconds, setSeconds] = useState(profile.kind === 'reps' ? profile.seconds : 4);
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
    document.addEventListener('visibilitychange', visibility);
    window.addEventListener('owun:guide-voice', otherVoice);
    return () => { document.removeEventListener('visibilitychange', visibility); window.removeEventListener('owun:guide-voice', otherVoice); stop(); };
  }, [stop]);

  useEffect(() => { stop(); countRef.current = 0; setCount(0); setMessage(''); }, [target, stop]);

  const announce = (text: string) => {
    if (!voiceEnabled) {
      setMessage('음성 안내가 꺼져 있어 화면에만 박자를 표시해요.');
      return;
    }
    if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
      setMessage('이 기기에서는 음성을 사용할 수 없어 화면에만 박자를 표시해요.');
      return;
    }
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'ko-KR';
    const token = ++speechToken.current;
    u.onend = () => { if (speechToken.current === token) ownsSpeech.current = false; };
    u.onerror = (event) => { if (speechToken.current === token) { ownsSpeech.current = false; if (event.error !== 'interrupted' && event.error !== 'canceled') setMessage('음성을 재생하지 못해 화면에만 박자를 표시해요.'); } };
    try {
      window.speechSynthesis.cancel();
      ownsSpeech.current = true;
      window.speechSynthesis.speak(u);
    } catch {
      ownsSpeech.current = false;
      setMessage('음성을 재생하지 못해 화면에만 박자를 표시해요.');
    }
  };

  const start = () => {
    if (countRef.current >= target) { countRef.current = 0; setCount(0); }
    setMessage('');
    window.dispatchEvent(new Event('owun:pace-voice'));
    runningRef.current = true;
    setRunning(true);
    announce(countRef.current ? '다시 시작' : `${profile.kind === 'reps' ? profile.cue : ''} 시작`);
    const tick = () => {
      if (!runningRef.current) return;
      const next = countRef.current + 1;
      countRef.current = next;
      setCount(next);
      announce(String(next));
      if (next >= target) {
        runningRef.current = false;
        setRunning(false);
        setMessage('박자 안내가 끝났어요. 실제 횟수를 확인한 뒤 세트를 완료하세요.');
      } else timer.current = window.setTimeout(tick, seconds * 1000);
    };
    timer.current = window.setTimeout(tick, seconds * 1000);
  };

  const actions = <div className="focus-action-bar">
    <span className="focus-rest-label"><span>세트 후 휴식</span><b className="num">{restLabel}</b></span>
    {profile.kind === 'reps' && <button className="btn pace-toggle" aria-label={`${running ? '음성 코칭 일시정지' : count > 0 && count < target ? '음성 코칭 이어 하기' : '음성 코칭 시작'} · 박자 ${count}/${target}`} onClick={running ? stop : start}><b aria-hidden="true">{running ? 'Ⅱ' : '▶'}</b><span>{count > 0 ? `${count}/${target}` : '코칭'}</span></button>}
    <button className="btn primary grow" onClick={onComplete}>✓ {completeLabel} 완료</button>
  </div>;
  if (profile.kind === 'self') return <><section className="pace-coach" aria-label="운동 속도 안내"><b>자세와 호흡에 집중해요</b><p className="small">{profile.cue}</p></section>{actions}</>;
  return <><section className="pace-coach" aria-label="박자 음성 안내">
    <div className="row between"><b>음성 코칭</b><span className="pace-count num">{count} <small>/ {target}회</small></span></div>
    <p className="small">{profile.cue}</p>
    <p className="tiny muted">{profile.specific ? '동작을 통제하기 위한 시작 박자예요. 무게와 몸 상태에 맞게 조절하세요.' : '기본 박자예요. 편한 속도로 조절하세요.'} 실제 반복 횟수는 직접 확인해 주세요.</p>
    <details><summary className="small">박자 조정 · {seconds}초</summary><div className="pace-actions">
      <label className="small">한 회당 <select aria-label="박자 간격" value={seconds} onChange={(event) => { stop(); setSeconds(Number(event.target.value)); }}>
        {[2, 3, 4, 5, 6, 7, 8].map((value) => <option key={value} value={value}>{value}초</option>)}
      </select></label>
      <button className="btn sm" onClick={() => { stop(); countRef.current = 0; setCount(0); setMessage(''); }}>카운트 초기화</button>
    </div></details>
    {message && <p className="tiny" role="status">{message}</p>}
  </section>{actions}</>;
}
