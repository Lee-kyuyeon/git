import { useEffect, useState } from 'react';
import { EXERCISE_BY_ID, GUIDES } from '@core';

// Only media checked against the exercise and equipment is mapped here.
const DEMOS: Record<string, string> = {};
const POSES: Record<string, string> = { bw_squat: 'bodyweight-squat', push_up: 'push-up', db_row: 'dumbbell-row', db_rdl: 'dumbbell-romanian-deadlift' };

export function ExerciseCoach({ id }: { id: string }) {
  const [playing, setPlaying] = useState(false);
  const [message, setMessage] = useState('');
  const [mediaError, setMediaError] = useState(false);
  const ex = EXERCISE_BY_ID.get(id);
  const guide = GUIDES[id];
  useEffect(() => {
    setMediaError(false); setMessage(''); setPlaying(false);
    return () => { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); };
  }, [id]);
  if (!ex || !guide) return null;
  const filename = DEMOS[id];
  const poses = POSES[id];
  const say = () => {
    if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
      setMessage('이 기기에서는 음성 안내를 사용할 수 없어요. 아래 설명을 읽어 주세요.'); return;
    }
    if (playing) { window.speechSynthesis.cancel(); setPlaying(false); return; }
    const voice = window.speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith('ko'));
    if (!voice) { setMessage('한국어 음성을 사용할 수 없어요. 아래 설명을 읽어 주세요.'); return; }
    const utterance = new SpeechSynthesisUtterance(`${ex.nameKo}. 준비. ${guide.setup.join('. ')}. 동작. ${guide.steps.join('. ')}. ${guide.mistakes[0] ? `주의. ${guide.mistakes[0]}` : ''}`);
    utterance.lang = 'ko-KR'; utterance.voice = voice; utterance.rate = 0.9;
    utterance.onend = () => setPlaying(false);
    utterance.onerror = () => { setPlaying(false); setMessage('음성을 재생하지 못했어요. 아래 설명을 읽어 주세요.'); };
    window.speechSynthesis.cancel(); setMessage(''); setPlaying(true); window.speechSynthesis.speak(utterance);
  };
  return <section className="exercise-coach" aria-label={`${ex.nameKo} 동작 안내`}>
    <div className="row between"><b>동작 보고 따라 하기</b><button className="btn sm" onClick={say}>{playing ? '■ 음성 끄기' : '🔊 음성 안내'}</button></div>
    {filename && !mediaError ? <video key={id} className="exercise-demo" src={`${import.meta.env.BASE_URL}demos/${filename}.mp4`} autoPlay muted loop playsInline controls aria-label={`${ex.nameKo} 동작 시범`} onError={() => setMediaError(true)} />
      : poses && !mediaError ? <div className="pose-guide"><div className="pose-grid">{['start', 'end'].map((phase, i) => <figure key={phase}><img src={`${import.meta.env.BASE_URL}guide-poses/${poses}/${phase}.webp`} alt={`${ex.nameKo} ${i === 0 ? '시작 자세' : '동작 자세'} 그림`} onError={() => setMediaError(true)} /><figcaption>{i === 0 ? '1. 시작 자세' : '2. 동작 자세'}</figcaption></figure>)}</div><p className="tiny muted">시작과 동작을 보여주는 AI 제작 참고 그림이에요. 사람마다 움직임 범위는 다를 수 있어요.</p></div>
      : <div className="demo-missing small">이 종목의 시범은 준비 중이에요. 아래 설명을 확인해 주세요. <a href={`https://www.youtube.com/results?search_query=${encodeURIComponent(ex.nameKo + " 자세")}`} target="_blank" rel="noopener noreferrer">자세 영상 검색</a></div>}
    {message && <p className="small" role="status">{message}</p>}
    <div className="small"><b>준비</b> · {guide.setup.join(' ')} 본 세트 전에 가벼운 무게나 맨몸으로 동작을 연습하세요.</div>
    <div className="small"><b>동작</b><ol className="steps-list">{guide.steps.map((step) => <li key={step}>{step}</li>)}</ol></div>
    <div className="small"><b>마무리</b> · 동작을 마치면 기구를 안전하게 정리하고 편하게 쉬세요.</div>
    {guide.mistakes[0] && <div className="small"><b>주의</b> · {guide.mistakes[0]}</div>}
    <div className="tiny muted">통증이 생기면 멈추세요. 시범은 내 자세를 분석하지 않아요.</div>
  </section>;
}
