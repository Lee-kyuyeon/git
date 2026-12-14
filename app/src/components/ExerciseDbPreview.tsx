import { useLayoutEffect, useRef } from 'react';
import { ExerciseGif } from './ExerciseGif.tsx';
import { useExerciseMedia } from './useExerciseMedia.ts';

/** On-demand catalogue preview, using the same visibility and retry rules as workout media. */
export function ExerciseDbPreview({ id, name, onAvailableChange }: { id: string; name: string; onAvailableChange?: (available: boolean) => void }) {
  const view = useExerciseMedia<HTMLDivElement>(id, 'detail');
  const callback = useRef(onAvailableChange); callback.current = onAvailableChange;
  useLayoutEffect(() => {
    if (!view.active || view.state?.status !== 'ready') callback.current?.(false);
    return () => callback.current?.(false);
  }, [id, view.active, view.state?.status, view.state?.imageRevision]);
  return <div ref={view.ref}>
    {view.active && view.state?.status === 'ready' && view.state.media
      ? <ExerciseGif key={`${id}-${view.state.imageRevision}`} className="exercise-demo" src={view.state.media.gifUrl} alt={`${name} 운동 시범 GIF`} loading="lazy" referrerPolicy="no-referrer" onLoad={() => { if (view.onImageLoad()) callback.current?.(true); }} onError={() => { if (view.onImageError()) callback.current?.(false); }} />
      : <div className="exercise-demo" aria-hidden="true" />}
    {view.active && view.state?.status === 'retryable-error' && <p className="small" role="status">일시적으로 시범을 불러오지 못했어요. <button className="btn sm" onClick={view.retry}>다시 시도</button></p>}
    {view.active && view.state?.status === 'cooldown' && <p className="small" role="status">제공처의 요청 제한이 끝나면 다시 확인해요.</p>}
    {view.active && view.state?.status === 'permanent-error' && <p className="small" role="status">이 시범은 사용할 수 없어요. 기존 운동 안내를 확인해 주세요.</p>}
  </div>;
}
