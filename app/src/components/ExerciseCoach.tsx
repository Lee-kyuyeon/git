import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { EXERCISE_BY_ID, GUIDES } from '@core';
import { MOTIONS } from '../data/motion.ts';
import { DEMOS } from '../data/demos.ts';
import { GUIDE_SOURCES } from '../data/guideSources.ts';
import VideoDemo from './VideoDemo.tsx';
import { BodyMap } from './BodyMap.tsx';
import { MUSCLE_KO } from '../labels.ts';
import { useStore } from '../store.tsx';
import { mediaIdFor } from '../media/exerciseDb.ts';
import { useExerciseMedia } from './useExerciseMedia.ts';
import { ExerciseGif } from './ExerciseGif.tsx';
import { reviewFinding } from '../media/reviewFindings.ts';
import { isKnownMismatch } from '../media/mediaEligibility.ts';
const MotionViewer = lazy(() => import('./MotionViewer.tsx'));

// Only media checked against the exercise and equipment is mapped here.

const POSES: Record<string, string> = { bw_squat: 'bodyweight-squat', push_up: 'push-up', db_row: 'dumbbell-row', db_rdl: 'dumbbell-romanian-deadlift' };

export function ExerciseCoach({ id, compact = false, hero = false, stage = false }: { id: string; compact?: boolean; hero?: boolean; stage?: boolean }) {
  const { data } = useStore();
  const candidateId = mediaIdFor(id, data.mediaMappings);
  const mismatch = isKnownMismatch(id, candidateId);
  const mediaId = mismatch ? undefined : candidateId;
  const mediaView = useExerciseMedia<HTMLDivElement>(mediaId, 'detail');
  const mediaFailed = mediaView.state?.status === 'retryable-error' || mediaView.state?.status === 'cooldown' || mediaView.state?.status === 'permanent-error';
  const [playing, setPlaying] = useState(false);
  const [message, setMessage] = useState('');
  const [motionError, setMotionError] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const [poseError, setPoseError] = useState(false);
  const ex = EXERCISE_BY_ID.get(id);
  const guide = GUIDES[id];
  const guideSource = GUIDE_SOURCES[id];
  useEffect(() => {
    setMotionError(false); setVideoError(false); setPoseError(false); setMessage(''); setPlaying(false);
    return () => { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); };
  }, [id]);
  useEffect(() => {
    const onPace = () => setPlaying(false);
    window.addEventListener('owun:pace-voice', onPace);
    return () => window.removeEventListener('owun:pace-voice', onPace);
  }, []);
  const onMediaError = useCallback(() => setMotionError(true), []);
  const onVideoError = useCallback(() => setVideoError(true), []);
  if (!ex || !guide) return null;
  const filename = DEMOS[id];
  const motion = MOTIONS[id];
  const poses = POSES[id];
  const activeMedia = mediaView.active && mediaView.state?.status === 'ready' ? mediaView.state.media : undefined;
  const say = () => {
    if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
      setMessage('이 기기에서는 음성 안내를 사용할 수 없어요. 아래 설명을 읽어 주세요.'); return;
    }
    if (playing) { window.speechSynthesis.cancel(); setPlaying(false); return; }
    window.dispatchEvent(new Event('owun:guide-voice'));
    const voice = window.speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith('ko'));
    if (!voice) { setMessage('한국어 음성을 사용할 수 없어요. 아래 설명을 읽어 주세요.'); return; }
    const utterance = new SpeechSynthesisUtterance(`${ex.nameKo}. 준비. ${guide.setup.join('. ')}. 동작. ${guide.steps.join('. ')}. ${guide.mistakes[0] ? `주의. ${guide.mistakes[0]}` : ''}`);
    utterance.lang = 'ko-KR'; utterance.voice = voice; utterance.rate = 0.9;
    utterance.onend = () => setPlaying(false);
    utterance.onerror = () => { setPlaying(false); setMessage('음성을 재생하지 못했어요. 아래 설명을 읽어 주세요.'); };
    window.speechSynthesis.cancel(); setMessage(''); setPlaying(true); window.speechSynthesis.speak(utterance);
  };
  return <section className={`exercise-coach ${compact ? 'compact' : ''} ${hero ? 'exercise-hero' : ''} ${stage ? 'exercise-stage' : ''}`} aria-label={`${ex.nameKo} 동작 안내`}>
    {!stage && <div className="row between"><b>동작 보고 따라 하기</b><button className="btn sm coach-voice-button" onClick={say}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4Zm12-1a6 6 0 0 1 0 8" /></svg>{playing ? '음성 끄기' : '음성 안내'}</button></div>}
    <div className="coach-visuals"><div className="coach-demo" ref={mediaView.ref}>
    {mediaId && !mediaView.active ? <div className="exercise-demo" aria-hidden="true" />
      : activeMedia && !mediaFailed ? <ExerciseGif key={`${mediaId}-${mediaView.state?.imageRevision}`} className="exercise-demo" src={activeMedia.gifUrl} alt={`${ex.nameKo} 운동 시범 GIF`} loading="lazy" referrerPolicy="no-referrer" onLoad={mediaView.onImageLoad} onError={mediaView.onImageError} />
      : motion && !motionError ? <Suspense fallback={<p className="small muted">3D 뷰어 준비 중…</p>}><MotionViewer motion={motion} name={ex.nameKo} onError={onMediaError} dark={!stage && compact} /></Suspense>
      : filename && !videoError ? <VideoDemo key={id} src={`${import.meta.env.BASE_URL}demos/${id}.mp4`} name={ex.nameKo} onError={onVideoError} minimal={stage} />
      : poses && !poseError ? <div className="pose-guide"><div className="pose-grid">{['start', 'end'].map((phase, i) => <figure key={phase}><img src={`${import.meta.env.BASE_URL}guide-poses/${poses}/${phase}.webp`} alt={`${ex.nameKo} ${i === 0 ? '시작 자세' : '동작 자세'} 그림`} onError={() => setPoseError(true)} /><figcaption>{i === 0 ? '1. 시작 자세' : '2. 동작 자세'}</figcaption></figure>)}</div><p className="tiny muted">시작과 동작을 보여주는 AI 제작 참고 그림이에요. 사람마다 움직임 범위는 다를 수 있어요.</p></div>
      : <div className="demo-missing small"><span>이 종목의 시범은 준비 중이에요. {stage ? '아래 자세 핵심에서 설명을 확인해 주세요.' : '아래 설명을 확인해 주세요.'}</span> <a href={`https://www.youtube.com/results?search_query=${encodeURIComponent(ex.nameKo + " 자세")}`} target="_blank" rel="noopener noreferrer">자세 영상 검색</a></div>}
    </div>{!stage && <div className="coach-muscles"><b className="tiny">사용 근육</b>
      <BodyMap primary={ex.primary} secondary={ex.secondary} size={compact ? 96 : 126} />
      <div className="tiny"><b>● 주동근</b> {ex.primary.map((m) => MUSCLE_KO[m]).join(' · ')}</div>
      {ex.secondary.length > 0 && <div className="tiny muted">● 보조 {ex.secondary.map((m) => MUSCLE_KO[m]).join(' · ')}</div>}
      <div className="tiny muted">색은 일반적인 참고 위치예요.</div>
    </div>}</div>
    <div className="exercise-attribution tiny muted">
      {activeMedia && !mediaFailed ? <>Exercise data &amp; animations provided by <a href="https://oss.exercisedb.dev/" target="_blank" rel="noopener noreferrer">ExerciseDB / AscendAPI</a></>
        : motion && !motionError ? (motion.source === 'kimorel' ? <>3D: <a href="https://github.com/alcazardaas/kimorel" target="_blank" rel="noopener noreferrer">Kimorel</a> · CC0 · 검토 전 미리보기</> : <>3D: <a href="https://github.com/shlomorsh/desk-break" target="_blank" rel="noopener noreferrer">Desk Break</a> · MIT</>)
        : filename && !videoError ? <>영상: Goulart / <a href={`https://wger.de/en/exercise/${filename}/view/`} target="_blank" rel="noopener noreferrer">wger</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a> · 크기 조정 및 무음</>
        : poses && !poseError ? 'AI 제작 참고 그림' : '시범 준비 중'}
      {mismatch ? ' · 불일치가 확인된 시범은 표시하지 않아요.' : mediaFailed ? ' · 시범을 불러오지 못해 기존 안내를 표시해요.' : ''}
    </div>
    {mediaView.active && mediaView.state?.status === 'retryable-error' && <p className="small" role="status">일시적으로 시범을 불러오지 못했어요. <button className="btn sm" onClick={mediaView.retry}>다시 시도</button></p>}
    {mediaView.active && mediaView.state?.status === 'cooldown' && <p className="small" role="status">시범 제공처가 잠시 요청을 제한하고 있어요. 잠시 후 다시 확인해요.</p>}
    {mediaView.active && mediaView.state?.status === 'permanent-error' && <p className="small" role="status">이 시범은 사용할 수 없어요. 기존 운동 안내를 확인해 주세요.</p>}
    {activeMedia && !mediaFailed && reviewFinding(id, activeMedia.id)?.displayNote && <p className="tiny muted">{reviewFinding(id, activeMedia.id)?.displayNote}</p>}
    {!stage && <><div className="coach-cue"><span>동작 포인트</span><b>{ex.cues[0] ?? guide.steps[0]}</b></div>
    {compact && <div className="coach-quick-guide"><p><b>준비</b><span>{guide.setup[0]}</span></p><p><b>동작</b><span>{guide.steps[0]}</span></p></div>}
    {message && <p className="small" role="status">{message}</p>}
    <details className="coach-details"><summary>준비 자세와 자세한 설명</summary>
    <div className="tiny muted">{guideSource ? <>{guideSource.scope}는 <a href={guideSource.url} target="_blank" rel="noopener noreferrer">{guideSource.name ?? 'ACE'} 안내</a>와 대조했습니다.</> : '이 종목의 설명은 공식 자료와 교차 검증 대기 중입니다.'} 기구 조절 방법은 모델별 사용 지침을 확인하세요.</div>
    <div className="small"><b>준비</b> · {guide.setup.join(' ')} 본 세트 전에 가벼운 무게나 맨몸으로 동작을 연습하세요.</div>
    <div className="small"><b>동작</b><ol className="steps-list">{guide.steps.map((step) => <li key={step}>{step}</li>)}</ol></div>
    <div className="small"><b>호흡</b> · {guide.breath ?? '이 종목의 호흡 방법은 검증 대기 중이에요.'}</div>
    <div className="small"><b>느껴지는 부위</b> · {guide.feel}</div>
    <div className="small"><b>마무리</b> · 동작을 마치면 기구를 안전하게 정리하고 편하게 쉬세요.</div>
    {guide.mistakes[0] && <div className="small"><b>주의</b> · {guide.mistakes[0]}</div>}
    <div className="tiny muted">공식 자료 찾기: <a href="https://www.acefitness.org/resources/everyone/exercise-library/" target="_blank" rel="noopener noreferrer">ACE 운동 자료실</a> · <a href="https://www.precor.com/en-US/movements/strength" target="_blank" rel="noopener noreferrer">Precor 기구별 시범</a> (다른 브랜드는 조절 방법이 다를 수 있어요)</div>
    </details>
    <div className="tiny muted">통증이 생기면 멈추세요. 시범은 내 자세를 분석하지 않아요.</div></>}
  </section>;
}
