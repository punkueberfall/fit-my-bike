import type { FrameSize } from '../core/bike.ts'

// Optional features. They run only with the user's own API key, which stays in this browser.
const KEY = 'fitmybike.anthropicKey'
export const getKey = () => localStorage.getItem(KEY) ?? ''
export const setKey = (k: string) => (k ? localStorage.setItem(KEY, k.trim()) : localStorage.removeItem(KEY))

const MODEL = 'claude-opus-5-6'
const FALLBACK = { betas: ['server-side-fallback-2026-07-01' as const], fallbacks: 'default' as const }

export type AiError = 'key' | 'busy' | 'offline' | 'failed'

async function connect() {
  const { default: Anthropic } = await import('@anthropic-ai/sdk')
  // The key belongs to the person using the page, so calling from the browser exposes nobody else's secret.
  const client = new Anthropic({ apiKey: getKey(), dangerouslyAllowBrowser: true })
  const explain = (e: unknown): AiError => {
    if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) return 'key'
    if (e instanceof Anthropic.RateLimitError) return 'busy'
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
export async function readChart(image: File): Promise<FrameSize[] | { error: AiError }> {
  const { client, explain } = await connect()
  try {
    const { betaJSONSchemaOutputFormat } = await import('@anthropic-ai/sdk/helpers/beta/json-schema')
    const reply = await client.beta.messages.parse({
      ...FALLBACK,
      model: MODEL,
      max_tokens: 16000,
      messages: [{
        role: 'user',
        content: [
          { type: 'image', source: { type: 'base64', media_type: image.type as 'image/png', data: await toBase64(image) } },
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
    })
    if (reply.stop_reason !== 'end_turn' || !reply.parsed_output) return { error: 'failed' }
    return reply.parsed_output.sizes as FrameSize[]
  } catch (e) {
    return { error: explain(e) }
  }
}

/** Answer a question about a finished report. The rules stay in charge: the reply may explain, not re-fit. */
export async function askAboutFit(question: string, report: string, language: 'de' | 'en', onText: (t: string) => void): Promise<AiError | null> {
  const { client, explain } = await connect()
  try {
    const stream = client.beta.messages.stream({
      ...FALLBACK,
      model: MODEL,
      max_tokens: 16000,
      output_config: { effort: 'medium' },
      system: 'You explain a bike fit report to the rider. The report was calculated from cited rules. '
        + 'Explain its reasoning in plain words and stay with its numbers. Do not invent other target values or sources; '
        + 'when the report does not cover something, say so. For numbness that persists, sharp pain, swelling or pain off the bike, '
        + 'advise seeing a doctor or physiotherapist. Keep answers under 150 words. '
        + `Answer in ${language === 'de' ? 'German' : 'English'}.\n\n<report>\n${report}\n</report>`,
      messages: [{ role: 'user', content: question }],
    })
    stream.on('text', onText)
    const done = await stream.finalMessage()
    return done.stop_reason === 'end_turn' ? null : 'failed'
  } catch (e) {
    return explain(e)
  }
}
