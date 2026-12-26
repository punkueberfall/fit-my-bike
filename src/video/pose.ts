import type { PoseLandmarker } from '@mediapipe/tasks-vision'
import wasmLoaderPath from '@mediapipe/tasks-vision/wasm/vision_wasm_internal.js?url'
import wasmBinaryPath from '@mediapipe/tasks-vision/wasm/vision_wasm_internal.wasm?url'
import type { Frame } from './signal.ts'

const FPS = 30
export const MAX_SECONDS = 20
const IDLE_RELEASE_MS = 5 * 60_000

const once = (el: HTMLVideoElement, event: string, signal?: AbortSignal) =>
  new Promise<void>((ok, fail) => {
    if (signal?.aborted) { fail(signal.reason ?? new DOMException('Aborted', 'AbortError')); return }
    const done = () => { cleanup(); ok() }
    const err = () => { cleanup(); fail(new Error('unreadable')) }
    const aborted = () => { cleanup(); fail(signal?.reason ?? new DOMException('Aborted', 'AbortError')) }
    const cleanup = () => {
      el.removeEventListener(event, done)
      el.removeEventListener('error', err)
      signal?.removeEventListener('abort', aborted)
    }
    el.addEventListener(event, done, { once: true })
    el.addEventListener('error', err, { once: true })
    signal?.addEventListener('abort', aborted, { once: true })
  })

async function createLandmarker(): Promise<PoseLandmarker> {
  const { PoseLandmarker: Ctor } = await import('@mediapipe/tasks-vision')
  const load = (delegate: 'GPU' | 'CPU') =>
    Ctor.createFromOptions({ wasmLoaderPath, wasmBinaryPath }, {
      baseOptions: { modelAssetPath: new URL('models/pose_landmarker_heavy.task', document.baseURI).href, delegate },
      runningMode: 'VIDEO',
      numPoses: 1,
    })
  return load('GPU').catch(() => load('CPU'))
}

interface PooledModel {
  model: PoseLandmarker
  inUse: boolean
  lastTimestampMs: number
}

let cached: Promise<PooledModel> | null = null
let idleTimer: ReturnType<typeof setTimeout> | null = null

function clearIdleTimer() {
  if (idleTimer !== null) {
    clearTimeout(idleTimer)
    idleTimer = null
  }
}

function scheduleIdleRelease() {
  clearIdleTimer()
  idleTimer = setTimeout(() => { releasePoseModel() }, IDLE_RELEASE_MS)
}

/** Release the cached MediaPipe PoseLandmarker model to free WASM/GPU memory. */
export function releasePoseModel() {
  clearIdleTimer()
  const current = cached
  cached = null
  if (current) {
    void current.then((entry) => { if (!entry.inUse) entry.model.close() }).catch(() => {})
  }
}

async function acquireModel(): Promise<{ entry: PooledModel; owned: boolean }> {
  clearIdleTimer()
  if (!cached) {
    cached = createLandmarker().then((model) => ({ model, inUse: false, lastTimestampMs: 0 }))
  }
  try {
    const entry = await cached
    if (!entry.inUse) {
      entry.inUse = true
      return { entry, owned: false }
    }
  } catch (e) {
    cached = null
    throw e
  }
  // Concurrent clip tracking uses a dedicated instance so MediaPipe VIDEO timestamps stay monotonic.
  const model = await createLandmarker()
  return { entry: { model, inUse: true, lastTimestampMs: 0 }, owned: true }
}

/**
 * Track the rider through a clip. Steps frame by frame instead of playing, so a slow device gives
 * the same result as a fast one. Nothing is uploaded; model and runtime ship with the app.
 */
export async function trackVideo(
  file: File,
  opts: { start: number; onProgress: (share: number, video: HTMLVideoElement, frame?: Frame) => void; signal: AbortSignal },
): Promise<Frame[]> {
  opts.signal.throwIfAborted()
  const { entry, owned } = await acquireModel()
  const video = document.createElement('video')
  const url = URL.createObjectURL(file)
  try {
    video.muted = true
    video.playsInline = true
    video.preload = 'auto'
    const ready = once(video, 'loadeddata', opts.signal)
    video.src = url
    await ready

    if (!video.videoWidth || !video.videoHeight) throw new Error('unreadable')

    const finiteDuration = Number.isFinite(video.duration) && video.duration > 0
    const end = finiteDuration ? Math.min(video.duration, opts.start + MAX_SECONDS) : opts.start + MAX_SECONDS
    const span = end - opts.start
    if (span <= 1 / FPS) return []

    const frames: Frame[] = []
    let prevActualTime = -1
    for (let t = opts.start; t < end - 1 / FPS; t += 1 / FPS) {
      opts.signal.throwIfAborted()
      const seeked = once(video, 'seeked', opts.signal)
      video.currentTime = t
      await seeked
      if (!finiteDuration && (video.ended || (prevActualTime >= 0 && Math.abs(video.currentTime - prevActualTime) < 1e-4))) {
        break
      }
      prevActualTime = video.currentTime
      const nextTs = Math.max(entry.lastTimestampMs + 1, Math.round((t - opts.start) * 1000) + entry.lastTimestampMs + 33)
      entry.lastTimestampMs = nextTs
      const pose = entry.model.detectForVideo(video, nextTs).landmarks[0]
      const frame = pose && {
        t,
        points: pose.map((p) => ({ x: p.x * video.videoWidth, y: p.y * video.videoHeight, visibility: p.visibility })),
      }
      if (frame) frames.push(frame)
      opts.onProgress(Math.min(1, Math.max(0, (t - opts.start) / span)), video, frame)
    }
    return frames
  } finally {
    entry.inUse = false
    if (owned) entry.model.close()
    else scheduleIdleRelease()
    URL.revokeObjectURL(url)
  }
}
