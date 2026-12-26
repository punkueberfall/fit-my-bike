import type { FrameSize } from '../core/bike.ts'

// Optional features. They run only with the user's own API key, which stays in this browser.
const KEY = 'fitmybike.anthropicKey'
const SESSION_FLAG = 'fitmybike.anthropicSessionOnly'
const MODEL_KEY = 'fitmybike.anthropicModel'

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024
const REQUEST_TIMEOUT_MS = 45_000

export const CLAUDE_MODELS = [
  { id: 'claude-sonnet-4-6', label: 'Claude Sonnet 4.6 (recommended · lower cost)' },
  { id: 'claude-opus-5-6', label: 'Claude Opus 5.6 (highest OCR accuracy)' },
] as const

const DEFAULT_MODEL = 'claude-sonnet-4-6'
const FALLBACK = { betas: ['server-side-fallback-2026-07-01' as const], fallbacks: 'default' as const }
const ALLOWED_MIME = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif'] as const)
type AllowedImageMime = 'image/png' | 'image/jpeg' | 'image/webp' | 'image/gif'

function readStore(kind: 'local' | 'session', k: string): string {
  try {
    const s = kind === 'local' ? globalThis.localStorage : globalThis.sessionStorage
    return s?.getItem(k) ?? ''
  } catch {
    return ''
  }
}

function writeStore(kind: 'local' | 'session', k: string, v: string | null) {
  try {
    const s = kind === 'local' ? globalThis.localStorage : globalThis.sessionStorage
    if (!s) return
    if (v) s.setItem(k, v)
    else s.removeItem(k)
  } catch {
    // Ignore restricted/private-mode storage errors.
  }
}

export const isSessionOnly = () => readStore('local', SESSION_FLAG) === '1'

export function setSessionOnly(sessionOnly: boolean) {
  const current = getKey()
  writeStore('local', SESSION_FLAG, sessionOnly ? '1' : null)
  if (sessionOnly) {
    writeStore('local', KEY, null)
    writeStore('session', KEY, current || null)
  } else {
    writeStore('session', KEY, null)
    writeStore('local', KEY, current || null)
  }
}

export const getKey = () => readStore('session', KEY) || readStore('local', KEY)

export function setKey(k: string) {
  const clean = k.trim()
  if (isSessionOnly()) {
    writeStore('local', KEY, null)
    writeStore('session', KEY, clean || null)
  } else {
    writeStore('session', KEY, null)
    writeStore('local', KEY, clean || null)
  }
}

export function clearKey() {
  writeStore('local', KEY, null)
  writeStore('session', KEY, null)
}

export const getModel = () => readStore('local', MODEL_KEY) || DEFAULT_MODEL
export const setModel = (model: string) => writeStore('local', MODEL_KEY, model.trim() || null)

export type AiError = 'key' | 'busy' | 'offline' | 'unsupported' | 'tooLarge' | 'timeout' | 'failed'

export function normalizeImageMime(file: Pick<File, 'type' | 'name'>): AllowedImageMime | null {
  const mime = file.type.toLowerCase().trim()
  if (ALLOWED_MIME.has(mime as AllowedImageMime)) return mime as AllowedImageMime
  const ext = file.name.toLowerCase().split('.').pop()
  if (ext === 'png') return 'image/png'
  if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg'
  if (ext === 'webp') return 'image/webp'
  if (ext === 'gif') return 'image/gif'
  return null
}

/** Prevent prompt-delimiter breakout when embedding JSON reports inside `<report>...</report>`. */
export function escapeReportXml(raw: string): string {
  return raw.replace(/<\/?report\b/gi, (m) => m.replace('<', '&lt;'))
}

function withTimeout(signal?: AbortSignal, ms = REQUEST_TIMEOUT_MS) {
  const controller = new AbortController()
  let timedOut = false
  const timer = setTimeout(() => { timedOut = true; controller.abort() }, ms)
  const onAbort = () => controller.abort()
  signal?.addEventListener('abort', onAbort, { once: true })
  return {
    signal: controller.signal,
    didTimeout: () => timedOut,
    cleanup: () => {
      clearTimeout(timer)
      signal?.removeEventListener('abort', onAbort)
    },
  }
}

async function connect() {
  const { default: Anthropic } = await import('@anthropic-ai/sdk')
  // The key belongs to the person using the page, so calling from the browser exposes nobody else's secret.
  const client = new Anthropic({ apiKey: getKey(), dangerouslyAllowBrowser: true, timeout: REQUEST_TIMEOUT_MS })
  const explain = (e: unknown, timedOut: boolean): AiError => {
    if (timedOut) return 'timeout'
    if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) return 'key'
    if (e instanceof Anthropic.RateLimitError) return 'busy'
    if (e instanceof Anthropic.APIConnectionTimeoutError) return 'timeout'
    if (e instanceof Anthropic.APIConnectionError) return 'offline'
    return 'failed'
  }
  return { client, explain }
}

const n = { type: 'number' } as const
const SCHEMA = {
  type: 'object',
  properties: {
    sizes: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          label: { type: 'string' }, stack: n, reach: n, headAngle: n, seatAngle: n, headTube: n, seatTube: n, topTube: n,
          chainstay: n, bbDrop: n, wheelbase: n, forkLength: n, forkRake: n, stem: n, barWidth: n, crank: n,
        },
        required: ['label'],
        additionalProperties: false,
      },
    },
  },
  required: ['sizes'],
  additionalProperties: false,
} as const

const toBase64 = (file: File) =>
  new Promise<string>((ok, fail) => {
    const r = new FileReader()
    r.onload = () => ok(String(r.result).split(',')[1])
    r.onerror = () => fail(r.error)
    r.readAsDataURL(file)
  })

/** Read a geometry chart from a picture. The caller shows the result for review before using it. */
export async function readChart(image: File, signal?: AbortSignal): Promise<FrameSize[] | { error: AiError }> {
  const mediaType = normalizeImageMime(image)
  if (!mediaType) return { error: 'unsupported' }
  if (image.size > MAX_IMAGE_BYTES) return { error: 'tooLarge' }
  const { client, explain } = await connect()
  const guard = withTimeout(signal)
  try {
    const { betaJSONSchemaOutputFormat } = await import('@anthropic-ai/sdk/helpers/beta/json-schema')
    const reply = await client.beta.messages.parse({
      ...FALLBACK,
      model: getModel(),
      max_tokens: 4096,
      messages: [{
        role: 'user',
        content: [
          { type: 'image', source: { type: 'base64', media_type: mediaType, data: await toBase64(image) } },
          {
            type: 'text',
            text: 'This is a bicycle geometry chart. Return every frame size with the values printed in the chart. '
              + 'Lengths in mm (convert cm), angles in degrees. topTube is the effective or horizontal top tube, seatTube its length. '
              + 'Leave out any value that is not printed or not clearly legible. Never estimate. '
              + 'If the picture has no geometry chart, return an empty list.',
          },
        ],
      }],
      output_config: { effort: 'medium', format: betaJSONSchemaOutputFormat(SCHEMA) },
    }, { signal: guard.signal })
    if (reply.stop_reason !== 'end_turn' || !reply.parsed_output) return { error: 'failed' }
    return reply.parsed_output.sizes as FrameSize[]
  } catch (e) {
    if (signal?.aborted) return { error: 'failed' }
    return { error: explain(e, guard.didTimeout()) }
  } finally {
    guard.cleanup()
  }
}

/** Answer a question about a finished report. The rules stay in charge: the reply may explain, not re-fit. */
export async function askAboutFit(
  question: string,
  report: string,
  language: 'de' | 'en',
  onText: (t: string) => void,
  signal?: AbortSignal,
): Promise<AiError | null> {
  const { client, explain } = await connect()
  const guard = withTimeout(signal)
  try {
    const stream = client.beta.messages.stream({
      ...FALLBACK,
      model: getModel(),
      max_tokens: 1024,
      output_config: { effort: 'low' },
      system: 'You explain a bike fit report to the rider. The report was calculated from cited rules. '
        + 'Explain its reasoning in plain words and stay with its numbers. Do not invent other target values or sources; '
        + 'when the report does not cover something, say so. For numbness that persists, sharp pain, swelling or pain off the bike, '
        + 'advise seeing a doctor or physiotherapist. Keep answers under 150 words. Use plain text without markdown formatting. '
        + `Answer in ${language === 'de' ? 'German' : 'English'}.\n\n<report>\n${escapeReportXml(report)}\n</report>`,
      messages: [{ role: 'user', content: question }],
    }, { signal: guard.signal })
    stream.on('text', onText)
    const done = await stream.finalMessage()
    return done.stop_reason === 'end_turn' ? null : 'failed'
  } catch (e) {
    if (signal?.aborted) return null
    return explain(e, guard.didTimeout())
  } finally {
    guard.cleanup()
  }
}
