/** Shared bounds for metadata, retry bookkeeping and rendered GIFs. */
export const MEDIA_POLICY = Object.freeze({
  cacheTtlMs: 5 * 60_000,
  cacheMaxEntries: 50,
  fetchTimeoutMs: 10_000,
  defaultCooldownMs: 60_000,
  retryDelaysMs: [2_000, 8_000] as readonly number[],
  retryRecordTtlMs: 30 * 60_000,
  retryRecordMaxEntries: 100,
  maxConcurrentLoads: 4,
  maxTimerDelayMs: 2_147_000_000,
  rootMarginPx: 120,
});
