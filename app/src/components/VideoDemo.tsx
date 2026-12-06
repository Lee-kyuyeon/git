import { useEffect, useRef } from 'react';

export default function VideoDemo({ src, name, onError }: { src: string; name: string; onError: () => void }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting || document.hidden) video.pause();
    });
    const hide = () => { if (document.hidden) video.pause(); };
    observer.observe(video); document.addEventListener('visibilitychange', hide);
    return () => { observer.disconnect(); document.removeEventListener('visibilitychange', hide); video.pause(); };
  }, [src]);
  return <video ref={ref} className="exercise-demo" src={src} autoPlay={!matchMedia('(prefers-reduced-motion: reduce)').matches} muted loop playsInline controls aria-label={`${name} 동작 시범`} onError={onError} />;
}
