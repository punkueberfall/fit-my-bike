import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { useTr } from './i18n.ts'

/** Parse a user-typed decimal string (allowing comma or minus) into stored units (`value * scale`). */
export function parseNumberInput(raw: string, scale: number): { value: number | undefined; intermediate: boolean } {
  const trimmed = raw.trim()
  if (trimmed === '') return { value: undefined, intermediate: false }
  if (/^[-−](?:[.,])?$/.test(trimmed) || /^[.,]$/.test(trimmed)) return { value: undefined, intermediate: true }
  const normalized = trimmed.replace('−', '-').replace(',', '.')
  const v = Number(normalized)
  if (!Number.isFinite(v)) return { value: undefined, intermediate: false }
  return { value: v * scale, intermediate: /[.,]\d*0*$/.test(trimmed) && normalized.endsWith('.') }
}

/** Number input that stores mm but may show cm. Empty means unknown. */
export function NumberField(p: {
  label: string; unit: 'cm' | 'mm' | '°'; value?: number; range: readonly [number, number]
  onChange: (v: number | undefined) => void; hint?: ReactNode; optional?: boolean; placeholder?: string
}) {
  const tr = useTr()
  const id = useId()
  const k = p.unit === 'cm' ? 10 : 1
  const show = (v?: number) => (v === undefined ? '' : String(Math.round((v / k) * 100) / 100))
  const [text, setText] = useState(() => show(p.value))
  const focused = useRef(false)

  useEffect(() => {
    if (focused.current) return
    setText(show(p.value))
  }, [p.value, k])

  const bad = p.value !== undefined && (p.value < p.range[0] || p.value > p.range[1])
  const errId = `${id}-err`
  const hintId = `${id}-hint`
  const describedBy = [bad ? errId : null, p.hint ? hintId : null].filter(Boolean).join(' ') || undefined

  return (
    <label className="field" htmlFor={id}>
      <span className="field-label">{p.label}{p.optional && <em> {tr('optional', 'optional')}</em>}</span>
      <span className={`input ${bad ? 'bad' : ''}`}>
        <input id={id} inputMode="decimal" value={text} placeholder={p.placeholder}
          aria-invalid={bad || undefined} aria-describedby={describedBy}
          onFocus={() => { focused.current = true }}
          onBlur={() => { focused.current = false; setText(show(p.value)) }}
          onChange={(e) => {
            const raw = e.target.value
            setText(raw)
            const parsed = parseNumberInput(raw, k)
            if (!parsed.intermediate || parsed.value !== undefined) p.onChange(parsed.value)
          }} />
        <span>{p.unit}</span>
      </span>
      {bad && <span id={errId} className="error" role="alert">{tr('Möglich sind', 'Possible values are')} {p.range[0] / k} {tr('bis', 'to')} {p.range[1] / k} {p.unit}.</span>}
      {p.hint && <span id={hintId} className="hint">{p.hint}</span>}
    </label>
  )
}

export function Choice<T extends string>(p: { label: string; value: T; options: [T, string, string?][]; onChange: (v: T) => void; hint?: ReactNode }) {
  const groupName = useId()
  return (
    <fieldset className="choice">
      <legend>{p.label}</legend>
      {p.hint && <p className="hint">{p.hint}</p>}
      <div className="options">
        {p.options.map(([v, name, detail]) => (
          <label key={v} className={v === p.value ? 'on' : ''}>
            <input type="radio" name={groupName} value={v} checked={v === p.value} onChange={() => p.onChange(v)} />
            <b>{name}</b>{detail && <small>{detail}</small>}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
