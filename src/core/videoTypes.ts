export interface Measured {
  value: number
  low: number
  high: number
}

export interface SideResult {
  kneeFlexionMin: Measured
  kneeFlexionMax: Measured
  hipAngleMin: Measured
  trunkAngle: Measured
  shoulderAngle: Measured
  elbowFlexion: Measured
  /** Total ankle movement over the stroke. */
  ankleRange: Measured
  /** mm, knee ahead of the pedal spindle at 3 o'clock. */
  kneeOverSpindle: Measured
  cadence: number
  strokes: number
  usable: number
  legSwaps: number
  side: 'left' | 'right'
}

export interface FrontalResult {
  /** Sideways travel of each knee over the stroke, mm. */
  kneeTravel: { left: Measured; right: Measured }
  /** Mean knee position inside (-) or outside (+) the hip-ankle line, mm. */
  kneeOffset: { left: number; right: number }
  /** Side-to-side tilt of the pelvis and shoulders over the stroke, degrees. */
  pelvicTilt: Measured
  shoulderTilt: Measured
  cadence: number
  strokes: number
  usable: number
}

export type VideoProblem = 'noRider' | 'notPedalling' | 'tooShort' | 'notSquare'
