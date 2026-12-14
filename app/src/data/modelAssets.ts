export const MODEL_ID = 'onnx-community/Qwen2.5-0.5B-Instruct';
export const MODEL_REVISION = '22942cb7d7ba4cc81bb4673549ca4d4614469b5e';
export const MODEL_CACHE = 'transformers-cache';
export const MODEL_FILES = ['config.json', 'tokenizer.json', 'tokenizer_config.json', 'generation_config.json', 'onnx/model_q4.onnx'] as const;
export type ModelStorage = 'unknown' | 'available' | 'missing' | 'unavailable';
export const modelFileUrl = (file: string) => `https://huggingface.co/${MODEL_ID}/resolve/${MODEL_REVISION}/${file}`;

/** Best effort only: browsers may deny persistence or clear storage later. */
export function requestModelPersistence(): void {
  try { void globalThis.navigator?.storage?.persist?.().catch(() => false); } catch { /* optional browser capability */ }
}

/** Check the exact revision and required files; a UI flag alone is not proof. */
export async function inspectModelStorage(storage: Pick<CacheStorage, 'open'> | undefined): Promise<ModelStorage> {
  if (!storage) return 'unavailable';
  try {
    const cache = await storage.open(MODEL_CACHE);
    for (const file of MODEL_FILES) {
      const response = await cache.match(modelFileUrl(file));
      if (!response || !response.ok || response.type === 'opaque') return 'missing';
    }
    return 'available';
  } catch { return 'unavailable'; }
}

/** Store missing files directly from the response stream before allocating model memory. */
export async function ensureModelAssets(storage: Pick<CacheStorage, 'open'> | undefined, fetchFile: typeof fetch, onFile: (index: number, total: number, file: string) => void): Promise<void> {
  if (!storage) throw new Error('Model storage unavailable');
  let cache: Cache;
  try { cache = await storage.open(MODEL_CACHE); }
  catch { throw new Error('Model storage unavailable'); }
  for (let i = 0; i < MODEL_FILES.length; i++) {
    const file = MODEL_FILES[i]!;
    const url = modelFileUrl(file);
    const existing = await cache.match(url);
    if (existing?.ok && existing.type !== 'opaque') continue;
    onFile(i + 1, MODEL_FILES.length, file);
    const response = await fetchFile(url, { credentials: 'omit', referrerPolicy: 'no-referrer' });
    if (!response.ok || response.type === 'opaque') throw new Error('Model network response unavailable');
    try { await cache.put(url, response); }
    catch { throw new Error('Model storage write failed'); }
    if (!(await cache.match(url))) throw new Error('Model storage verification failed');
  }
}
