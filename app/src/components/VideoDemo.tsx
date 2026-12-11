import { useEffect, useRef, useState } from 'react';

export default function VideoDemo({ src, name, onError, minimal = false }: { src: string; name: string; onError: () => void; minimal?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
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
  const video = <video ref={ref} className="exercise-demo" src={src} autoPlay={!matchMedia('(prefers-reduced-motion: reduce)').matches} muted loop playsInline controls={!minimal} aria-label={`${name} 동작 시범`} onError={onError} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} />;
  if (!minimal) return video;
  return <div className="stage-video">{video}<button className="stage-video-control" aria-label={playing ? '시범 일시정지' : '시범 재생'} onClick={() => { const current = ref.current; if (!current) return; if (current.paused) void current.play().catch(() => {}); else current.pause(); }}>{playing ? 'Ⅱ' : '▶'}</button></div>;
}
