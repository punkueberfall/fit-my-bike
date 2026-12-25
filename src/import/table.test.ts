import { expect, it } from 'vitest'
import { parseGeometry, problems } from './table.ts'

it('reads an English chart with sizes across', () => {
  const r = parseGeometry(`Geometry
Size\tS\tM\tL
Seat Tube Length (mm)\t490\t520\t550
Top Tube (mm)\t543\t556\t573
Head Tube Angle\t72.5°\t73.0°\t73.25°
Seat Tube Angle\t74°\t73.5°\t73.5°
Stack\t539\t560\t580
Reach\t388\t391\t401
Standover\t770\t790\t810`)
  expect(r).toHaveLength(3)
  expect(r[1]).toEqual({ label: 'M', seatTube: 520, topTube: 556, headAngle: 73, seatAngle: 73.5, stack: 560, reach: 391 })
  expect(r.flatMap(problems)).toEqual([])
})

it('reads German labels, decimal commas, centimetres and single spaces', () => {
  const r = parseGeometry(`Rahmengröße 52 54 56
Stack 53,1 55,0 56,9
Reach 37,8 38,4 39,1
Lenkwinkel 71,5° 72,5° 73°
Sitzwinkel 74,5° 74° 73,5°
Tretlagerabsenkung 7,2 7,0 7,0
Wheel Base in mm 998 1.006 1.013`)
  expect(r.map((s) => s.stack)).toEqual([531, 550, 569])
  expect(r[0]).toMatchObject({ label: '52', reach: 378, headAngle: 71.5, bbDrop: 72, wheelbase: 998 })
  expect(r[1].wheelbase).toBe(1006)
})

it('reads a chart with sizes down', () => {
  const r = parseGeometry(`Size | Stack | Reach | Head angle | Seat angle
S | 540 | 380 | 71 | 74
M | 560 | 388 | 71.5 | 73.5`)
  expect(r).toEqual([
    { label: 'S', stack: 540, reach: 380, headAngle: 71, seatAngle: 74 },
    { label: 'M', stack: 560, reach: 388, headAngle: 71.5, seatAngle: 73.5 },
  ])
})

it('reads a maker PDF with a title in the header and letters between label and values', () => {
  const r = parseGeometry(`FRAME GEOMETRY\tXS\tS\tM\tM/L
TOPTUBE LENGTH HORIZONTAL [MM]\tB\t525\t545\t560\t575
HEAD TUBE ANGLE\tC\t70.5\t71\t71.25\t71.25
SEAT TUBE ANGLE\tD\t75.5\t74.5\t74.25\t74
REAR CENTER [MM] (CHAINSTAY LENGTH)\tG\t425\t425\t425\t425
STACK TO REACH RATIO\t1.42\t1.46\t1.46\t1.49
STACK [MM]\tI\t545\t565\t581\t600
REACH [MM]\tJ\t384\t388\t396\t403`)
  expect(r.map((s) => s.label)).toEqual(['XS', 'S', 'M', 'M/L'])
  expect(r[3]).toEqual({ label: 'M/L', topTube: 575, headAngle: 71.25, seatAngle: 74, chainstay: 425, stack: 600, reach: 403 })
})

it('ignores a second table printed to the right', () => {
  const r = parseGeometry(`FRAME GEOMETRY\tXS\tS\tM\tML\tFRAME INTERFACES
HEADTUBE LENGTH [MM]\tC\t100\t118\t134\t153\tREAR WHEEL AXLE\t12x142mm Length 160mm, Pitch 1.5
HEAD TUBE ANGLE\tD\t71\t72\t72.5\t73\tSTEM\t31.8
SEAT TUBE ANGLE\tE\t75°\t74°\t73.5°\t73.5°\tSEATPOST\t27.2
STACK [MM]\t510\t530\t548\t567
REACH [MM]\t378\t383\t389\t396\tHEADSET\t52`)
  expect(r[3]).toEqual({ label: 'ML', headTube: 153, headAngle: 73, seatAngle: 73.5, stack: 567, reach: 396 })
  expect(r[0].stem).toBeUndefined()
})

it('drops rows that do not line up with the sizes', () => {
  const r = parseGeometry('Size\tS\tM\nStack\t540\t560\nReach\t380\t388\nChainstay\t415')
  expect(r[0].chainstay).toBeUndefined()
})

it('returns nothing for text without a chart and flags misread cells', () => {
  expect(parseGeometry('Lorem ipsum dolor')).toEqual([])
  const ok = { label: 'M', stack: 560, reach: 388, headAngle: 73, seatAngle: 73.5 }
  expect(problems({ ...ok, topTube: 554 })).toEqual([])
  expect(problems({ ...ok, topTube: 594 })).toEqual(['topTube'])
  expect(problems({ ...ok, reach: 3880 })).toEqual(['reach'])
})
