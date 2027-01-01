import type { Pain } from '../core/fit.ts'
import { Choice, NumberField } from './fields.tsx'
import { useTr } from './i18n.ts'
import { HEIGHT, INSEAM, type RiderForm } from './state.ts'

export function RiderStep({ rider: r, set }: { rider: RiderForm; set: (p: Partial<RiderForm>) => void }) {
  const tr = useTr()
  const pains: [Pain, string][] = [
    ['kneeFront', tr('Knie vorn', 'Knee, front')], ['kneeBack', tr('Kniekehle', 'Knee, back')],
    ['kneeOutside', tr('Knie außen', 'Knee, outside')], ['kneeInside', tr('Knie innen', 'Knee, inside')],
    ['lowBack', tr('Unterer Rücken', 'Lower back')], ['neck', tr('Nacken, Schultern', 'Neck, shoulders')],
    ['hands', tr('Taube Hände', 'Numb hands')], ['saddle', tr('Taubheit im Sattelbereich', 'Saddle numbness')], ['feet', tr('Brennende Vorfüße', 'Burning forefeet')],
  ]
  const odd = r.height && r.inseam && (r.inseam / r.height <= 0.4 || r.inseam / r.height >= 0.55)
  return (
    <>
      <Choice label={tr('Welches Rad?', 'Which bike?')} value={r.discipline} onChange={(discipline) => set({ discipline })}
        options={[['road', tr('Rennrad', 'Road')], ['gravel', 'Gravel'], ['tri', 'Triathlon']]} />
      <Choice label={tr('Was ist dir wichtiger?', 'What matters more?')} value={r.goal} onChange={(goal) => set({ goal })}
        options={[['comfort', tr('Komfort', 'Comfort'), tr('lange, entspannt', 'long and relaxed')], ['performance', tr('Tempo', 'Speed'), tr('tief, sportlich', 'low and sporty')]]} />

      <h3>{tr('Deine Maße', 'Your measurements')}</h3>
      <div className="grid">
        <NumberField label={tr('Körpergröße', 'Height')} unit="cm" value={r.height} range={HEIGHT} onChange={(height) => set({ height })} placeholder="175" />
        <NumberField label={tr('Schrittlänge', 'Inseam')} unit="cm" value={r.inseam} range={INSEAM} onChange={(inseam) => set({ inseam })} placeholder="82.5"
          hint={tr('Barfuß an die Wand stellen, ein Buch waagerecht fest in den Schritt ziehen, vom Boden bis zur Buchkante messen. Nicht die Hosenlänge.', 'Stand barefoot against a wall, pull a book level and firmly up between your legs, measure floor to top edge. Not your trouser size.')} />
        <NumberField label={tr('Rumpflänge', 'Torso length')} unit="cm" optional value={r.torso} range={[450, 750]} onChange={(torso) => set({ torso })}
          hint={tr('Aufrecht sitzend: Sitzfläche bis zur kleinen Kerbe oben am Brustbein.', 'Sitting upright: seat surface to the notch at the top of the breastbone.')} />
        <NumberField label={tr('Schulterbreite', 'Shoulder width')} unit="cm" optional value={r.shoulderWidth} range={[300, 520]} onChange={(shoulderWidth) => set({ shoulderWidth })}
          hint={tr('Zwischen den knöchernen Spitzen oben auf den Schultern.', 'Between the bony tips on top of your shoulders.')} />
        <NumberField label={tr('Armlänge', 'Arm length')} unit="cm" optional value={r.arm} range={[450, 750]} onChange={(arm) => set({ arm })}
          hint={tr('Schulterspitze bis Handgelenk, Arm hängt.', 'Tip of the shoulder to the wrist, arm hanging.')} />
      </div>
      {odd && <p className="error" role="alert">{tr('Schrittlänge und Körpergröße passen nicht zusammen. Bitte nachmessen.', 'Inseam and height do not match. Please measure again.')}</p>}

      <h3>{tr('Beweglichkeit in zwei Checks', 'Mobility in two checks')}</h3>
      <p className="hint">{tr('Grobe Einordnung reicht. Die Tests entscheiden, ob du eher aufrecht oder tief startest. Millimeter leiten wir daraus nicht ab, weil das wissenschaftlich nicht haltbar wäre.', 'A rough answer is enough. The checks decide whether you start more upright or lower. We never turn them into millimetres, because science does not support that.')}</p>
      <Choice label={tr('Gestrecktes Bein heben', 'Straight leg raise')} value={r.hamstrings} onChange={(hamstrings) => set({ hamstrings })}
        hint={tr('Auf den Rücken legen, ein Bein gestreckt anheben lassen, bis es spannt. Das andere bleibt liegen.', 'Lie on your back and let someone lift one straight leg until it pulls. The other leg stays down.')}
        options={[['low', tr('Unter 80°', 'Below 80°'), tr('deutlich vor der Senkrechten', 'well short of vertical')], ['normal', '80–90°', tr('fast senkrecht', 'almost vertical')], ['high', tr('Über 90°', 'Above 90°'), tr('über die Senkrechte', 'past vertical')]]} />
      <Choice label={tr('Knie zur Brust', 'Knee to chest')} value={r.hips} onChange={(hips) => set({ hips })}
        hint={tr('Auf dem Rücken ein Knie mit beiden Händen zur Brust ziehen.', 'On your back, pull one knee to your chest with both hands.')}
        options={[['free', tr('Geht frei', 'Moves freely')], ['restricted', tr('Klemmt oder zwickt vorn', 'Blocks or pinches in front')]]} />

      <fieldset className="choice">
        <legend>{tr('Tut beim Fahren etwas weh?', 'Does anything hurt when you ride?')}</legend>
        <div className="options chips pain-chips">
          {pains.map(([id, name]) => (
            <label key={id} className={r.pains.includes(id) ? 'on' : ''}>
              <input type="checkbox" checked={r.pains.includes(id)} onChange={(e) => set({ pains: e.target.checked ? [...r.pains, id] : r.pains.filter((x) => x !== id) })} /><b>{name}</b>
            </label>
          ))}
        </div>
      </fieldset>
      <label className="flag">
        <input type="checkbox" checked={r.redFlag} onChange={(e) => set({ redFlag: e.target.checked })} />
        <span>{tr('Eines davon trifft zu: Das Knie ist geschwollen, heiß, blockiert oder gibt nach. Kribbeln oder Schwäche in den Beinen. Taubheit, die nach der Fahrt bleibt. Rückenschmerzen nach einem Unfall. Schmerz und Schwellung in einer Wade.', 'One of these applies: the knee is swollen, hot, locks or gives way. Tingling or weakness in the legs. Numbness that stays after the ride. Back pain after an accident. Pain and swelling in one calf.')}</span>
      </label>
    </>
  )
}
