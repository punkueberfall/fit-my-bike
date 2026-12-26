import type { FrontalResult, SideResult, VideoProblem } from '../core/videoTypes.ts'
import { analyseFrontal, analyseSide, type Frame } from './signal.ts'

export type WorkerRequest =
  | { id: number; kind: 'side'; frames: Frame[]; crankLength: number }
  | { id: number; kind: 'frontal'; frames: Frame[]; bodyHeight: number }

export type WorkerResponse =
  | { id: number; result: SideResult | FrontalResult | { problem: VideoProblem } }
  | { id: number; error: string }

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
  const req = event.data
  try {
    const result = req.kind === 'side'
      ? analyseSide(req.frames, req.crankLength)
      : analyseFrontal(req.frames, req.bodyHeight)
    const msg: WorkerResponse = { id: req.id, result }
    self.postMessage(msg)
  } catch (err) {
    const msg: WorkerResponse = { id: req.id, error: err instanceof Error ? err.message : String(err) }
    self.postMessage(msg)
  }
}
