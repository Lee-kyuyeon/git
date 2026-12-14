export type MediaMetric = 'activeGifs' | 'cacheHits' | 'apiRequests' | 'pendingRequests' | 'retries' | 'serverBlocks' | 'apiFailures' | 'imageFailures';
const metrics: Record<MediaMetric, number> = { activeGifs: 0, cacheHits: 0, apiRequests: 0, pendingRequests: 0, retries: 0, serverBlocks: 0, apiFailures: 0, imageFailures: 0 };
// No telemetry: available only in Vite development mode or after explicitly enabling the debug flag before load.
const enabled = !!import.meta.env?.DEV || (typeof window !== 'undefined' && (window as Window & { __OWUN_MEDIA_DEBUG_ENABLED__?: boolean }).__OWUN_MEDIA_DEBUG_ENABLED__ === true);
export function mediaMetric(key: MediaMetric, delta = 1): void { if (enabled) metrics[key] = Math.max(0, metrics[key] + delta); }
if (enabled && typeof window !== 'undefined') Object.defineProperty(window, '__OWUN_MEDIA_DEBUG__', { configurable: true, value: () => ({ ...metrics, activeGifs: document.querySelectorAll('img[src^="https://static.exercisedb.dev/media/"]').length }) });
