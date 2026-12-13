import { mediaIdFor } from '../media/exerciseDb.ts';
import { isKnownMismatch } from '../media/mediaEligibility.ts';
import { useExerciseMedia } from '../media/useExerciseMedia.ts';
import { useStore } from '../store.tsx';

/** Animated previews are mounted only in the bounded, visible preview set. */
export function ExerciseThumbnail({ id }: { id: string }) {
  const { data } = useStore();
  const candidateId = mediaIdFor(id, data.mediaMappings);
  const mediaId = isKnownMismatch(id, candidateId) ? undefined : candidateId;
  const { ref, media, show, imageKey, onLoad, onError } = useExerciseMedia<HTMLSpanElement>(mediaId);
  return <span className="preview-thumbnail" ref={ref} aria-hidden="true">
    {show && media ? <img key={imageKey} src={media.gifUrl} alt="" loading="lazy" referrerPolicy="no-referrer" onLoad={onLoad} onError={onError} /> : <span>✦</span>}
  </span>;
}
