import type { FrontalResult, SideResult, VideoProblem } from '../core/videoTypes.ts'
import { analyseFrontal, analyseSide, type Frame } from './signal.ts'
import type { WorkerRequest, WorkerResponse } from './worker.ts'

let nextId = 1
type WorkerPayload =
  | { kind: 'side'; frames: Frame[]; crankLength: number }
  | { kind: 'frontal'; frames: Frame[]; bodyHeight: number }

function runInWorker<T>(req: WorkerPayload, signal?: AbortSignal): Promise<T> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(signal.reason ?? new DOMException('Aborted', 'AbortError'))
      return
    }
    const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
    const id = nextId++
    const cleanup = () => {
      signal?.removeEventListener('abort', onAbort)
      worker.terminate()
    }
    const onAbort = () => {
      cleanup()
      reject(signal?.reason ?? new DOMException('Aborted', 'AbortError'))
    }
    signal?.addEventListener('abort', onAbort, { once: true })
    worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
      if (event.data.id !== id) return
      cleanup()
      if ('error' in event.data) reject(new Error(event.data.error))
      else resolve(event.data.result as T)
    }
    worker.onerror = (err) => {
      cleanup()
      reject(err instanceof Error ? err : new Error(err.message || 'Worker error'))
    }
    worker.postMessage({ ...req, id } as WorkerRequest)
  })
}

export async function analyseSideAsync(
  frames: Frame[],
  crankLength: number,
  signal?: AbortSignal,
): Promise<SideResult | { problem: VideoProblem }> {
  if (typeof Worker === 'undefined') return analyseSide(frames, crankLength)
  try {
    return await runInWorker({ kind: 'side', frames, crankLength }, signal)
  } catch (e) {
    if (signal?.aborted) throw e
    return analyseSide(frames, crankLength)
  }
}

export async function analyseFrontalAsync(
  frames: Frame[],
  bodyHeight: number,
  signal?: AbortSignal,
): Promise<FrontalResult | { problem: VideoProblem }> {
  if (typeof Worker === 'undefined') return analyseFrontal(frames, bodyHeight)
  try {
    return await runInWorker({ kind: 'frontal', frames, bodyHeight }, signal)
  } catch (e) {
    if (signal?.aborted) throw e
    return analyseFrontal(frames, bodyHeight)
  }
}
