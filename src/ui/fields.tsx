import { useEffect, useId, useState, type ReactNode } from 'react'
import { useTr } from './i18n.ts'

/** Number input that stores mm but may show cm. Empty means unknown. */
export function NumberField(p: {
  label: string; unit: 'cm' | 'mm' | '°'; value?: number; range: readonly [number, number]
  onChange: (v: number | undefined) => void; hint?: ReactNode; optional?: boolean; placeholder?: string
}) {
  const tr = useTr()
  const id = useId()
  const k = p.unit === 'cm' ? 10 : 1
  const show = (v?: number) => (v === undefined ? '' : String(Math.round((v / k) * 100) / 100))
  const [text, setText] = useState(show(p.value))
  useEffect(() => { if (Number(text.replace(',', '.')) * k !== p.value || !text) setText(show(p.value)) }, [p.value])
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
          onChange={(e) => {
            setText(e.target.value)
            const v = Number(e.target.value.replace(',', '.'))
            p.onChange(e.target.value.trim() === '' || !Number.isFinite(v) ? undefined : v * k)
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
