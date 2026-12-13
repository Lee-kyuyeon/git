import { useEffect, useRef, useState } from 'react';
import {
  clearPreviewFailure, previewFailure, recordPreviewFailure, subscribePreviewMedia,
  type PreviewFailure, type PreviewMedia,
} from './previewRetry.ts';

const MAX_ACTIVE_PREVIEWS = 4;
const ENTRY_DELAY = 150;
const MARGIN = 120;
type Candidate = { element: HTMLElement; priority: number; selected: boolean; update: (selected: boolean) => void };
const candidates = new Set<Candidate>();

function distance(candidate: Candidate): number {
  const rect = candidate.element.getBoundingClientRect();
  const outside = rect.bottom <= 0 || rect.top >= window.innerHeight;
  return (outside ? 1_000_000 : 0) + Math.abs((rect.top + rect.bottom) / 2 - window.innerHeight / 2);
}
function rebalance(): void {
  const ranked = [...candidates].map(candidate => ({ candidate, distance: distance(candidate) }));
  ranked.sort((a, b) => b.candidate.priority - a.candidate.priority || a.distance - b.distance);
  const selected = new Set(ranked.slice(0, MAX_ACTIVE_PREVIEWS).map(item => item.candidate));
  // Release previous slots before starting new loads.
  for (const candidate of candidates) if (candidate.selected && !selected.has(candidate)) {
    candidate.selected = false;
    candidate.update(false);
  }
  for (const candidate of selected) if (!candidate.selected) {
    candidate.selected = true;
    candidate.update(true);
  }
}

interface View {
  id?: string;
  media?: PreviewMedia;
  show: boolean;
  failed: boolean;
  imageKey: number;
  onLoad?: () => void;
  onError?: () => void;
}
const EMPTY: View = { show: false, failed: false, imageKey: 0 };

/** Render animated images only in a bounded, visible set; retain just their URL. */
export function useExerciseMedia<T extends HTMLElement>(mediaId: string | undefined, priority = 0) {
  const ref = useRef<T>(null);
  const [view, setView] = useState<View>(EMPTY);
  useEffect(() => {
    const element = ref.current;
    if (!element || !mediaId) { setView(EMPTY); return; }
    const id = mediaId;
    let alive = true;
    let near = false;
    let pageHidden = false;
    let selected = false;
    let media: PreviewMedia | undefined;
    let imageKey = 0;
    let requestGeneration = 0;
    let entryTimer: ReturnType<typeof setTimeout> | undefined;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    let cancelRequest: (() => void) | undefined;
    let lastMetadataAt = 0;
    let failed = false;

    function publish(show = false, onLoad?: () => void, onError?: () => void): void {
      if (alive) setView({ id, media, show, failed, imageKey, onLoad, onError });
    }
    function clearRetry(): void {
      if (retryTimer !== undefined) clearTimeout(retryTimer);
      retryTimer = undefined;
    }
    function stop(): void {
      clearRetry();
      requestGeneration++;
      cancelRequest?.();
      cancelRequest = undefined;
      imageKey++;
      publish();
    }
    function eligible(): boolean {
      return alive && selected && near && !pageHidden && document.visibilityState !== 'hidden' && navigator.onLine !== false;
    }
    function wait(failure: PreviewFailure): void {
      failed = true;
      publish();
      if (!eligible() || failure.exhausted || failure.retryAt === null) return;
      // Long Retry-After values must not overflow setTimeout.
      const delay = Math.min(2_147_000_000, Math.max(1, failure.retryAt - Date.now()) + Math.floor(Math.random() * 250));
      retryTimer = setTimeout(() => { retryTimer = undefined; advance(); }, delay);
    }
    function showImage(): void {
      if (!eligible() || !media) return;
      const url = media.gifUrl;
      const generation = ++imageKey;
      failed = false;
      publish(true, () => {
        if (!eligible() || generation !== imageKey) return;
        clearPreviewFailure('image', url);
      }, () => {
        if (!eligible() || generation !== imageKey) return;
        imageKey++;
        wait(recordPreviewFailure('image', url));
      });
    }
    function advance(): void {
      clearRetry();
      if (!eligible()) return;
      if (media) {
        const failure = previewFailure('image', media.gifUrl);
        if (failure && (failure.exhausted || failure.retryAt === null || failure.retryAt > Date.now())) { wait(failure); return; }
        showImage();
        return;
      }
      if (cancelRequest) return;
      const failure = previewFailure('api', id);
      if (failure && (failure.exhausted || failure.retryAt === null || failure.retryAt > Date.now())) { wait(failure); return; }
      failed = false;
      publish();
      const generation = ++requestGeneration;
      const request = subscribePreviewMedia(id);
      cancelRequest = request.cancel;
      void request.promise.then(item => {
        request.cancel();
        if (!eligible() || generation !== requestGeneration) return;
        cancelRequest = undefined;
        if (!item) return;
        media = item;
        lastMetadataAt = Date.now();
        // A newly mounted preview may re-enter after a previous image cooldown.
        previewFailure('image', item.gifUrl, true);
        advance();
      }, () => {
        request.cancel();
        if (!eligible() || generation !== requestGeneration) return;
        cancelRequest = undefined;
        const next = previewFailure('api', id);
        if (next) wait(next);
      });
    }
    const candidate: Candidate = {
      element, priority, selected: false,
      update(value) {
        selected = value;
        if (!value) { stop(); return; }
        previewFailure('api', id, true);
        if (media) {
          const previous = previewFailure('image', media.gifUrl);
          const current = previewFailure('image', media.gifUrl, true);
          if (previous?.exhausted && !current && Date.now() - lastMetadataAt >= 5 * 60_000) media = undefined;
        }
        advance();
      },
    };
    function sync(): void {
      if (entryTimer !== undefined) clearTimeout(entryTimer);
      entryTimer = undefined;
      const shouldEnter = near && !pageHidden && document.visibilityState !== 'hidden' && navigator.onLine !== false;
      if (!shouldEnter) {
        if (candidates.delete(candidate)) {
          if (candidate.selected) {
            candidate.selected = false;
            candidate.update(false);
          }
          rebalance();
        }
        return;
      }
      if (candidates.has(candidate)) return;
      entryTimer = setTimeout(() => {
        entryTimer = undefined;
        if (!alive || !near || pageHidden || document.visibilityState === 'hidden' || navigator.onLine === false) return;
        candidates.add(candidate);
        rebalance();
      }, ENTRY_DELAY);
    }
    function setNear(value: boolean): void {
      if (near === value) return;
      near = value;
      sync();
    }
    function fallback(): void {
      const rect = element!.getBoundingClientRect();
      setNear(rect.width > 0 && rect.height > 0 && rect.bottom > -MARGIN && rect.top < window.innerHeight + MARGIN);
    }
    const observer = 'IntersectionObserver' in window ? new IntersectionObserver(([entry]) => {
      if (alive) setNear(!!entry?.isIntersecting);
    }, { rootMargin: MARGIN + 'px' }) : undefined;
    if (observer) observer.observe(element);
    else {
      window.addEventListener('scroll', fallback, true);
      window.addEventListener('resize', fallback);
      fallback();
    }
    const onPageHide = () => { pageHidden = true; sync(); };
    const onPageShow = () => { pageHidden = false; if (!observer) fallback(); sync(); };
    document.addEventListener('visibilitychange', sync);
    window.addEventListener('online', sync);
    window.addEventListener('offline', sync);
    window.addEventListener('pagehide', onPageHide);
    window.addEventListener('pageshow', onPageShow);
    publish();
    return () => {
      alive = false;
      observer?.disconnect();
      window.removeEventListener('scroll', fallback, true);
      window.removeEventListener('resize', fallback);
      document.removeEventListener('visibilitychange', sync);
      window.removeEventListener('online', sync);
      window.removeEventListener('offline', sync);
      window.removeEventListener('pagehide', onPageHide);
      window.removeEventListener('pageshow', onPageShow);
      if (entryTimer !== undefined) clearTimeout(entryTimer);
      candidates.delete(candidate);
      stop();
      rebalance();
    };
  }, [mediaId, priority]);
  return { ref, ...(view.id === mediaId ? view : EMPTY) };
}
