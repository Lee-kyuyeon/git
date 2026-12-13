import { useEffect, useRef, useState } from 'react';
import { getMedia, mediaIdFor } from '../media/exerciseDb.ts';
import { isKnownMismatch } from '../media/mediaEligibility.ts';
import { useStore } from '../store.tsx';

/** 목록에 보이는 운동만 불러오며, 실패하면 중립적인 안내를 표시한다. */
export function ExerciseThumbnail({ id }: { id: string }) {
  const { data } = useStore();
  const candidateId = mediaIdFor(id, data.mediaMappings);
  const mediaId = isKnownMismatch(id, candidateId) ? undefined : candidateId;
  const ref = useRef<HTMLSpanElement>(null);
  const [visible, setVisible] = useState(false);
  const [media, setMedia] = useState<{ id: string; url: string }>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setVisible(false); setMedia(undefined); setFailed(false);
    const el = ref.current;
    if (!el || !mediaId) return;
    if (!('IntersectionObserver' in window)) { setVisible(true); return; }
    // Unmount offscreen animated images so scrolling a long list does not
    // retain every GIF's decoded frames on memory-constrained phones.
    const observer = new IntersectionObserver(([entry]) => { setVisible(!!entry?.isIntersecting); }, { rootMargin: '120px' });
    observer.observe(el);
    return () => observer.disconnect();
  }, [mediaId]);
  useEffect(() => {
    if (!visible || !mediaId || media?.id === mediaId || failed) return;
    let active = true;
    getMedia(mediaId).then((item) => { if (active) setMedia({ id: mediaId, url: item.gifUrl }); }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [visible, mediaId, media, failed]);
  return <span className="preview-thumbnail" ref={ref} aria-hidden="true">{visible && media && media.id === mediaId && !failed ? <img src={media.url} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(true)} /> : <span>✦</span>}</span>;
}
