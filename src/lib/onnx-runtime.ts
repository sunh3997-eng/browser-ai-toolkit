/**
 * ONNX Runtime Web helpers
 * Handles WebGPU / WASM detection and session lifecycle.
 */
import * as ort from 'onnxruntime-web'

// Point to CDN-hosted WASM binaries so we don't need them in the repo.
// Switch to a local path if you need offline support.
const WASM_CDN = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.19.2/dist/'

export type ExecutionProvider = 'webgpu' | 'wasm'

export interface OrtSession {
  session: ort.InferenceSession
  executionProvider: ExecutionProvider
}

let _webGPUResult: ExecutionProvider | null = null

/** Detect whether WebGPU is available (cached after first check). */
export async function detectExecutionProvider(): Promise<ExecutionProvider> {
  if (_webGPUResult !== null) return _webGPUResult

  try {
    const nav = navigator as Navigator & { gpu?: { requestAdapter(): Promise<unknown | null> } }
    if (nav.gpu) {
      const adapter = await nav.gpu.requestAdapter()
      if (adapter) {
        _webGPUResult = 'webgpu'
        return 'webgpu'
      }
    }
  } catch {
    // WebGPU not available or blocked by permissions policy
  }

  _webGPUResult = 'wasm'
  return 'wasm'
}

/** One-time ONNX Runtime environment setup. */
function configureOrtEnv() {
  ort.env.wasm.wasmPaths = WASM_CDN
  // Allow multi-threading when SharedArrayBuffer is available
  ort.env.wasm.numThreads = typeof SharedArrayBuffer !== 'undefined'
    ? Math.min(navigator.hardwareConcurrency ?? 4, 4)
    : 1
}

/** Create an InferenceSession with the best available execution provider. */
export async function createOrtSession(modelPath: string): Promise<OrtSession> {
  configureOrtEnv()

  const ep = await detectExecutionProvider()

  const providers: ort.InferenceSession.ExecutionProviderConfig[] =
    ep === 'webgpu' ? ['webgpu', 'wasm'] : ['wasm']

  const session = await ort.InferenceSession.create(modelPath, {
    executionProviders: providers,
    graphOptimizationLevel: 'all',
  })

  return { session, executionProvider: ep }
}

/** Run a forward pass through the session. */
export async function runInference(
  session: ort.InferenceSession,
  inputs: Record<string, ort.Tensor>,
): Promise<Record<string, ort.Tensor>> {
  return session.run(inputs)
}

/** Build a float32 ONNX tensor from a plain Float32Array. */
export function buildTensor(
  data: Float32Array,
  shape: number[],
): ort.Tensor {
  return new ort.Tensor('float32', data, shape)
}
