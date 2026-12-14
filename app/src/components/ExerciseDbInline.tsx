import { useStore } from '../store.tsx';
import { mediaIdFor } from '../media/exerciseDb.ts';
import { reviewFinding } from '../media/reviewFindings.ts';
import { isKnownMismatch } from '../media/mediaEligibility.ts';
import { useExerciseMedia } from './useExerciseMedia.ts';
import { ExerciseGif } from './ExerciseGif.tsx';

export function ExerciseDbInline({ id, name }: { id: string; name: string }) {
  const { data } = useStore();
  const candidateId = mediaIdFor(id, data.mediaMappings);
  const mediaId = isKnownMismatch(id, candidateId) ? undefined : candidateId;
  const { ref, active, state, onImageLoad, onImageError } = useExerciseMedia<HTMLDivElement>(mediaId);
  if (!mediaId) return null;
  const ready = state?.status === 'ready' && state.media;
  return <div ref={ref}>{active && ready ? <ExerciseGif key={`${state.id}-${state.imageRevision}`} className="exercise-demo" src={state.media!.gifUrl} loading="lazy" referrerPolicy="no-referrer" alt={`${name} 운동 시범 GIF`} onLoad={onImageLoad} onError={onImageError} /> : <div className="exercise-demo" aria-hidden="true" />}
    {ready && reviewFinding(id, state.media!.id)?.displayNote && <p className="tiny muted">{reviewFinding(id, state.media!.id)?.displayNote}</p>}
    {ready && <div className="tiny muted">Exercise data &amp; animations provided by <a href="https://oss.exercisedb.dev/" target="_blank" rel="noopener noreferrer">ExerciseDB / AscendAPI</a></div>}
    {(state?.status === 'retryable-error' || state?.status === 'permanent-error' || state?.status === 'cooldown') && <p className="tiny muted">시범을 불러오지 못했어요. 자세히에서 기존 안내를 확인하세요.</p>}
  </div>;
}
