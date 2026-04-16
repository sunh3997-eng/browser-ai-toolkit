import * as ort from 'onnxruntime-web'

export type Backend = 'webgpu' | 'wasm'

/** Detect the best available ONNX Runtime backend */
export async function detectBackend(): Promise<Backend> {
  try {
    if ('gpu' in navigator) {
      const gpu = (navigator as unknown as { gpu: { requestAdapter(): Promise<unknown> } }).gpu
      const adapter = await gpu.requestAdapter()
      if (adapter) return 'webgpu'
    }
  } catch {
    // fall through
  }
  return 'wasm'
}

/** Create an ONNX inference session with the best backend */
export async function createSession(modelUrl: string, backend?: Backend): Promise<ort.InferenceSession> {
  const ep = backend ?? (await detectBackend())
  const options: ort.InferenceSession.SessionOptions = {
    executionProviders: [ep === 'webgpu' ? 'webgpu' : 'wasm'],
  }
  return ort.InferenceSession.create(modelUrl, options)
}
