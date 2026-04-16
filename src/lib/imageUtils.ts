/** Load a File into an HTMLImageElement */
export function fileToImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = url
  })
}

/** Resize an image to fit within maxDim while keeping aspect ratio */
export function resizeCanvas(img: HTMLImageElement, maxDim: number): HTMLCanvasElement {
  let { width, height } = img
  if (width > maxDim || height > maxDim) {
    const scale = maxDim / Math.max(width, height)
    width = Math.round(width * scale)
    height = Math.round(height * scale)
  }
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')!
  ctx.drawImage(img, 0, 0, width, height)
  return canvas
}

/** Get RGBA pixel data as Float32Array normalized to [0,1] */
export function canvasToFloat32(canvas: HTMLCanvasElement): { data: Float32Array; width: number; height: number } {
  const ctx = canvas.getContext('2d')!
  const { width, height } = canvas
  const imageData = ctx.getImageData(0, 0, width, height)
  const float32 = new Float32Array(3 * width * height)

  for (let i = 0; i < width * height; i++) {
    float32[i] = imageData.data[i * 4] / 255           // R
    float32[width * height + i] = imageData.data[i * 4 + 1] / 255  // G
    float32[2 * width * height + i] = imageData.data[i * 4 + 2] / 255 // B
  }

  return { data: float32, width, height }
}

/** Apply a single-channel mask to the original image, returning a transparent-bg canvas */
export function applyMask(
  original: HTMLCanvasElement,
  mask: Float32Array,
  maskW: number,
  maskH: number,
): string {
  const { width, height } = original
  const out = document.createElement('canvas')
  out.width = width
  out.height = height
  const ctx = out.getContext('2d')!
  ctx.drawImage(original, 0, 0)
  const imageData = ctx.getImageData(0, 0, width, height)

  // Resize mask if needed (nearest-neighbor)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const mx = Math.min(Math.floor((x / width) * maskW), maskW - 1)
      const my = Math.min(Math.floor((y / height) * maskH), maskH - 1)
      const alpha = mask[my * maskW + mx]
      const idx = (y * width + x) * 4
      imageData.data[idx + 3] = Math.round(alpha * 255)
    }
  }

  ctx.putImageData(imageData, 0, 0)
  return out.toDataURL('image/png')
}

/** Canvas to data URL */
export function canvasToDataUrl(canvas: HTMLCanvasElement): string {
  return canvas.toDataURL('image/png')
}
