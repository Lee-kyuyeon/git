import { useEffect, useRef, useState } from 'react';
import { useStore } from '../store.tsx';
import { getMedia, mediaIdFor, type MediaItem } from '../media/exerciseDb.ts';
import { reviewFinding } from '../media/reviewFindings.ts';
import { isKnownMismatch } from '../media/mediaEligibility.ts';
/** Load only while a mapped list row approaches the viewport. */
export function ExerciseDbInline({ id, name }: { id: string; name: string }) {
  const { data } = useStore();
  const candidateId = mediaIdFor(id, data.mediaMappings);
  const mediaId = isKnownMismatch(id, candidateId) ? undefined : candidateId;
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [media, setMedia] = useState<MediaItem>();
  const [failed, setFailed] = useState(false);
  useEffect(() => { setVisible(false); setMedia(undefined); setFailed(false); const el = ref.current; if (!el || !mediaId) return; if (!('IntersectionObserver' in window)) { setVisible(true); return; } const observer = new IntersectionObserver(([entry]) => { setVisible(!!entry?.isIntersecting); }, { rootMargin: '120px' }); observer.observe(el); return () => observer.disconnect(); }, [mediaId]);
  useEffect(() => { let active = true; if (visible && mediaId && media?.id !== mediaId && !failed) getMedia(mediaId).then((m) => { if (active) setMedia(m); }).catch(() => { if (active) setFailed(true); }); return () => { active = false; }; }, [mediaId, visible, media, failed]);
  if (!mediaId) return null;
  return <div ref={ref}>{media?.id === mediaId && !failed && <>{visible ? <img className="exercise-demo" src={media.gifUrl} loading="lazy" referrerPolicy="no-referrer" alt={`${name} 운동 시범 GIF`} onError={() => setFailed(true)} /> : <div className="exercise-demo" aria-hidden="true" />}{reviewFinding(id, media.id)?.displayNote && <p className="tiny muted">{reviewFinding(id, media.id)?.displayNote}</p>}<div className="tiny muted">Exercise data &amp; animations provided by <a href="https://oss.exercisedb.dev/" target="_blank" rel="noopener noreferrer">ExerciseDB / AscendAPI</a></div></>}{failed && <p className="tiny muted">시범을 불러오지 못했어요. 자세히에서 기존 안내를 확인하세요.</p>}</div>;
}
