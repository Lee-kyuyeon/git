import { useEffect, type ImgHTMLAttributes } from 'react';
import { mediaMetric } from '../media/mediaDebug.ts';
/** Count live GIF DOM nodes only in local debug mode. */
export function ExerciseGif(props: ImgHTMLAttributes<HTMLImageElement>) {
  useEffect(() => { mediaMetric('activeGifs'); return () => mediaMetric('activeGifs', -1); }, []);
  return <img {...props} />;
}
