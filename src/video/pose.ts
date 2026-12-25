import wasmLoaderPath from '@mediapipe/tasks-vision/wasm/vision_wasm_internal.js?url'
import wasmBinaryPath from '@mediapipe/tasks-vision/wasm/vision_wasm_internal.wasm?url'
import type { Frame } from './signal.ts'

const FPS = 30
export const MAX_SECONDS = 20

const once = (el: HTMLVideoElement, event: string) =>
  new Promise<void>((ok, fail) => {
    el.addEventListener(event, () => ok(), { once: true })
    el.addEventListener('error', () => fail(new Error('unreadable')), { once: true })
  })

/**
 * Track the rider through a clip. Steps frame by frame instead of playing, so a slow device gives
 * the same result as a fast one. Nothing is uploaded; model and runtime ship with the app.
 */
export async function trackVideo(
  file: File,
  opts: { start: number; onProgress: (share: number, video: HTMLVideoElement, frame?: Frame) => void; signal: AbortSignal },
): Promise<Frame[]> {
  const { PoseLandmarker } = await import('@mediapipe/tasks-vision')
  const load = (delegate: 'GPU' | 'CPU') =>
    PoseLandmarker.createFromOptions({ wasmLoaderPath, wasmBinaryPath }, {
      baseOptions: { modelAssetPath: new URL('models/pose_landmarker_heavy.task', document.baseURI).href, delegate },
      runningMode: 'VIDEO',
      numPoses: 1,
    })
  const model = await load('GPU').catch(() => load('CPU'))
  const video = document.createElement('video')
  const url = URL.createObjectURL(file)
  try {
    video.muted = true
    video.playsInline = true
    video.preload = 'auto'
    const ready = once(video, 'loadeddata')
    video.src = url
    await ready
    const end = Math.min(video.duration, opts.start + MAX_SECONDS)
    const frames: Frame[] = []
    for (let t = opts.start; t < end - 1 / FPS; t += 1 / FPS) {
      opts.signal.throwIfAborted()
      const seeked = once(video, 'seeked')
      video.currentTime = t
      await seeked
      const pose = model.detectForVideo(video, Math.round(t * 1000)).landmarks[0]
      const frame = pose && {
        t,
        points: pose.map((p) => ({ x: p.x * video.videoWidth, y: p.y * video.videoHeight, visibility: p.visibility })),
      }
      if (frame) frames.push(frame)
      opts.onProgress((t - opts.start) / (end - opts.start), video, frame)
    }
    return frames
  } finally {
    model.close()
    URL.revokeObjectURL(url)
  }
}
