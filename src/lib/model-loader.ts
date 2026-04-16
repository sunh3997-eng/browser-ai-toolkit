/**
 * Model loader with IndexedDB cache and download progress.
 *
 * Models are stored as ArrayBuffers in IndexedDB so subsequent page loads
 * skip the network fetch entirely.
 */

const DB_NAME = 'browser-ai-toolkit'
const DB_VERSION = 1
const STORE = 'models'

export interface DownloadProgress {
  loaded: number   // bytes downloaded
  total: number    // total bytes (0 if unknown)
  percent: number  // 0-100
}

export type ProgressCallback = (p: DownloadProgress) => void

// ─── IndexedDB helpers ─────────────────────────────────────────────────────

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = (e) => {
      const db = (e.target as IDBOpenDBRequest).result
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE)
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function getFromCache(key: string): Promise<ArrayBuffer | null> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly')
    const req = tx.objectStore(STORE).get(key)
    req.onsuccess = () => resolve((req.result as ArrayBuffer | undefined) ?? null)
    req.onerror = () => reject(req.error)
  })
}

async function saveToCache(key: string, data: ArrayBuffer): Promise<void> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite')
    tx.objectStore(STORE).put(data, key)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}

export async function clearModelCache(key?: string): Promise<void> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite')
    if (key) {
      tx.objectStore(STORE).delete(key)
    } else {
      tx.objectStore(STORE).clear()
    }
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}

// ─── Fetch with progress ────────────────────────────────────────────────────

async function fetchWithProgress(
  url: string,
  onProgress?: ProgressCallback,
): Promise<ArrayBuffer> {
  const response = await fetch(url)

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText} — ${url}`)
  }

  const contentLength = response.headers.get('content-length')
  const total = contentLength ? parseInt(contentLength, 10) : 0

  if (!response.body) {
    // Fallback: read all at once (no progress)
    const buf = await response.arrayBuffer()
    onProgress?.({ loaded: buf.byteLength, total: buf.byteLength, percent: 100 })
    return buf
  }

  const reader = response.body.getReader()
  const chunks: Uint8Array[] = []
  let loaded = 0

  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    chunks.push(value)
    loaded += value.length
    onProgress?.({
      loaded,
      total,
      percent: total > 0 ? Math.round((loaded / total) * 100) : 0,
    })
  }

  // Concatenate chunks into a single ArrayBuffer
  const result = new Uint8Array(loaded)
  let offset = 0
  for (const chunk of chunks) {
    result.set(chunk, offset)
    offset += chunk.length
  }
  return result.buffer
}

// ─── Public API ─────────────────────────────────────────────────────────────

export interface LoadModelOptions {
  /** Skip the IndexedDB cache (force re-download). */
  forceDownload?: boolean
  /** Called during download with progress updates. */
  onProgress?: ProgressCallback
}

/**
 * Load a model as an ArrayBuffer URL suitable for `InferenceSession.create()`.
 * 1. Check IndexedDB cache.
 * 2. If missing, fetch from `modelPath` with progress tracking.
 * 3. Save to cache.
 * 4. Return an object URL pointing to the buffer.
 */
export async function loadModel(
  modelPath: string,
  options: LoadModelOptions = {},
): Promise<string> {
  const cacheKey = modelPath

  if (!options.forceDownload) {
    const cached = await getFromCache(cacheKey)
    if (cached) {
      const blob = new Blob([cached], { type: 'application/octet-stream' })
      return URL.createObjectURL(blob)
    }
  }

  // Fetch from network
  const buffer = await fetchWithProgress(modelPath, options.onProgress)

  // Persist to cache
  try {
    await saveToCache(cacheKey, buffer)
  } catch {
    // Cache write failed (storage quota, private browsing) — continue anyway
  }

  const blob = new Blob([buffer], { type: 'application/octet-stream' })
  return URL.createObjectURL(blob)
}

/**
 * Check whether a model is available (cached or accessible via fetch HEAD).
 * Returns `'cached'`, `'available'`, or `'unavailable'`.
 */
export async function checkModelStatus(
  modelPath: string,
): Promise<'cached' | 'available' | 'unavailable'> {
  const cached = await getFromCache(modelPath)
  if (cached) return 'cached'

  try {
    const res = await fetch(modelPath, { method: 'HEAD' })
    return res.ok ? 'available' : 'unavailable'
  } catch {
    return 'unavailable'
  }
}
