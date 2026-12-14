import { useEffect, useRef, useState } from 'react';
import { MEDIA_POLICY } from '../media/mediaPolicy.ts';
import { mediaRetryManager, type MediaSnapshot } from '../media/mediaRetry.ts';

/** Observe continuously; the shared request is never aborted when one view leaves. */
export function useExerciseMedia<T extends HTMLElement>(mediaId?: string, priority: 'detail' | 'list' = 'list') {
  const ref = useRef<T>(null);
  const [intersection, setIntersection] = useState<{ id?: string; near: boolean }>({ near: false });
  const [foreground, setForeground] = useState(() => typeof document === 'undefined' || !document.hidden);
  const [state, setState] = useState<MediaSnapshot>();
  const active = !!mediaId && intersection.id === mediaId && intersection.near && foreground;
  const generation = useRef({ id: mediaId, active, value: 0 });
  if (generation.current.id !== mediaId || generation.current.active !== active) generation.current = { id: mediaId, active, value: generation.current.value + 1 };
  const epoch = generation.current.value;

  useEffect(() => {
    setIntersection({ id: mediaId, near: false });
    const element = ref.current;
    if (!element || !mediaId) return;
    let observing = true;
    if (typeof IntersectionObserver !== 'undefined') {
      const observer = new IntersectionObserver(([entry]) => { if (observing) setIntersection({ id: mediaId, near: !!entry?.isIntersecting }); }, { rootMargin: `${MEDIA_POLICY.rootMarginPx}px` });
      observer.observe(element); return () => { observing = false; observer.disconnect(); };
    }
    // No observer: bounded viewport check rather than mounting every animation.
    let frame = 0;
    const check = () => { if (!observing) return; frame = 0; const rect = element.getBoundingClientRect(); const margin = MEDIA_POLICY.rootMarginPx; setIntersection({ id: mediaId, near: rect.bottom >= -margin && rect.top <= window.innerHeight + margin && rect.right >= -margin && rect.left <= window.innerWidth + margin }); };
    const update = () => { if (!frame) frame = window.requestAnimationFrame(check); };
    check(); window.addEventListener('scroll', update, { passive: true, capture: true }); window.addEventListener('resize', update, { passive: true });
    return () => { observing = false; if (frame) window.cancelAnimationFrame(frame); window.removeEventListener('scroll', update, true); window.removeEventListener('resize', update); };
  }, [mediaId]);

  useEffect(() => {
    const visibility = () => { if (document.hidden) generation.current.value++; setForeground(!document.hidden); };
    const connection = () => mediaRetryManager.setOnline(navigator.onLine !== false);
    document.addEventListener('visibilitychange', visibility); window.addEventListener('online', connection); window.addEventListener('offline', connection); connection();
    return () => { document.removeEventListener('visibilitychange', visibility); window.removeEventListener('online', connection); window.removeEventListener('offline', connection); };
  }, []);

  useEffect(() => {
    if (!active || !mediaId) return;
    let current = true;
    const unsubscribe = mediaRetryManager.subscribe(mediaId, (next) => { if (current) setState(next); }, priority);
    return () => { current = false; unsubscribe(); };
  }, [active, mediaId, priority]);

  const current = state?.id === mediaId ? state : undefined;
  const revision = current?.imageRevision ?? 0;
  const validEvent = () => generation.current.value === epoch && generation.current.active && generation.current.id === mediaId && !!mediaId;
  return { ref, active, state: current, onImageLoad: () => validEvent() && mediaRetryManager.imageLoaded(mediaId!, revision), onImageError: () => validEvent() && mediaRetryManager.imageFailed(mediaId!, revision), retry: () => { if (validEvent()) mediaRetryManager.retry(mediaId!); } };
}
