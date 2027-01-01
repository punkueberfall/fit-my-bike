import { useEffect, useRef, useState } from 'react'
import { useTr } from './i18n.ts'

interface HeroProps {
  bikeCount: number
  brandCount: number
  ready: boolean
  onStart: () => void
}

/**
 * Authored editorial masthead with a procedural aerodynamic streamline canvas.
 * Zero external dependencies, GPU-composited reveals, pauses off-screen & under reduced motion.
 */
export function Hero({ bikeCount, brandCount, ready, onStart }: HeroProps) {
  const tr = useTr()
  const sectionRef = useRef<HTMLElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const ctaRef = useRef<HTMLButtonElement>(null)
  const [loaded, setLoaded] = useState(
    () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
  )

  useEffect(() => {
    if (loaded) return
    let inner = 0
    const outer = requestAnimationFrame(() => {
      inner = requestAnimationFrame(() => setLoaded(true))
    })
    return () => {
      cancelAnimationFrame(outer)
      cancelAnimationFrame(inner)
    }
  }, [loaded])

  /* Procedural Wind-Tunnel / Cadence Streamline Canvas */
  useEffect(() => {
    const section = sectionRef.current
    const canvas = canvasRef.current
    if (!section || !canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    const finePointer = window.matchMedia?.('(hover: hover) and (pointer: fine)').matches ?? false
    const darkMedia = window.matchMedia?.('(prefers-color-scheme: dark)')
    const dpr = Math.min(window.devicePixelRatio || 1, 2)

    let cw = 0
    let ch = 0
    let rafId = 0
    let visible = true
    let px = 0.72
    let py = 0.44
    let tx = 0.72
    let ty = 0.44

    const isDark = () => {
      const attr = document.documentElement.getAttribute('data-theme')
      if (attr === 'dark') return true
      if (attr === 'light') return false
      return darkMedia?.matches ?? false
    }

    const draw = (t: number) => {
      ctx.clearRect(0, 0, cw, ch)
      const dark = isDark()
      const lines = 13
      const stepX = Math.max(14, Math.floor(cw / 68))

      px += (tx - px) * 0.045
      py += (ty - py) * 0.045

      /* Subtle geometric protractor arc on the right (biomechanical goniometer motif) */
      const cx = cw * 0.82
      const cy = ch * 0.56
      const arcR = Math.min(cw * 0.24, ch * 0.62)
      ctx.save()
      ctx.strokeStyle = dark ? 'rgba(46, 226, 196, 0.11)' : 'rgba(6, 116, 99, 0.10)'
      ctx.lineWidth = 1
      ctx.setLineDash([4, 6])
      ctx.beginPath()
      ctx.arc(cx, cy, arcR, Math.PI * 0.88, Math.PI * 1.92)
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(cx, cy, arcR * 0.66, Math.PI * 0.95, Math.PI * 1.85)
      ctx.stroke()
      ctx.setLineDash([])
      ctx.restore()

      /* Laminar aerodynamic streamlines */
      for (let i = 0; i < lines; i++) {
        const frac = i / (lines - 1)
        const baseY = ch * (0.14 + frac * 0.74)
        const isGiro = i === 4 || i === 9
        const edgeFade = 1 - Math.abs(frac - 0.5) * 0.72
        const alpha = (dark ? (isGiro ? 0.16 : 0.17) : (isGiro ? 0.13 : 0.14)) * edgeFade

        ctx.beginPath()
        ctx.strokeStyle = isGiro
          ? (dark ? `rgba(255, 110, 164, ${alpha.toFixed(3)})` : `rgba(190, 18, 89, ${alpha.toFixed(3)})`)
          : (dark ? `rgba(46, 226, 196, ${alpha.toFixed(3)})` : `rgba(6, 116, 99, ${alpha.toFixed(3)})`)
        ctx.lineWidth = i % 4 === 0 ? 1.35 : 0.85

        for (let x = 0; x <= cw + stepX; x += stepX) {
          const nx = x / cw
          const dx = nx - px
          const dy = baseY / ch - py
          const dist2 = dx * dx + dy * dy
          const foil = Math.exp(-dist2 * 6.5) * (dark ? -26 : -20)
          const w1 = Math.sin(nx * 4.8 + t * 0.34 + i * 0.38) * 14
          const w2 = Math.cos(nx * 9.6 - t * 0.22 + i * 0.62) * 5.5
          const camber = Math.sin(nx * Math.PI) * -16 * (1 - frac)
          const y = baseY + w1 + w2 + camber + foil
          if (x === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
        ctx.stroke()
      }
    }

    const resize = () => {
      const r = section.getBoundingClientRect()
      cw = Math.max(320, Math.floor(r.width))
      ch = Math.max(260, Math.floor(r.height))
      canvas.width = Math.floor(cw * dpr)
      canvas.height = Math.floor(ch * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      if (reduced) draw(8)
    }

    const tick = (now: number) => {
      if (!visible || document.hidden) {
        rafId = 0
        return
      }
      draw(now * 0.001)
      rafId = requestAnimationFrame(tick)
    }

    const start = () => {
      if (reduced) {
        draw(8)
        return
      }
      if (!rafId && visible && !document.hidden) rafId = requestAnimationFrame(tick)
    }

    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(section)

    const io = new IntersectionObserver(
      (entries) => {
        visible = Boolean(entries[0]?.isIntersecting)
        if (visible) start()
        else if (rafId) {
          cancelAnimationFrame(rafId)
          rafId = 0
        }
      },
      { threshold: 0.01 },
    )
    io.observe(section)

    const onMove = (e: PointerEvent) => {
      const r = section.getBoundingClientRect()
      tx = Math.min(1, Math.max(0, (e.clientX - r.left) / Math.max(1, r.width)))
      ty = Math.min(1, Math.max(0, (e.clientY - r.top) / Math.max(1, r.height)))
    }
    if (finePointer && !reduced) section.addEventListener('pointermove', onMove, { passive: true })

    const onVis = () => {
      if (document.hidden && rafId) {
        cancelAnimationFrame(rafId)
        rafId = 0
      } else if (!document.hidden) start()
    }
    document.addEventListener('visibilitychange', onVis)

    const repaint = () => { if (reduced) draw(8) }
    darkMedia?.addEventListener('change', repaint)
    const mo = new MutationObserver(repaint)
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })

    start()

    return () => {
      if (rafId) cancelAnimationFrame(rafId)
      ro.disconnect()
      io.disconnect()
      mo.disconnect()
      darkMedia?.removeEventListener('change', repaint)
      document.removeEventListener('visibilitychange', onVis)
      section.removeEventListener('pointermove', onMove)
    }
  }, [])

  /* Subtle desktop-only magnetic hover on primary CTA */
  useEffect(() => {
    const btn = ctaRef.current
    if (!btn) return
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    const fine = window.matchMedia?.('(hover: hover) and (pointer: fine)').matches ?? false
    if (reduced || !fine) return

    const onMove = (e: PointerEvent) => {
      const r = btn.getBoundingClientRect()
      const dx = ((e.clientX - (r.left + r.width * 0.5)) / (r.width * 0.5)) * 3.5
      const dy = ((e.clientY - (r.top + r.height * 0.5)) / (r.height * 0.5)) * 2.5
      btn.style.transform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0)`
    }
    const onLeave = () => { btn.style.transform = '' }
    btn.addEventListener('pointermove', onMove)
    btn.addEventListener('pointerleave', onLeave)
    return () => {
      btn.removeEventListener('pointermove', onMove)
      btn.removeEventListener('pointerleave', onLeave)
    }
  }, [])

  return (
    <section ref={sectionRef} id="top" className={`hero ${loaded ? 'is-loaded' : ''}`} aria-labelledby="hero-title">
      <canvas ref={canvasRef} className="aero-canvas" aria-hidden="true" />
      <div className="hero-inner">
        <div className="hero-meta-row">
          <span className="hero-status">
            <span className="pulse-dot" aria-hidden="true" />
            {tr('100 % im Browser · Kein Video-Upload · Open Source', '100% In-Browser · Zero Uploads · Open Source')}
          </span>
          <span className="hero-disciplines">{tr('Rennrad · Gravel · Triathlon', 'Road · Gravel · Triathlon')}</span>
        </div>

        <h1 id="hero-title" className="hero-display">
          <span className="line-mask">
            <span className="line-inner">{tr('Pose-KI misst.', 'Pose AI measures.')}</span>
          </span>
          <span className="line-mask">
            <span className="line-inner hero-accent-line">{tr('Belegte Regeln entscheiden.', 'Cited rules decide.')}</span>
          </span>
        </h1>

        <div className="hero-split">
          <p className="hero-lead">
            {tr(
              'Ein einheitliches 2D-/3D-Kinematikmodell, lokale MediaPipe-Videoanalyse und transparente Literaturregeln mit Evidenzgrad A bis D — direkt auf deinem Gerät, ohne Konto.',
              'One unified 2D/3D kinematic model, on-device MediaPipe video analysis, and transparent literature rules graded A to D — running entirely on your device, account-free.',
            )}
          </p>
          <div className="hero-actions">
            <button ref={ctaRef} type="button" className="primary btn-magnetic hero-cta" onClick={onStart}>
              <span>{ready ? tr('Weiter im Fit-Studio', 'Continue Fit Studio') : tr('Fit-Studio starten', 'Start Fit Studio')}</span>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M8 3.25v9.5M3.75 8.5 8 12.75l4.25-4.25" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <a className="hero-ghost" href="#architecture">
              {tr('Methodik & Datenschutz', 'Evidence & Privacy')}
            </a>
          </div>
        </div>

        <div className="telemetry-ribbon" aria-label={tr('Systemkennzahlen', 'System specifications')}>
          <div className="telemetry-cell">
            <span className="telemetry-val">{bikeCount} / {brandCount}</span>
            <span className="telemetry-lbl">{tr('Räder & Marken · Herstellerdaten', 'Bikes & Brands · Maker Charts')}</span>
          </div>
          <div className="telemetry-cell">
            <span className="telemetry-val">A – D</span>
            <span className="telemetry-lbl">{tr('Evidenzgrad je Empfehlung', 'Evidence Grade Per Rule')}</span>
          </div>
          <div className="telemetry-cell">
            <span className="telemetry-val">0 KB</span>
            <span className="telemetry-lbl">{tr('Video-Upload · Strict CSP', 'Video Upload · Strict CSP')}</span>
          </div>
          <div className="telemetry-cell">
            <span className="telemetry-val">2D + 3D</span>
            <span className="telemetry-lbl">{tr('Echtzeit-Kinematik & HUD', 'Live Kinematics & HUD')}</span>
          </div>
        </div>
      </div>
    </section>
  )
}
