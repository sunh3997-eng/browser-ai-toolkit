import { useState, useCallback } from 'react'
import Upload from '../components/Upload'
import ProcessingCanvas from '../components/ProcessingCanvas'

export default function Denoise() {
  const [originalUrl, setOriginalUrl] = useState<string | null>(null)
  const [resultUrl, setResultUrl] = useState<string | null>(null)
  const [processing, setProcessing] = useState(false)
  const [progress, setProgress] = useState('')

  const handleFile = useCallback(async (file: File) => {
    setResultUrl(null)
    setProcessing(true)
    setProgress('Loading image...')

    try {
      const url = URL.createObjectURL(file)
      setOriginalUrl(url)

      // Demo: Apply a simple canvas-based smoothing filter
      // In production, this would load a real denoising ONNX model (e.g., NAFNet, SwinIR)
      setProgress('Applying denoising filter...')

      const img = new Image()
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve()
        img.onerror = reject
        img.src = url
      })

      const canvas = document.createElement('canvas')
      const maxDim = 1024
      let { width, height } = img
      if (width > maxDim || height > maxDim) {
        const scale = maxDim / Math.max(width, height)
        width = Math.round(width * scale)
        height = Math.round(height * scale)
      }
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')!

      // Simple box blur as demo denoising (real app would use ONNX model)
      ctx.filter = 'blur(0.5px)'
      ctx.drawImage(img, 0, 0, width, height)
      ctx.filter = 'none'

      // Sharpen pass using unsharp mask technique
      const tempCanvas = document.createElement('canvas')
      tempCanvas.width = width
      tempCanvas.height = height
      const tempCtx = tempCanvas.getContext('2d')!
      tempCtx.drawImage(img, 0, 0, width, height)
      const original = tempCtx.getImageData(0, 0, width, height)
      const blurred = ctx.getImageData(0, 0, width, height)

      const result = ctx.createImageData(width, height)
      const amount = 0.4
      for (let i = 0; i < original.data.length; i++) {
        result.data[i] = Math.max(0, Math.min(255,
          original.data[i] + amount * (original.data[i] - blurred.data[i])
        ))
      }
      // Keep alpha
      for (let i = 3; i < result.data.length; i += 4) {
        result.data[i] = 255
      }
      ctx.putImageData(result, 0, 0)

      setProgress('Done!')
      setResultUrl(canvas.toDataURL('image/png'))
    } catch (err) {
      setProgress(`Error: ${err instanceof Error ? err.message : 'Unknown error'}`)
    } finally {
      setProcessing(false)
    }
  }, [])

  return (
    <div className="max-w-5xl mx-auto py-12 px-4">
      <h1 className="text-3xl font-bold mb-2">Denoise / Sharpen</h1>
      <p className="text-gray-500 mb-8">
        Reduce noise and enhance image sharpness. Currently uses a canvas filter demo —
        ONNX model integration (NAFNet / SwinIR) coming in v0.2.
      </p>
      <Upload onFile={handleFile} label="Drop a noisy image to denoise" />
      <ProcessingCanvas
        originalUrl={originalUrl}
        resultUrl={resultUrl}
        processing={processing}
        progress={progress}
      />
    </div>
  )
}
