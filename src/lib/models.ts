/**
 * Model registry — maps tool names to ONNX model URLs.
 * For the MVP we use lightweight models from Hugging Face / ONNX Model Zoo.
 * Users can also load local .onnx files.
 */

export interface ModelInfo {
  name: string
  url: string
  inputSize: number  // expected square input dimension
  description: string
}

export const MODELS: Record<string, ModelInfo> = {
  'rmbg-1.4': {
    name: 'RMBG 1.4 (BRIA)',
    url: 'https://huggingface.co/briaai/RMBG-1.4/resolve/main/onnx/model.onnx',
    inputSize: 1024,
    description: 'High-quality background removal model by BRIA AI',
  },
  'u2net-quant': {
    name: 'U2-Net (quantized)',
    url: 'https://huggingface.co/nicholaskuo/u2net_onnx/resolve/main/u2net_quant.onnx',
    inputSize: 320,
    description: 'Lightweight salient object detection model',
  },
}

export const DEFAULT_BG_REMOVAL_MODEL = 'u2net-quant'
