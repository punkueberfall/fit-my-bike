import { bikePoints, handPoint, SADDLE_NOSE_TO_SEAT, saddleSeat, type Discipline, type FrameSize, type Setup } from './bike.ts'
import { clamp, rad, type Point } from './math.ts'
import { handFor, hipPoint, segments, stroke, upperBody, type Body, type Segments } from './rider.ts'
import type { FrontalResult, SideResult } from './videoTypes.ts'

// Every target below comes from docs/evidence.md. Keys name the sources listed there.
// Grades: A several studies or a review, B single studies, C fitter consensus, D weak or assumed.

export type Text = { de: string; en: string }
export type Grade = 'A' | 'B' | 'C' | 'D'
export type Pain = 'kneeFront' | 'kneeBack' | 'kneeOutside' | 'kneeInside' | 'lowBack' | 'neck' | 'hands' | 'saddle' | 'feet'

export interface Rider {
  discipline: Discipline
  goal: 'comfort' | 'performance'
  body: Body
  /** Bone to bone across the shoulders, mm. */
  shoulderWidth?: number
  hamstrings: 'low' | 'normal' | 'high'
  hips: 'restricted' | 'free'
  pains: Pain[]
  redFlag: boolean
}

export interface Advice {
  id: string
  /** change: do it. check: look at it, no clear verdict. keep: fine as it is. info: good to know. */
  status: 'change' | 'check' | 'keep' | 'info'
  title: Text
  /** Short value line, e.g. "724 mm". */
  current?: string
  target: Text
  /** What this setting does and why it matters. */
  why: Text
  /** Why this verdict for this rider. */
  reason: Text
  how?: Text
  grade: Grade
  sources: string[]
}

const t = (de: string, en: string): Text => ({ de, en })
const same = (s: string): Text => t(s, s)
const mm = (v: number) => `${Math.round(v)} mm`
const signed = (v: number) => `${v > 0 ? '+' : '−'}${Math.abs(Math.round(v))} mm`
const has = (r: Rider, ...p: Pain[]) => p.some((x) => r.pains.includes(x))

export const ELBOW = 25
export const KNEE_RANGE = [30, 40] as const
/** Dynamic knee flexion targets at max extension / BDC by intensity (Swart & Holliday 2019, Millour et al. 2019). */
export function kneeRange(r: Pick<Rider, 'goal'>): readonly [number, number] {
  return r.goal === 'comfort' ? [33, 43] : [30, 40]
}
export const KNEE_TOP_LIMIT = 115
const SHOULDER_LIMIT = 90
/** Hip, shoulder joint, elbow on aero bars. Fitters who measure at the collarbone quote 80 to 85° for the same posture. */
const AERO_SHOULDER = 90
/** Arm pads relative to the top of the head tube: what the makers' own cockpits allow (CANYON-PADS). */
const PADS = { up: [90, 205], ahead: [-50, 90] } as const
/** Reach of 50 trained men, 35.9 ± 1.2 % of height; two standard deviations either side. */
const REACH = { mid: 0.359, low: 0.335, high: 0.383 }
/**
 * Saddle-to-bar drop of the same group, 13.0 ± 3.6 % of saddle height. Their average is the limit
 * for comfort (about 100 mm for tall riders, as textbooks give), two standard deviations for performance.
 */
const DROP = { mid: 0.13, comfort: 0.13, performance: 0.202 }
/** The model cannot resolve less than this, so a smaller miss is never called a fault. */
const TRUNK_TOLERANCE = 3

export function trunkRange(r: Pick<Rider, 'discipline' | 'goal'>): { low: number; high: number; grade: Grade; sources: string[] } {
  if (r.discipline === 'tri') return r.goal === 'performance'
    ? { low: 20, high: 25, grade: 'C', sources: ['COUZENS', 'FINTEL14'] }
    : { low: 25, high: 35, grade: 'C', sources: ['COUZENS', 'FINTEL14'] }
  if (r.discipline === 'gravel') return { low: 45, high: 55, grade: 'D', sources: ['CW-GRAVEL', 'HOLL21'] }
  return r.goal === 'performance'
    ? { low: 30, high: 45, grade: 'C', sources: ['HOLL21'] }
    : { low: 45, high: 55, grade: 'C', sources: ['HOLL21', 'PRIEGO17'] }
}

/** Mobility and pain pick the half of the range. They never produce millimetres on their own. */
function trunkTarget(r: Rider) {
  const { low, high } = trunkRange(r)
  const upright = r.hamstrings === 'low' || r.hips === 'restricted' || has(r, 'lowBack', 'neck', 'hands')
  // At 30° the model puts the pads level with the saddle, while fitters report 100 to 200 mm of drop
  // for age groupers. The low end of the range is where both sources come closest.
  if (r.discipline === 'tri' && r.goal === 'comfort') return upright ? 30 : low
  const share = upright ? 0.8 : r.hamstrings === 'high' && r.goal === 'performance' ? 0.3 : 0.5
  return low + (high - low) * share
}

export function saddleHeightStart(inseam: number, crank: number) {
  const values = [0.883 * inseam, 1.095 * inseam - crank]
  return { start: (values[0] + values[1]) / 2, low: Math.min(...values) - 5, high: Math.max(...values) + 5 }
}

/** Crank length to start from when the rider names none. Not a target: length barely affects power. */
const typicalCrank = (height: number) => (height < 1650 ? 165 : height < 1830 ? 170 : 172.5)

export function startSetup(r: Rider, f: FrameSize): Setup {
  const crank = f.crank ?? typicalCrank(r.body.height)
  const saddleHeight = Math.round(saddleHeightStart(r.body.inseam, crank).start)
  const saddleSetback = Math.round(r.discipline === 'tri' ? saddleHeight * Math.cos(rad(78)) - SADDLE_NOSE_TO_SEAT : saddleHeight * 0.103)
  const seg = segments(r.body)
  const pad = handFor(seg, hipPoint(seg, saddleSeat({ saddleHeight, saddleSetback })), trunkTarget(r), AERO_SHOULDER, ELBOW, true)
  return {
    saddleHeight, saddleSetback, crank,
    spacers: 15, stem: f.stem ?? 100, stemAngle: -6,
    barWidth: r.shoulderWidth ?? f.barWidth ?? 420,
    padStack: Math.round(pad.y - 30), padReach: Math.round(pad.x),
  }
}

export interface Position {
  seg: Segments
  trunk: number
  shoulder: number
  kneeMin: number
  kneeMax: number
  hipTop: number
  drop: number
  /** Reference line to bar clamp, share of body height. */
  reach: number
  hand: Point
  reachable: boolean
}

export function position(r: Pick<Rider, 'discipline' | 'body'>, f: FrameSize, s: Setup): Position {
  const seg = segments(r.body)
  const p = bikePoints(f, s, r.discipline)
  const hip = hipPoint(seg, p.seat)
  const hand = handPoint(p, r.discipline)
  const u = upperBody(seg, hip, hand, ELBOW, r.discipline === 'tri')
  const st = stroke(seg, hip, u.shoulder, s.crank)
  return {
    seg, trunk: u.trunkAngle, shoulder: u.shoulderAngle,
    kneeMin: st.kneeFlexionMin, kneeMax: st.kneeFlexionMax, hipTop: st.hipAngleMin,
    drop: p.seat.y - (r.discipline === 'tri' ? p.pads.y : p.barClamp.y),
    reach: (p.barClamp.x + p.barClamp.y / Math.tan(rad(74))) / r.body.height,
    hand, reachable: u.reachable && st.reachable,
  }
}

/** How far a cockpit is outside the ranges. 0 = everything fits; the parts say in which direction. */
function misfit(r: Rider, p: Position, saddleHeight: number) {
  const { low, high } = trunkRange(r)
  const below = Math.max(0, low - TRUNK_TOLERANCE - p.trunk)
  const above = Math.max(0, p.trunk - high - TRUNK_TOLERANCE)
  const long = Math.max(0, (p.reach - REACH.high) * 200, p.shoulder - SHOULDER_LIMIT)
  const short = Math.max(0, (REACH.low - p.reach) * 200)
  const deep = Math.max(0, (p.drop / saddleHeight - DROP[r.goal]) * 100)
  return { below, above, long, short, deep, total: below + above + long + short + deep + (p.reachable ? 0 : 50) }
}

const STEMS = [80, 90, 100, 110, 120, 130]
const SPACERS = [0, 5, 10, 15, 20, 25, 30]

/** Smallest cockpit change that brings the rider into range; the closest one when nothing does. */
function bestCockpit(r: Rider, f: FrameSize, s: Setup) {
  const before = misfit(r, position(r, f, s), s.saddleHeight)
  let best = { setup: s, left: before, cost: before.total < 0.5 ? 0 : before.total * 10 }
  for (const stem of STEMS) for (const spacers of SPACERS) for (const stemAngle of [-6, 6]) {
    const setup = { ...s, stem, spacers, stemAngle }
    const left = misfit(r, position(r, f, setup), s.saddleHeight)
    const effort = Math.abs(stem - s.stem) / 10 + Math.abs(spacers - s.spacers) / 10 + (stemAngle === s.stemAngle ? 0 : 1.5)
    const cost = (left.total < 0.5 ? 0 : left.total * 10) + effort
    if (cost < best.cost) best = { setup, left, cost }
  }
  return { ...best, before }
}

/** Distance from the middle of a range: 0 in the middle, 1 at either end. */
const off = (v: number, [lo, hi]: readonly [number, number]) => Math.abs(v - (lo + hi) / 2) / ((hi - lo) / 2)
const within = (v: number, range: readonly [number, number]) => off(v, range) <= 1

export interface SizeAdvice { size: FrameSize; setup: Setup; position: Position; fits: boolean; score: number; note: Text }

/** Rank the sizes of a frame: the best one fits with an ordinary stem and a few spacers. */
export function rankSizes(r: Rider, sizes: FrameSize[]): SizeAdvice[] {
  const goal = trunkTarget(r)
  return sizes.map((size) => {
    const base = startSetup(r, size)
    let best: SizeAdvice | null = null
    const options = r.discipline === 'tri'
      ? [base]
      : STEMS.flatMap((stem) => SPACERS.map((spacers) => ({ ...base, stem, spacers })))
    for (const setup of options) {
      const p = position(r, size, setup)
      const m = misfit(r, p, setup.saddleHeight)
      // On aero bars the pads are placed freely; what counts is how far they end up from the frame.
      const score = r.discipline === 'tri'
        ? off(setup.padStack - size.stack, PADS.up) * 5 + off(setup.padReach - size.reach, PADS.ahead) * 5
        : m.total * 5
          // Racers are compared by the drop trained riders use, everyone else by trunk angle.
          + (r.goal === 'performance' && r.discipline === 'road' ? Math.abs(p.drop / setup.saddleHeight - DROP.mid) * 100 : Math.abs(p.trunk - goal)) + Math.abs(p.reach - REACH.mid) * 150 + Math.abs(setup.stem - 105) / 10 + Math.max(0, setup.spacers - 20) / 5
      const fits = r.discipline === 'tri' ? within(setup.padStack - size.stack, PADS.up) && within(setup.padReach - size.reach, PADS.ahead) : m.total < 0.5
      const seatpost = setup.saddleHeight - (size.seatTube ?? 0)
      const tooTall = size.seatTube !== undefined && seatpost < 90
      if (!best || score < best.score) best = {
        size, setup, position: p, fits: fits && !tooTall, score: score + (tooTall ? 100 : 0),
        note: tooTall
          ? t('Das Sitzrohr ist zu lang für deine Sattelhöhe.', 'The seat tube is too long for your saddle height.')
          : r.discipline === 'tri'
            ? t(`Pads ${mm(setup.padStack - size.stack)} über und ${mm(Math.abs(setup.padReach - size.reach))} ${setup.padReach < size.reach ? 'hinter' : 'vor'} dem Steuerrohr. Vergleiche das mit dem Verstellbereich, den der Hersteller für diese Größe angibt.`, `Pads ${mm(setup.padStack - size.stack)} above and ${mm(Math.abs(setup.padReach - size.reach))} ${setup.padReach < size.reach ? 'behind' : 'ahead of'} the head tube. Compare this with the range the maker states for this size.`)
            : t(`Vorbau ${setup.stem} mm, ${setup.spacers} mm Spacer, Rumpf ${Math.round(p.trunk)}°.`, `${setup.stem} mm stem, ${setup.spacers} mm spacers, trunk ${Math.round(p.trunk)}°.`),
      }
    }
    return best!
  }).sort((a, b) => a.score - b.score)
}

export interface FitResult { advice: Advice[]; before: Position; after: Position; recommended: Setup }

const steps = (delta: number): Text => Math.abs(delta) <= 5
  ? t('In Schritten von 2 mm ändern, nach jeder Änderung ein bis zwei Ausfahrten testen.', 'Move in 2 mm steps and ride once or twice after each one.')
  : t('Nicht auf einmal: höchstens 5 mm pro Schritt, dazwischen fahren. Sattelhöhe vorher markieren.', 'Not in one go: 5 mm per step at most, with rides in between. Mark the old position first.')

/** Saddle movement that changes the knee by a given angle, from the leg as two rigid links. */
export function kneeToSaddle(seg: Segments, from: number, to: number) {
  const leg = (flex: number) => Math.sqrt(seg.thigh ** 2 + seg.shank ** 2 + 2 * seg.thigh * seg.shank * Math.cos(rad(flex)))
  return leg(to) - leg(from)
}

function saddleHeight(r: Rider, s: Setup, known: boolean, seg: Segments, video?: SideResult): { advice: Advice; value: number } {
  const est = saddleHeightStart(r.body.inseam, s.crank)
  const base = {
    id: 'saddleHeight',
    title: t('Sattelhöhe', 'Saddle height'),
    current: known ? mm(s.saddleHeight) : undefined,
    why: t(
      'Die wichtigste Einstellung am Rad. Sie bestimmt, wie weit sich das Knie streckt. Zu hoch: Das Becken kippt, die Kniekehle wird gezerrt. Zu tief: Knie und Hüfte beugen sich stark, der vordere Oberschenkel ermüdet früher.',
      'The most important setting on the bike. It decides how far the knee straightens. Too high: the pelvis rocks and the back of the knee is strained. Too low: knee and hip bend a lot and the front of the thigh tires sooner.',
    ),
  }
  if (video) {
    const k = Math.round(video.kneeFlexionMin.value)
    const [low, high] = kneeRange(r)
    const target = (v: number) => t(`${mm(v)} (${signed(v - s.saddleHeight)})`, `${mm(v)} (${signed(v - s.saddleHeight)})`)
    const sources = ['SWART19', 'MILLOUR19', 'BINI22', 'BINI23b', 'CW-SH']
    const grade: Grade = 'A'
    if (k < low) {
      const v = Math.round(s.saddleHeight + clamp(kneeToSaddle(seg, k, low + 3), -20, 0))
      return { value: v, advice: { ...base, status: 'change', grade, sources, target: target(v), how: steps(v - s.saddleHeight),
        reason: t(`Im Video streckst du das Knie bis auf ${k}° Beugung. Empfohlen sind ${low} bis ${high}° (${r.goal === 'comfort' ? 'moderate Intensität / Komfort' : 'hohe Intensität / Tempo'}). Die Kamera-Auswertung zeigt das Knie eher zu stark gebeugt als zu gestreckt, der Befund „zu hoch“ ist deshalb belastbar.`,
          `On video your knee straightens to ${k}° of flexion. ${low} to ${high}° is recommended (${r.goal === 'comfort' ? 'moderate intensity / comfort' : 'high intensity / speed'}). Camera tracking tends to read the knee as too bent, not too straight, so "too high" is a solid finding.`) } }
    }
    const lowSign = known && s.saddleHeight < est.low ? t('Deine Sattelhöhe liegt auch unter dem Bereich aus deiner Schrittlänge.', 'Your saddle is also below the range that follows from your inseam.')
      : has(r, 'kneeFront') ? t('Dazu passen deine Beschwerden vorn am Knie.', 'Your pain at the front of the knee points the same way.') : null
    if (k > high + 6 && lowSign) {
      const v = Math.round(s.saddleHeight + clamp(kneeToSaddle(seg, k, high - 2), 0, 20))
      return { value: v, advice: { ...base, status: 'change', grade, sources, target: target(v), how: steps(v - s.saddleHeight),
        reason: t(`Im Video bleibt das Knie unten bei ${k}° Beugung, empfohlen sind ${low} bis ${high}°. ${lowSign.de}`, `On video the knee stays bent at ${k}° at the bottom; ${low} to ${high}° is recommended. ${lowSign.en}`) } }
    }
    if (k > high) return { value: s.saddleHeight, advice: { ...base, status: 'check', grade, sources, target: t('Vorerst so lassen', 'Leave it for now'),
      reason: t(`Gemessen: ${k}° Beugung unten, empfohlen sind ${low} bis ${high}°. Die Pose-AI liest das Knie aber systematisch zu stark gebeugt, und ein zweites Anzeichen für einen zu tiefen Sattel fehlt. Allein deshalb solltest du ihn nicht höher stellen.`,
        `Measured: ${k}° of flexion at the bottom; ${low} to ${high}° is recommended. But pose tracking reads the knee as too bent, and there is no second sign of a low saddle. Do not raise it on this alone.`),
      how: t('Wenn du es testen willst: 2 mm höher, zwei Ausfahrten, dann mit gleicher Kameraposition neu filmen.', 'To test it: 2 mm up, two rides, then film again from the same camera position.') } }
    return { value: s.saddleHeight, advice: { ...base, status: 'keep', grade, sources, target: t('Passt', 'Good'),
      reason: t(`Im Video streckst du das Knie bis auf ${k}° Beugung. Das liegt im empfohlenen Bereich von ${low} bis ${high}°.`, `On video your knee straightens to ${k}° of flexion, inside the recommended ${low} to ${high}°.`) } }
  }
  const sources = ['CW-SH', 'FERRER12', 'PEVELER07', 'ENCARN21', 'BINI22']
  const caveat = t(' Schrittlängen-Formeln sind nur ein Startwert: In Studien lag damit ein großer Teil der Fahrer außerhalb des Zielwinkels. Genauer wird es mit der Videoanalyse.',
    ' Inseam formulas are only a starting point: in studies they left a large share of riders outside the target angle. Video analysis is more precise.')
  const start = Math.round(est.start)
  if (!known) return { value: start, advice: { ...base, status: 'info', grade: 'B', sources, target: same(mm(start)),
    how: t('Von der Mitte des Tretlagers entlang des Sitzrohrs bis zur Satteloberkante messen.', 'Measure from the centre of the bottom bracket along the seat tube to the top of the saddle.'),
    reason: t(`Startwert aus deiner Schrittlänge (${mm(r.body.inseam)}) und ${s.crank} mm Kurbel. Zwei gängige Formeln ergeben ${Math.round(est.low + 5)} bis ${Math.round(est.high - 5)} mm.${caveat.de}`,
      `Starting value from your inseam (${mm(r.body.inseam)}) and ${s.crank} mm cranks. Two common formulas give ${Math.round(est.low + 5)} to ${Math.round(est.high - 5)} mm.${caveat.en}`) } }
  const nudge = has(r, 'kneeBack') && s.saddleHeight > est.start ? -3 : has(r, 'kneeFront') && s.saddleHeight < est.start ? 3 : 0
  const outside = s.saddleHeight < est.low || s.saddleHeight > est.high
  if (!outside && !nudge) return { value: s.saddleHeight, advice: { ...base, status: 'keep', grade: 'B', sources, target: t('So lassen', 'Leave it'),
    reason: t(`Dein Sattel liegt im Bereich, der zu deiner Schrittlänge passt (${Math.round(est.low)} bis ${Math.round(est.high)} mm).${caveat.de}`, `Your saddle is inside the range that matches your inseam (${Math.round(est.low)} to ${Math.round(est.high)} mm).${caveat.en}`) } }
  const v = outside ? start : s.saddleHeight + nudge
  return { value: v, advice: { ...base, status: 'change', grade: outside ? 'B' : 'C', sources: outside ? sources : ['CW-KNEE', 'RBR', 'BRANCO23'],
    target: same(`${mm(v)} (${signed(v - s.saddleHeight)})`), how: steps(v - s.saddleHeight),
    reason: outside
      ? t(`Dein Sattel ist ${s.saddleHeight > est.high ? 'höher' : 'tiefer'} als der Bereich, der zu deiner Schrittlänge passt (${Math.round(est.low)} bis ${Math.round(est.high)} mm).${caveat.de}`,
        `Your saddle is ${s.saddleHeight > est.high ? 'higher' : 'lower'} than the range that matches your inseam (${Math.round(est.low)} to ${Math.round(est.high)} mm).${caveat.en}`)
      : nudge > 0
        ? t('Die Höhe liegt im Bereich, aber in der unteren Hälfte, und du hast Schmerzen vorn am Knie. Ein etwas höherer Sattel ist der erste Test. Der Zusammenhang ist in Studien umstritten, also genau beobachten.', 'The height is in range but in the lower half, and the front of your knee hurts. A slightly higher saddle is the first thing to test. Studies disagree on this link, so watch closely.')
        : t('Die Höhe liegt im Bereich, aber in der oberen Hälfte, und du hast Schmerzen in der Kniekehle. Häufige Ursache ist ein zu hoher Sattel, deshalb zuerst etwas tiefer.', 'The height is in range but in the upper half, and the back of your knee hurts. A saddle that is too high is a common cause, so go slightly lower first.') } }
}

function setback(r: Rider, s: Setup, known: boolean, height: number): { advice: Advice; value: number } {
  const tri = r.discipline === 'tri'
  const at = (angle: number) => height * Math.cos(rad(angle)) - SADDLE_NOSE_TO_SEAT
  const range = tri ? [at(80), at(76)] : [height * 0.08, height * 0.126]
  const middle = Math.round(tri ? at(78) : height * 0.103)
  const outside = known && (s.saddleSetback < range[0] || s.saddleSetback > range[1])
  const text = `${Math.round(range[0])} – ${Math.round(range[1])} mm`
  const base = {
    id: 'setback',
    title: t('Sattel vor/zurück', 'Saddle fore-aft'),
    current: known ? mm(s.saddleSetback) : undefined,
    why: tri
      ? t('Auf dem Triathlonrad sitzt du weiter vorn. Das öffnet die Hüfte, obwohl der Oberkörper tief ist, und hat in einer kleinen Studie das Laufen danach verbessert.', 'On a triathlon bike you sit further forward. It opens the hip although the torso is low, and in one small study it improved the run afterwards.')
      : t('Verteilt dein Gewicht zwischen Sattel und Händen und verändert den Hüftwinkel. Ein Knielot „Knie über Pedalachse“ ist nur eine Gewohnheit, kein biomechanisches Gesetz.', 'Shares your weight between saddle and hands and changes the hip angle. The "knee over pedal spindle" plumb line is a habit, not a law of biomechanics.'),
    how: t('Waagerecht von der Sattelspitze bis zum Lot durch das Tretlager messen, positiv heißt dahinter. Nach jeder Änderung die Sattelhöhe neu prüfen.', 'Measure horizontally from the saddle nose to a plumb line through the bottom bracket; positive means behind it. Check saddle height again after every change.'),
    grade: (tri ? 'C' : 'D') as Grade,
    sources: tri ? ['HEIL95', 'GARSIDE00', 'ROADMAN', 'BISI12'] : ['HOLL21', 'KOPS', 'BINI13', 'CW-SH'],
  }
  if (!known) return { value: middle, advice: { ...base, status: 'info', target: same(`${middle} mm (${text})`),
    reason: tri ? t('Entspricht einem effektiven Sitzwinkel von 78°, der Mitte des üblichen Bereichs von 76 bis 80°.', 'Equals an effective seat angle of 78°, the middle of the usual 76 to 80°.')
      : t('Startwert aus Messungen an 50 trainierten Fahrern (rund 10 % der Sattelhöhe). Ein belegtes Optimum gibt es nicht.', 'Starting value measured on 50 trained riders (about 10 % of saddle height). There is no proven optimum.') } }
  if (!outside) return { value: s.saddleSetback, advice: { ...base, status: 'keep', target: t('So lassen', 'Leave it'),
    reason: t(`Liegt im üblichen Bereich (${text}).`, `Inside the usual range (${text}).`) } }
  return { value: s.saddleSetback, advice: { ...base, status: 'check', target: t(`Üblich: ${text}`, `Usual: ${text}`),
    reason: tri ? t('Du sitzt außerhalb des üblichen Bereichs von 76 bis 80° effektivem Sitzwinkel. Prüfe, ob du wirklich an dieser Stelle auf dem Sattel sitzt.', 'You sit outside the usual effective seat angle of 76 to 80°. Check that this is really where you sit on the saddle.')
      : t('Das ist ungewöhnlich, aber nicht automatisch falsch: Der Bereich beschreibt, was trainierte Fahrer nutzen, nicht was optimal ist. Ändere es nur, wenn du ständig auf dem Sattel rutschst oder zu viel Druck auf den Händen hast.', 'That is unusual but not automatically wrong: the range describes what trained riders use, not what is optimal. Change it only if you keep sliding on the saddle or carry too much weight on your hands.') } }
}

function cockpit(r: Rider, f: FrameSize, s: Setup, known: boolean, video?: SideResult): { advice: Advice[]; setup: Setup } {
  const { low, high, grade, sources } = trunkRange(r)
  const now = position(r, f, s)
  const trunk = Math.round(video ? video.trunkAngle.value : now.trunk)
  const seen = video ? t('gemessen', 'measured') : t('berechnet', 'calculated')
  const why = r.discipline === 'tri'
    ? t('Die Armpads tragen deinen Oberkörper und bestimmen, wie tief du liegst. Tiefer spart Luftwiderstand, kostet aber Kraft und Komfort. Unter 30 km/h ist eine aufrechtere Position meist besser.', 'The arm pads carry your upper body and decide how low you lie. Lower saves drag but costs power and comfort. Below 30 km/h a more upright position is usually better.')
    : t('Höhe und Entfernung des Lenkers bestimmen, wie weit du dich nach vorn beugst. Zu tief oder zu weit belastet Nacken, Rücken und Sattelbereich. Zu hoch oder zu nah bremst durch mehr Luftwiderstand und staucht Arme und Schultern.', 'Bar height and distance decide how far you lean forward. Too low or too far loads neck, back and saddle area. Too high or too close costs speed and jams arms and shoulders.')
  const title = r.discipline === 'tri' ? t('Position der Armpads', 'Arm pad position') : t('Lenkerposition', 'Handlebar position')
  const base = { id: 'cockpit', title, why, grade, sources: [...sources, ...(r.discipline === 'tri' ? ['ST-COCKPIT', 'BIKEFIT', 'ROADMAN'] : ['LER'])] }
  const rangeText = t(`Ziel für dich: ${low} bis ${high}° Rumpfwinkel.`, `Your target: ${low} to ${high}° trunk angle.`)

  if (r.discipline === 'tri') {
    const seg = now.seg
    const pad = handFor(seg, hipPoint(seg, saddleSeat(s)), trunkTarget(r), AERO_SHOULDER, ELBOW, true)
    const goal = { ...s, padStack: Math.round(pad.y - 30), padReach: Math.round(pad.x) }
    const ok = known && trunk >= low - TRUNK_TOLERANCE && trunk <= high + TRUNK_TOLERANCE && Math.abs(now.shoulder - AERO_SHOULDER) <= 10
    const target = `Stack ${goal.padStack} · Reach ${goal.padReach} mm`
    const current = known ? `Stack ${s.padStack} · Reach ${s.padReach} mm` : undefined
    return { setup: ok ? s : goal, advice: [{ ...base, current, status: ok ? 'keep' : known ? 'change' : 'info', target: ok ? t('So lassen', 'Leave it') : same(target),
      reason: ok ? t(`Rumpfwinkel ${seen.de}: ${trunk}°. ${rangeText.de}`, `Trunk angle ${seen.en}: ${trunk}°. ${rangeText.en}`)
        : t(`${known ? `Rumpfwinkel ${seen.de}: ${trunk}°. ` : ''}${rangeText.de} Der Oberarm soll fast senkrecht auf dem Pad stehen, damit der Knochen trägt und nicht der Muskel.`, `${known ? `Trunk angle ${seen.en}: ${trunk}°. ` : ''}${rangeText.en} The upper arm should stand almost upright on the pad, so bone carries the weight and not muscle.`),
      how: t('Stack und Reach der Padmitte ab Tretlagermitte messen. Erst die Höhe in Schritten von 5 bis 10 mm ändern, dann den Abstand. Auf der Rolle 20 Minuten halten können, bevor es tiefer geht.', 'Measure stack and reach of the pad centre from the bottom bracket. Change height first in 5 to 10 mm steps, then distance. Be able to hold it for 20 minutes on the trainer before going lower.') }] }
  }

  const best = bestCockpit(r, f, s)
  const after = position(r, f, best.setup)
  const moved = best.setup.stem !== s.stem || best.setup.spacers !== s.spacers || best.setup.stemAngle !== s.stemAngle
  const parts = (x: Setup): Text => t(`Vorbau ${x.stem} mm (${x.stemAngle > 0 ? '+' : '−'}${Math.abs(x.stemAngle)}°), Spacer ${x.spacers} mm`, `Stem ${x.stem} mm (${x.stemAngle > 0 ? '+' : '−'}${Math.abs(x.stemAngle)}°), spacers ${x.spacers} mm`)
  const m = best.before
  const cause = m.above > 0 ? t('Du sitzt aufrechter, als es zu deinem Ziel passt.', 'You sit more upright than your goal calls for.')
    : m.below > 0 ? t('Du bist tiefer gebeugt, als es zu deinem Ziel passt.', 'You are bent lower than your goal calls for.')
      : m.long > 0 ? t('Der Lenker ist für deine Größe weit weg.', 'The bar is far away for your height.')
        : m.short > 0 ? t('Der Lenker ist für deine Größe sehr nah.', 'The bar is very close for your height.')
          : m.deep > 0 ? t('Der Lenker liegt sehr weit unter dem Sattel.', 'The bar is very far below the saddle.') : t('', '')
  const list: Advice[] = []
  const measured = video && (trunk < low - TRUNK_TOLERANCE || trunk > high + TRUNK_TOLERANCE)
  const effect = t(` Damit ändert sich der berechnete Rumpfwinkel von ${Math.round(now.trunk)} auf ${Math.round(after.trunk)}°.`, ` This moves the calculated trunk angle from ${Math.round(now.trunk)} to ${Math.round(after.trunk)}°.`)
  list.push({ ...base, current: known ? `${s.stem} mm · ${s.spacers} mm` : undefined,
    status: moved ? (known ? 'change' : 'info') : measured ? 'check' : known ? 'keep' : 'info',
    target: moved || !known ? parts(best.setup) : measured ? t('Nochmals messen', 'Measure again') : t('So lassen', 'Leave it'),
    reason: t(`${known ? `Rumpfwinkel ${seen.de}: ${trunk}°. ` : ''}${rangeText.de} ${moved && known ? cause.de + effect.de : measured ? 'Rechnung und Video passen nicht zusammen. Prüfe zuerst deine eingegebenen Maße und die Kameraposition.' : ''}`.trim(),
      `${known ? `Trunk angle ${seen.en}: ${trunk}°. ` : ''}${rangeText.en} ${moved && known ? cause.en + effect.en : measured ? 'Calculation and video disagree. First check the measurements you entered and the camera position.' : ''}`.trim()),
    how: moved ? t('Zuerst Spacer umsetzen, das kostet nichts. Erst danach einen anderen Vorbau kaufen. Bei voll integrierten Cockpits vorher prüfen, was der Hersteller erlaubt.', 'Move spacers first, that is free. Only then buy a different stem. With fully integrated cockpits, check what the manufacturer allows.') : undefined })
  if (best.left.total >= 0.5) {
    const l = best.left
    const de = [l.above && 'zu hoch', (l.below || l.deep) && 'zu tief', l.long && 'zu lang', l.short && 'zu kurz'].filter(Boolean).join(' und ')
    const en = [l.above && 'too high', (l.below || l.deep) && 'too low', l.long && 'too long', l.short && 'too short'].filter(Boolean).join(' and ')
    list.push({ id: 'frame', status: 'check', title: t('Rahmengröße', 'Frame size'), target: t(`Rahmen vorn ${de}`, `Front end ${en}`), grade: 'C', sources: ['ROADCC-STEM', 'HOLL21'],
      why: t('Vorbau und Spacer gleichen nur kleine Unterschiede aus. Reicht der übliche Bereich nicht, ist der Rahmen das Problem und nicht der Vorbau.', 'Stem and spacers only cover small differences. When the usual range is not enough, the frame is the problem, not the stem.'),
      reason: t('Auch mit 80 bis 130 mm Vorbau und bis zu 30 mm Spacern kommst du auf diesem Rahmen nicht in deinen Zielbereich.', 'Even with an 80 to 130 mm stem and up to 30 mm of spacers this frame does not reach your target range.') })
  }
  return { advice: list, setup: best.setup }
}

function crank(r: Rider, s: Setup, p: Position, video?: SideResult): Advice {
  const knee = Math.round(video ? video.kneeFlexionMax.value : p.kneeMax)
  const tight = knee > KNEE_TOP_LIMIT
  const asked = tight || r.hips === 'restricted'
  const shorter = Math.max(150, s.crank - 5)
  return {
    id: 'crank', title: t('Kurbellänge', 'Crank length'), current: `${s.crank} mm`,
    status: asked ? 'check' : 'keep', grade: 'B', sources: ['FERRER17', 'REYNOLDS26', 'BARRATT11', 'BFA'],
    target: asked ? t(`${shorter} mm erwägen`, `Consider ${shorter} mm`) : t('So lassen', 'Leave it'),
    why: t('Kürzere Kurbeln machen am oberen Totpunkt mehr Platz für Knie und Hüfte. Leistung kostet das praktisch nicht: Zwischen 150 und 190 mm blieb sie in Tests gleich.', 'Shorter cranks give knee and hip more room at the top of the stroke. They cost practically no power: tests from 150 to 190 mm found no difference.'),
    reason: tight ? t(`Dein Knie beugt sich oben auf ${knee}°. Ab etwa ${KNEE_TOP_LIMIT}° gilt das als eng.`, `Your knee bends to ${knee}° at the top. Above about ${KNEE_TOP_LIMIT}° is considered tight.`)
      : asked ? t('Deine Hüftbeugung ist eingeschränkt. Eine kürzere Kurbel hilft genau dort. Im Zweifel empfehlen Studien die kürzere Länge.', 'Your hip flexion is limited, and a shorter crank helps exactly there. When in doubt, studies suggest the shorter length.')
        : t(`Dein Knie beugt sich oben auf ${knee}°, das ist unauffällig. Ein Wechsel lohnt sich nicht wegen der Leistung.`, `Your knee bends to ${knee}° at the top, which is unremarkable. Power is no reason to change.`),
    how: asked ? t('Nur beim nächsten Tausch oder bei Beschwerden. Mit 5 mm kürzerer Kurbel den Sattel 5 mm höher stellen.', 'Only with the next replacement or if something hurts. With 5 mm shorter cranks, raise the saddle by 5 mm.') : undefined,
  }
}

function barWidth(r: Rider, s: Setup): Advice | null {
  if (r.discipline === 'tri' || !r.shoulderWidth) return null
  const room = r.discipline === 'gravel' ? 20 : 10
  const diff = s.barWidth - r.shoulderWidth
  const aero = diff < -room && r.goal === 'performance' && r.discipline === 'road'
  const off = Math.abs(diff) > room && !aero
  return {
    id: 'barWidth', title: t('Lenkerbreite', 'Handlebar width'), current: mm(s.barWidth), status: off ? 'check' : 'keep',
    target: off ? t(`Etwa ${Math.round(r.shoulderWidth / 20) * 20} mm`, `About ${Math.round(r.shoulderWidth / 20) * 20} mm`) : t('So lassen', 'Leave it'),
    grade: r.discipline === 'gravel' ? 'C' : 'B', sources: r.discipline === 'gravel' ? ['CW-GRAVEL', 'LER'] : ['LIN25', 'BR-BAR', 'LER'],
    why: t('Ein Lenker in Schulterbreite hält Handgelenke und Schultern gerade. Schmaler spart Luftwiderstand, lenkt aber nervöser.', 'A bar as wide as your shoulders keeps wrists and shoulders straight. Narrower saves drag but steers more nervously.'),
    reason: aero ? t('Schmaler als deine Schultern. Für Tempo ist das ein üblicher Kompromiss, solange Hände und Schultern beschwerdefrei bleiben. Bei Rennen vorher die aktuelle UCI-Regel prüfen.', 'Narrower than your shoulders. For speed that is a common trade-off as long as hands and shoulders stay free of pain. For racing, check the current UCI rule.')
      : off ? t(`Dein Lenker ist ${Math.abs(Math.round(diff))} mm ${diff > 0 ? 'breiter' : 'schmaler'} als deine Schultern.`, `Your bar is ${Math.abs(Math.round(diff))} mm ${diff > 0 ? 'wider' : 'narrower'} than your shoulders.`)
        : t('Passt zu deiner Schulterbreite.', 'Matches your shoulder width.'),
  }
}

function cleats(r: Rider): Advice {
  const feet = has(r, 'feet')
  const side = has(r, 'kneeInside', 'kneeOutside')
  return {
    id: 'cleats', title: t('Schuhplatten', 'Cleats'), status: feet || side ? 'change' : 'info',
    target: feet ? t('Platten nach hinten', 'Move cleats back') : side ? t('Drehung prüfen', 'Check rotation') : t('Fußballen über der Pedalachse', 'Ball of the foot over the axle'),
    grade: feet ? 'B' : 'C', sources: feet ? ['BONFATTI24', 'CHARTOGNE23'] : ['CW-KNEE', 'CW-SH', 'HUSBAND24'],
    why: t('Die Platten legen fest, wo und in welchem Winkel der Fuß drückt. Auf die Leistung hat die Position keinen messbaren Einfluss, auf Knie und Füße schon.', 'Cleats fix where and at what angle the foot pushes. The position has no measurable effect on power, but it does on knees and feet.'),
    reason: feet ? t('Brennende oder taube Vorfüße: Weiter hinten montierte Platten haben die Schmerzen in einer Studie mit 21 Fahrern deutlich gesenkt.', 'Burning or numb forefeet: moving the cleats back clearly reduced pain in a study of 21 riders.')
      : side ? t('Schmerzen innen oder außen am Knie hängen oft mit der Fußstellung zusammen. Dein Fuß soll sich in beide Richtungen etwas drehen können und nicht am Anschlag stehen.', 'Pain on the inner or outer knee is often linked to foot angle. Your foot should be able to turn a little both ways and not sit at the end of the float.')
        : t('Ein guter Startpunkt. Ein belegtes Optimum in Millimetern gibt es nicht.', 'A good starting point. There is no proven optimum in millimetres.'),
    how: feet ? t('5 mm nach hinten, danach die Sattelhöhe prüfen: Sie kann 1 bis 2 mm tiefer müssen.', '5 mm back, then check saddle height: it may need to drop by 1 to 2 mm.')
      : t('Beide Seiten einzeln einstellen. Im Sitzen die Beine baumeln lassen: So wie die Füße stehen, so sollen sie auf dem Pedal stehen.', 'Set each side on its own. Sit and let your legs dangle: the way your feet point is the way they should point on the pedal.'),
  }
}

function painAdvice(r: Rider): Advice[] {
  const out: Advice[] = []
  if (has(r, 'saddle')) out.push({ id: 'saddle', status: 'change', title: t('Sattel und Taubheit', 'Saddle and numbness'), target: t('Sattelform zuerst', 'Saddle shape first'), grade: 'B', sources: ['LOWE04', 'SOMMER01', 'PARTIN12', 'HARVARD'],
    why: t('Taubheit entsteht durch Druck auf Nerven und Gefäße im Dammbereich. Das ist ein Warnzeichen, keine Gewöhnungssache.', 'Numbness comes from pressure on nerves and vessels in the perineum. It is a warning sign, not something to get used to.'),
    reason: t('Klassische Sättel mit langer Nase erzeugten in einer Studie mehr als doppelt so viel Druck wie Modelle ohne vorstehende Nase. Zur Lenkerhöhe widersprechen sich die Studien.', 'In one study, classic saddles with a long nose caused more than twice the pressure of models without a protruding nose. Studies on bar height contradict each other.'),
    how: t('Sattel mit Aussparung oder kurzer Nase in passender Breite testen und alle 10 Minuten kurz im Stehen fahren. Bleibt die Taubheit nach der Fahrt, pausieren und ärztlich abklären.', 'Try a saddle with a cut-out or short nose in the right width, and stand up briefly every 10 minutes. If numbness stays after the ride, take a break and see a doctor.') })
  if (has(r, 'lowBack')) out.push({ id: 'tilt', status: 'check', title: t('Sattelneigung', 'Saddle tilt'), target: t('Nase 1 bis 2° tiefer testen', 'Try the nose 1 to 2° lower'), grade: 'C', sources: ['SALAI99', 'BARRAJON26', 'STREIS17'],
    why: t('Eine leicht abgesenkte Nase lässt das Becken nach vorn kippen. Der untere Rücken muss dann weniger rund werden.', 'A slightly lowered nose lets the pelvis roll forward, so the lower back has to round less.'),
    reason: t('In einer Untersuchung ohne Kontrollgruppe besserten sich Rückenschmerzen bei über 70 % der Fahrer. Dort wurde viel stärker geneigt, das bringt aber Druck auf die Hände.', 'In a study without a control group, back pain improved in over 70 % of riders. It used far more tilt, which puts load on the hands.'),
    how: t('Mit der Wasserwaage auf der ganzen Sattellänge messen. Rutschst du nach vorn, ist es zu viel.', 'Measure with a spirit level over the full length of the saddle. If you slide forward, it is too much.') })
  if (has(r, 'hands')) out.push({ id: 'hands', status: 'check', title: t('Hände', 'Hands'), target: t('Griff wechseln, Handschuhe', 'Change grip, wear gloves'), grade: 'B', sources: ['SLANE11', 'LER', 'BRUBACHER17'],
    why: t('Dauerdruck auf Handballen und Nerven macht Finger taub.', 'Constant pressure on palm and nerves makes fingers go numb.'),
    reason: t('Gepolsterte Handschuhe und häufige Griffwechsel senken die Belastung messbar. Eine aufrechtere Position ist bei deiner Lenkerempfehlung schon berücksichtigt.', 'Padded gloves and frequent grip changes measurably lower the load. A more upright position is already part of your handlebar advice.'),
    how: t('Bleiben Taubheit oder Schwäche nach der Fahrt, ärztlich abklären lassen.', 'If numbness or weakness stays after the ride, have it examined.') })
  return out
}

/** Front and rear video: numbers without a verdict, because no accepted limit exists. */
export function frontalAdvice(v: FrontalResult, view: 'front' | 'rear'): Advice {
  const { left, right } = v.kneeTravel
  const [l, q] = [Math.round(left.value), Math.round(right.value)]
  // Only call it a difference when the two 95 % ranges do not overlap.
  const differs = left.low > right.high || right.low > left.high
  const tilt = v.pelvicTilt.value.toFixed(1)
  return {
    id: view, status: differs ? 'check' : 'info',
    title: view === 'front' ? t('Knieführung von vorn', 'Knee tracking from the front') : t('Becken und Knie von hinten', 'Pelvis and knees from behind'),
    target: t(`Knie links ${l} mm, rechts ${q} mm · Becken ${tilt}°`, `Knee left ${l} mm, right ${q} mm · pelvis ${tilt}°`),
    grade: 'D', sources: ['BINIFB18', 'BRANCO23', 'SAUER07', 'LER'],
    why: t('Von vorn und hinten sieht man, wie weit die Knie seitlich wandern und ob das Becken kippt. Einen anerkannten Grenzwert dafür gibt es nicht, deshalb bewerten wir nur Unterschiede und Veränderungen.', 'From the front and rear you see how far the knees travel sideways and whether the pelvis rocks. There is no accepted limit, so we only judge differences and changes.'),
    reason: differs
      ? t(`Dein ${l > q ? 'linkes' : 'rechtes'} Knie wandert deutlich weiter als das andere. Das kann an Schuhplatten, Beinlänge oder Gewohnheit liegen und ist ohne Beschwerden kein Grund für eine Änderung.`, `Your ${l > q ? 'left' : 'right'} knee travels clearly further than the other. Cleats, leg length or habit can cause this, and without pain it is no reason to change anything.`)
      : t('Kein klarer Unterschied zwischen links und rechts. Etwas Bewegung ist normal: Erfahrene Fahrer kippten das Becken in einer Studie um etwa 2° zur tretenden Seite.', 'No clear difference between left and right. Some movement is normal: in one study experienced riders rolled the pelvis about 2° towards the pushing side.'),
    how: t('Nach jeder Änderung mit gleicher Kameraposition neu filmen und die Werte vergleichen.', 'Film again from the same camera position after each change and compare the values.'),
  }
}

/**
 * The whole fit. `known` lists the settings the rider entered; everything else is treated as unknown
 * and gets a starting value instead of a correction.
 */
export function fit(r: Rider, f: FrameSize, s: Setup, known: { saddle: boolean; setback: boolean; cockpit: boolean }, side?: SideResult): FitResult {
  const before = position(r, f, s)
  const height = saddleHeight(r, s, known.saddle, before.seg, side)
  const back = setback(r, s, known.setback, height.value)
  const seated = { ...s, saddleHeight: height.value, saddleSetback: back.value }
  const front = cockpit(r, f, seated, known.cockpit, side)
  const after = position(r, f, front.setup)
  const width = barWidth(r, s)
  const advice = [height.advice, back.advice, ...front.advice, crank(r, s, after, side), ...(width ? [width] : []), cleats(r), ...painAdvice(r)]
  const rank = { change: 0, check: 1, info: 2, keep: 3 }
  // Stable sort: within one status the fitting order (saddle, fore-aft, bars) stays.
  advice.sort((a, b) => rank[a.status] - rank[b.status])
  return { advice, before, after, recommended: front.setup }
}
