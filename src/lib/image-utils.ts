/**
 * Image preprocessing / postprocessing utilities.
 *
 * Provides:
 *  - canvas helpers (loadImageToCanvas, resizeCanvas)
 *  - ONNX tensor preparation (imageDataToTensor, tensorToMask)
 *  - canvas-based fallback algorithms (demoRemoveBackground, denoise)
 */

// ─── Canvas helpers ─────────────────────────────────────────────────────────

/** Load a File or Blob onto a new canvas, returning the canvas + context. */
export function loadImageToCanvas(
  file: File | Blob,
): Promise<{ canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D }> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      URL.revokeObjectURL(url)
      const canvas = document.createElement('canvas')
      canvas.width = img.naturalWidth
      canvas.height = img.naturalHeight
      const ctx = canvas.getContext('2d')
      if (!ctx) { reject(new Error('Could not get 2D context')); return }
      ctx.drawImage(img, 0, 0)
      resolve({ canvas, ctx })
    }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Failed to load image')) }
    img.src = url
  })
}

/** Resize a canvas to the given dimensions using a temporary canvas. */
export function resizeImageData(
  source: ImageData,
  targetW: number,
  targetH: number,
): ImageData {
  const srcCanvas = document.createElement('canvas')
  srcCanvas.width = source.width
  srcCanvas.height = source.height
  srcCanvas.getContext('2d')!.putImageData(source, 0, 0)

  const dstCanvas = document.createElement('canvas')
  dstCanvas.width = targetW
  dstCanvas.height = targetH
  const dstCtx = dstCanvas.getContext('2d')!
  dstCtx.drawImage(srcCanvas, 0, 0, targetW, targetH)
  return dstCtx.getImageData(0, 0, targetW, targetH)
}

// ─── ONNX tensor helpers ─────────────────────────────────────────────────────

const IMAGENET_MEAN = [0.485, 0.456, 0.406]
const IMAGENET_STD  = [0.229, 0.224, 0.225]

/**
 * Convert an ImageData (HxW RGBA) to a CHW float32 tensor with
 * ImageNet normalisation. Optionally resize first.
 */
export function imageDataToFloat32(
  imageData: ImageData,
  targetH = 320,
  targetW = 320,
): Float32Array {
  const resized = resizeImageData(imageData, targetW, targetH)
  const { data } = resized
  const n = targetH * targetW
  const tensor = new Float32Array(3 * n)

  for (let i = 0; i < n; i++) {
    const r = data[i * 4]     / 255
    const g = data[i * 4 + 1] / 255
    const b = data[i * 4 + 2] / 255
    tensor[i]         = (r - IMAGENET_MEAN[0]) / IMAGENET_STD[0]
    tensor[n + i]     = (g - IMAGENET_MEAN[1]) / IMAGENET_STD[1]
    tensor[2 * n + i] = (b - IMAGENET_MEAN[2]) / IMAGENET_STD[2]
  }

  return tensor
}

/**
 * Convert a CHW float32 mask output (values in [0,1]) to an alpha channel
 * that can be applied to the original image.
 *
 * @param maskData  flat float32 array from ONNX output (after sigmoid)
 * @param maskH     mask height (same as model input height)
 * @param maskW     mask width
 * @param origW     original image width (mask will be scaled back up)
 * @param origH     original image height
 */
export function maskToAlpha(
  maskData: Float32Array,
  maskH: number,
  maskW: number,
  origW: number,
  origH: number,
): Uint8ClampedArray {
  // Write mask into a small canvas, then scale up
  const maskCanvas = document.createElement('canvas')
  maskCanvas.width = maskW
  maskCanvas.height = maskH
  const maskCtx = maskCanvas.getContext('2d')!
  const maskImgData = maskCtx.createImageData(maskW, maskH)

  for (let i = 0; i < maskH * maskW; i++) {
    const v = Math.max(0, Math.min(1, maskData[i]))
    const byte = Math.round(v * 255)
    maskImgData.data[i * 4]     = byte
    maskImgData.data[i * 4 + 1] = byte
    maskImgData.data[i * 4 + 2] = byte
    maskImgData.data[i * 4 + 3] = 255
  }
  maskCtx.putImageData(maskImgData, 0, 0)

  // Scale to original size
  const dstCanvas = document.createElement('canvas')
  dstCanvas.width = origW
  dstCanvas.height = origH
  const dstCtx = dstCanvas.getContext('2d')!
  dstCtx.drawImage(maskCanvas, 0, 0, origW, origH)
  return dstCtx.getImageData(0, 0, origW, origH).data
}

/**
 * Apply an alpha mask to an RGBA ImageData in-place.
 * `alphaChannel` is a flat Uint8 array (R channel of a grayscale mask image).
 */
export function applyAlphaMask(
  imageData: ImageData,
  alphaChannel: Uint8ClampedArray,
): ImageData {
  const result = new ImageData(
    new Uint8ClampedArray(imageData.data),
    imageData.width,
    imageData.height,
  )
  for (let i = 0; i < imageData.width * imageData.height; i++) {
    result.data[i * 4 + 3] = alphaChannel[i * 4] // R channel of the mask
  }
  return result
}

/** sigmoid(x) */
export function sigmoid(x: number): number {
  return 1 / (1 + Math.exp(-x))
}

/** Apply sigmoid element-wise to a Float32Array in-place. */
export function applysigmoid(arr: Float32Array): Float32Array {
  for (let i = 0; i < arr.length; i++) {
    arr[i] = sigmoid(arr[i])
  }
  return arr
}

// ─── Demo / fallback algorithms ──────────────────────────────────────────────

/**
 * Canvas-based background removal (demo mode — no ONNX model needed).
 *
 * Strategy:
 *  1. Sample the ~5% border of the image to estimate the background colour.
 *  2. For each pixel, compute Euclidean distance from background in RGB space.
 *  3. Threshold + smooth with a soft sigmoid to produce an alpha mask.
 *  4. Apply the mask to the original ImageData.
 */
export function demoRemoveBackground(imageData: ImageData): ImageData {
  const { data, width, height } = imageData
  const borderPx = Math.max(4, Math.floor(Math.min(width, height) * 0.05))

  // ── collect border samples ──────────────────────────────────────────────
  let rSum = 0, gSum = 0, bSum = 0, count = 0

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (x < borderPx || x >= width - borderPx ||
          y < borderPx || y >= height - borderPx) {
        const i = (y * width + x) * 4
        rSum += data[i]; gSum += data[i + 1]; bSum += data[i + 2]
        count++
      }
    }
  }

  const bgR = rSum / count
  const bgG = gSum / count
  const bgB = bSum / count

  // ── build alpha mask ────────────────────────────────────────────────────
  const result = new ImageData(new Uint8ClampedArray(data), width, height)

  for (let i = 0; i < width * height; i++) {
    const idx = i * 4
    const dr = data[idx]     - bgR
    const dg = data[idx + 1] - bgG
    const db = data[idx + 2] - bgB
    const dist = Math.sqrt(dr * dr + dg * dg + db * db)

    // Soft threshold: dist < 30 → near transparent, dist > 80 → near opaque
    const t = Math.max(0, Math.min(1, (dist - 30) / 50))
    // Smooth step
    const alpha = t * t * (3 - 2 * t)
    result.data[idx + 3] = Math.round(alpha * 255)
  }

  return featherMask(result, width, height)
}

/** Apply a simple box-blur to the alpha channel for feathered edges. */
function featherMask(imageData: ImageData, width: number, height: number): ImageData {
  const src = imageData.data
  const dst = new Uint8ClampedArray(src)
  const radius = 2

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let sum = 0, cnt = 0
      for (let dy = -radius; dy <= radius; dy++) {
        for (let dx = -radius; dx <= radius; dx++) {
          const ny = y + dy, nx = x + dx
          if (ny >= 0 && ny < height && nx >= 0 && nx < width) {
            sum += src[((ny * width + nx) * 4) + 3]
            cnt++
          }
        }
      }
      dst[(y * width + x) * 4 + 3] = Math.round(sum / cnt)
    }
  }

  return new ImageData(dst, width, height)
}

/**
 * Canvas-based image denoising (demo mode).
 *
 * Uses a simplified bilateral-filter approximation:
 *  - For each pixel, average nearby pixels that are within a colour threshold.
 *  - This preserves edges while smoothing flat regions.
 *
 * @param imageData  source image
 * @param strength   0 (none) → 1 (strong)
 */
export function denoise(imageData: ImageData, strength: number): ImageData {
  const { data, width, height } = imageData
  const result = new Uint8ClampedArray(data)

  const radius = Math.round(1 + strength * 3)          // 1-4 px
  const sigmaColor = 20 + strength * 60                // colour sigma
  const sigmaColorSq = sigmaColor * sigmaColor * 2

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const ci = (y * width + x) * 4
      const cr = data[ci], cg = data[ci + 1], cb = data[ci + 2]

      let rSum = 0, gSum = 0, bSum = 0, wSum = 0

      for (let dy = -radius; dy <= radius; dy++) {
        for (let dx = -radius; dx <= radius; dx++) {
          const ny = y + dy, nx = x + dx
          if (ny < 0 || ny >= height || nx < 0 || nx >= width) continue
          const ni = (ny * width + nx) * 4
          const nr = data[ni], ng = data[ni + 1], nb = data[ni + 2]
          const colorDiff = (nr - cr) ** 2 + (ng - cg) ** 2 + (nb - cb) ** 2
          const w = Math.exp(-colorDiff / sigmaColorSq)
          rSum += nr * w; gSum += ng * w; bSum += nb * w; wSum += w
        }
      }

      result[ci]     = Math.round(rSum / wSum)
      result[ci + 1] = Math.round(gSum / wSum)
      result[ci + 2] = Math.round(bSum / wSum)
      // alpha unchanged
    }
  }

  return new ImageData(result, width, height)
}

/** Export an ImageData as a PNG data-URL. */
export function imageDataToDataURL(imageData: ImageData): string {
  const canvas = document.createElement('canvas')
  canvas.width = imageData.width
  canvas.height = imageData.height
  canvas.getContext('2d')!.putImageData(imageData, 0, 0)
  return canvas.toDataURL('image/png')
}

/** Download a data-URL as a file. */
export function downloadDataURL(dataURL: string, filename: string) {
  const a = document.createElement('a')
  a.href = dataURL
  a.download = filename
  a.click()
}
