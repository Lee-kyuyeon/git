import { mediaIdFor } from '../media/exerciseDb.ts';
import { isKnownMismatch } from '../media/mediaEligibility.ts';
import { useStore } from '../store.tsx';
import { useExerciseMedia } from './useExerciseMedia.ts';
import { ExerciseGif } from './ExerciseGif.tsx';

/** List rows release decoded GIFs when outside the viewport or backgrounded. */
export function ExerciseThumbnail({ id }: { id: string }) {
  const { data } = useStore();
  const candidateId = mediaIdFor(id, data.mediaMappings);
  const mediaId = isKnownMismatch(id, candidateId) ? undefined : candidateId;
  const { ref, active, state, onImageLoad, onImageError } = useExerciseMedia<HTMLSpanElement>(mediaId);
  return <span className="preview-thumbnail" ref={ref} aria-hidden="true">{active && state?.status === 'ready' && state.media ? <ExerciseGif key={`${state.id}-${state.imageRevision}`} src={state.media.gifUrl} alt="" loading="lazy" referrerPolicy="no-referrer" onLoad={onImageLoad} onError={onImageError} /> : <span>✦</span>}</span>;
}
