import { useStore } from '../store.tsx';
import { mediaIdFor } from '../media/exerciseDb.ts';
import { reviewFinding } from '../media/reviewFindings.ts';
import { isKnownMismatch } from '../media/mediaEligibility.ts';
import { useExerciseMedia } from '../media/useExerciseMedia.ts';

/** Inline demonstrations have priority over small animated thumbnails. */
export function ExerciseDbInline({ id, name }: { id: string; name: string }) {
  const { data } = useStore();
  const candidateId = mediaIdFor(id, data.mediaMappings);
  const mediaId = isKnownMismatch(id, candidateId) ? undefined : candidateId;
  const { ref, media, show, failed, imageKey, onLoad, onError } = useExerciseMedia<HTMLDivElement>(mediaId, 1);
  if (!mediaId) return null;
  const note = reviewFinding(id, mediaId)?.displayNote;
  return <div ref={ref}>
    {show && media
      ? <img key={imageKey} className="exercise-demo" src={media.gifUrl} loading="lazy" referrerPolicy="no-referrer" alt={`${name} 운동 시범 GIF`} onLoad={onLoad} onError={onError} />
      : <div className="exercise-demo" aria-hidden="true" />}
    {failed && <p className="tiny muted">시범을 불러오지 못했어요. 자세히에서 기존 안내를 확인하세요.</p>}
    {note && <p className="tiny muted">{note}</p>}
    <div className="tiny muted">Exercise data &amp; animations provided by <a href="https://oss.exercisedb.dev/" target="_blank" rel="noopener noreferrer">ExerciseDB / AscendAPI</a></div>
  </div>;
}
