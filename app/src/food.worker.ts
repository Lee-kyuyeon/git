/// <reference lib="webworker" />
import { env, pipeline } from '@huggingface/transformers';
import wasmUrl from '../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm?url';
import mjsUrl from '../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.mjs?url';
declare const self: DedicatedWorkerGlobalScope;
env.allowLocalModels = false;
env.useBrowserCache = true;
env.backends.onnx.wasm!.numThreads = 1;
env.backends.onnx.wasm!.wasmPaths = { mjs: mjsUrl, wasm: wasmUrl };
type Result = Array<{ label: string; score: number }>;
type Classifier = (image: Blob, opts: { top_k: number }) => Promise<Result>;
const loadPipeline = pipeline as unknown as (task: string, model: string, options: Record<string, unknown>) => Promise<Classifier>;
let classifier: Classifier | undefined;
self.onmessage = async (event: MessageEvent<{ type: 'load' | 'classify'; image?: Blob }>) => {
  try {
    if (event.data.type === 'load') {
      classifier = await loadPipeline('image-classification', 'onnx-community/swin-finetuned-food101-ONNX', { revision: 'e5e50bfc6425aa546f3b4421ca8bd79d0dd610b8', dtype: 'q8', device: 'wasm', progress_callback: (p: { progress?: number }) => { if (p.progress !== undefined) self.postMessage({ type: 'progress', value: p.progress }); } });
      env.allowRemoteModels = false;
      self.postMessage({ type: 'ready' });
    } else {
      if (!classifier || !event.data.image) throw new Error();
      self.postMessage({ type: 'result', values: await classifier(event.data.image, { top_k: 5 }) });
    }
  } catch { self.postMessage({ type: 'error' }); }
};
