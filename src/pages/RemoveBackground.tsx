import { useState, useCallback } from 'react'
import * as ort from 'onnxruntime-web'
import Upload from '../components/Upload'
import ProcessingCanvas from '../components/ProcessingCanvas'
import { detectBackend } from '../lib/runtime'
import { fileToImage, resizeCanvas, canvasToFloat32, applyMask } from '../lib/imageUtils'
import { MODELS, DEFAULT_BG_REMOVAL_MODEL } from '../lib/models'

export default function RemoveBackground() {
  const [originalUrl, setOriginalUrl] = useState<string | null>(null)
  const [resultUrl, setResultUrl] = useState<string | null>(null)
  const [processing, setProcessing] = useState(false)
  const [progress, setProgress] = useState('')
  const [backend, setBackend] = useState<string>('detecting...')

  // Detect backend on mount
  useState(() => {
    detectBackend().then(b => setBackend(b))
  })

  const handleFile = useCallback(async (file: File) => {
    setResultUrl(null)
    setProcessing(true)

    try {
      // 1. Load image
      setProgress('Loading image...')
      const img = await fileToImage(file)
      const canvas = resizeCanvas(img, 1024)
      setOriginalUrl(canvas.toDataURL())

      const model = MODELS[DEFAULT_BG_REMOVAL_MODEL]

      // 2. Prepare input tensor
      setProgress('Preparing input...')
      const resized = resizeCanvas(img, model.inputSize)
      const { data, width, height } = canvasToFloat32(resized)
      const tensor = new ort.Tensor('float32', data, [1, 3, height, width])

      // 3. Load model
      setProgress(`Loading model (${model.name})...`)
      const ep = await detectBackend()
      const session = await ort.InferenceSession.create(model.url, {
        executionProviders: [ep === 'webgpu' ? 'webgpu' : 'wasm'],
      })

      // 4. Run inference
      setProgress('Running inference...')
      const inputName = session.inputNames[0]
      const results = await session.run({ [inputName]: tensor })
      const outputName = session.outputNames[0]
      const output = results[outputName]

      // 5. Apply mask
      setProgress('Applying mask...')
      const maskData = output.data as Float32Array
      // Normalize mask to [0,1]
      let min = Infinity, max = -Infinity
      for (let i = 0; i < maskData.length; i++) {
        if (maskData[i] < min) min = maskData[i]
        if (maskData[i] > max) max = maskData[i]
      }
      const normalized = new Float32Array(maskData.length)
      const range = max - min || 1
      for (let i = 0; i < maskData.length; i++) {
        normalized[i] = (maskData[i] - min) / range
      }

      const dims = output.dims
      const maskW = Number(dims[dims.length - 1])
      const maskH = Number(dims[dims.length - 2])
      const result = applyMask(canvas, normalized, maskW, maskH)
      setResultUrl(result)
    } catch (err) {
      console.error('Processing failed:', err)
      setProgress(`Error: ${err instanceof Error ? err.message : 'Unknown error'}`)
      return
    } finally {
      setProcessing(false)
    }
  }, [])

  return (
    <div className="max-w-5xl mx-auto py-12 px-4">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold">Remove Background</h1>
          <p className="text-gray-500 mt-1">Upload an image to remove its background — 100% client-side</p>
        </div>
        <span className="text-xs bg-gray-100 px-3 py-1 rounded-full text-gray-500">
          Backend: {backend}
        </span>
      </div>

      <Upload onFile={handleFile} label="Drop an image to remove its background" />
      <ProcessingCanvas
        originalUrl={originalUrl}
        resultUrl={resultUrl}
        processing={processing}
        progress={progress}
      />
    </div>
  )
}
