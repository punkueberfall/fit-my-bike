import {
  BoxGeometry, CatmullRomCurve3, CylinderGeometry, DirectionalLight, ExtrudeGeometry, Group,
  HemisphereLight, Mesh, MeshStandardMaterial, OrthographicCamera, PerspectiveCamera, PlaneGeometry,
  Scene, Shape, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3, WebGLRenderer,
  type Material,
} from 'three'
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { handPoint, type BikePoints, type Discipline } from '../core/bike.ts'
import type { Point } from '../core/math.ts'
import { hipPoint, leg, upperBody, type Segments } from '../core/rider.ts'

export interface SceneInput {
  bike: BikePoints
  /** Contact points to move to, marked in pink. */
  targets: Point[]
  seg: Segments
  type: Discipline
  crank: number
  barWidth: number
  elbowFlexion: number
}

export interface Palette { frame: string; part: string; rider: string; target: string; ground: string }

interface LegRig {
  side: 1 | -1
  crank: Mesh
  pedal: Mesh
  thigh: Mesh
  shank: Mesh
  foot: Mesh
  hipBall: Mesh
  kneeBall: Mesh
  ankleBall: Mesh
  heelBall: Mesh
  toeBall: Mesh
}

export interface SceneInit {
  input?: SceneInput
  palette?: Palette
  flat?: boolean
  spinning?: boolean
}

/** 2D side view and free 3D view of the same model. Units are mm, exactly the calculated points. */
export function createScene(
  host: HTMLElement,
  onLayout: (project: (p: Point) => Point) => void,
  initial?: SceneInit,
) {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.domElement.style.cssText = `display:block;width:100%;height:100%;touch-action:${initial?.flat === false ? 'none' : 'pan-y'}`
  host.append(renderer.domElement)

  const scene = new Scene()
  const ortho = new OrthographicCamera(-1, 1, 1, -1, 1, 20000)
  const persp = new PerspectiveCamera(28, 1, 10, 20000)
  const centre = new Vector3(190, 560, 0)
  persp.position.set(1900, 1250, 3300)
  persp.lookAt(centre)

  let orbit: OrbitControls | null = null
  let orbitLoading = false
  let disposed = false

  let input: SceneInput | null = initial?.input ?? null
  let flat = initial?.flat ?? true
  let theta = 90
  let spinning = initial?.spinning ?? !matchMedia('(prefers-reduced-motion: reduce)').matches
  let group = new Group()
  let moving = new Group()
  let legRigs: LegRig[] = []
  let mats: Record<keyof Palette, MeshStandardMaterial> | null = null

  const renderOnce = () => {
    if (disposed) return
    renderer.render(scene, flat ? ortho : persp)
  }

  const onOrbitChange = () => {
    if (!spinning) renderOnce()
  }

  async function ensureOrbit() {
    if (orbit || orbitLoading || disposed) return
    orbitLoading = true
    try {
      const { OrbitControls: Ctor } = await import('three/addons/controls/OrbitControls.js')
      if (disposed) return
      orbit = new Ctor(persp, renderer.domElement)
      orbit.target.copy(centre)
      orbit.enablePan = false
      orbit.minDistance = 1500
      orbit.maxDistance = 7000
      orbit.maxPolarAngle = Math.PI / 2
      orbit.enabled = !flat
      orbit.addEventListener('change', onOrbitChange)
      orbit.update()
      if (!spinning) renderOnce()
    } finally {
      orbitLoading = false
    }
  }

  scene.add(new HemisphereLight(0xffffff, 0x8a9a98, 2.4))
  const sun = new DirectionalLight(0xffffff, 2)
  sun.position.set(1500, 3000, 2500)
  scene.add(sun)

  const UP = new Vector3(0, 1, 0)
  const tmpA = new Vector3()
  const tmpB = new Vector3()
  const tmpDir = new Vector3()

  const mat = (c: string, opacity = 1) =>
    new MeshStandardMaterial({ color: c, roughness: 0.55, transparent: opacity < 1, opacity })

  const disposeMaterials = () => {
    if (!mats) return
    for (const m of Object.values(mats)) m.dispose()
    mats = null
  }

  const applyPalette = (p: Palette) => {
    disposeMaterials()
    mats = {
      frame: mat(p.frame),
      part: mat(p.part),
      rider: mat(p.rider),
      target: new MeshStandardMaterial({ color: p.target, depthTest: false }),
      ground: mat(p.ground, 0.35),
    }
  }

  const setPalette = (p: Palette) => {
    applyPalette(p)
    rebuild()
  }

  const v = (p: Point, z = 0) => new Vector3(p.x, p.y, z)

  function placeRod(mesh: Mesh, a: Vector3, b: Vector3) {
    tmpDir.subVectors(b, a)
    const len = tmpDir.length()
    mesh.position.copy(a).addScaledVector(tmpDir, 0.5)
    if (len > 1e-6) {
      tmpDir.multiplyScalar(1 / len)
      mesh.quaternion.setFromUnitVectors(UP, tmpDir)
    }
    mesh.scale.set(1, Math.max(len, 1e-4), 1)
  }

  function unitRod(r: number, m: Material, r2 = r) {
    return new Mesh(new CylinderGeometry(r2, r, 1, 14), m)
  }

  function rod(a: Vector3, b: Vector3, r: number, m: Material, r2 = r) {
    const mesh = unitRod(r, m, r2)
    placeRod(mesh, a, b)
    return mesh
  }

  const ball = (p: Vector3, r: number, m: Material) => {
    const mesh = new Mesh(new SphereGeometry(r, 18, 14), m)
    mesh.position.copy(p)
    return mesh
  }
  const limb = (g: Group, a: Vector3, b: Vector3, ra: number, rb: number, m: Material) =>
    g.add(rod(a, b, ra, m, rb), ball(a, ra, m), ball(b, rb, m))
  const ring = (r: number, tube: number, m: Material) => new Mesh(new TorusGeometry(r, tube, 10, 72), m)

  const clear = (g: Group) => {
    g.traverse((o) => { if (o instanceof Mesh) o.geometry.dispose() })
    scene.remove(g)
  }

  function buildMovingRig() {
    clear(moving)
    moving = new Group()
    legRigs = []
    if (!input || !mats) return

    const m = mats
    const origin = new Vector3()
    for (const side of [1, -1] as const) {
      const rig: LegRig = {
        side,
        crank: unitRod(11, m.part),
        pedal: unitRod(9, m.part),
        thigh: unitRod(66, m.rider, 46),
        shank: unitRod(46, m.rider, 29),
        foot: unitRod(27, m.rider, 19),
        hipBall: ball(origin, 66, m.rider),
        kneeBall: ball(origin, 46, m.rider),
        ankleBall: ball(origin, 29, m.rider),
        heelBall: ball(origin, 27, m.rider),
        toeBall: ball(origin, 19, m.rider),
      }
      moving.add(
        rig.crank, rig.pedal, rig.thigh, rig.shank, rig.foot,
        rig.hipBall, rig.kneeBall, rig.ankleBall, rig.heelBall, rig.toeBall,
      )
      legRigs.push(rig)
    }
    scene.add(moving)
  }

  function rebuild() {
    clear(group)
    group = new Group()
    if (!input || !mats) return
    const { bike: b, seg, type, targets } = input
    const w = b.wheelRadius
    const tyre = type === 'gravel' ? 21 : 14
    for (const axle of [b.rearAxle, b.frontAxle]) {
      const wheel = new Group()
      wheel.add(ring(w - tyre, tyre, mats.part), ring(w - tyre * 2 - (type === 'tri' ? 28 : 12), type === 'tri' ? 22 : 9, mats.part))
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * Math.PI * 2
        wheel.add(rod(new Vector3(0, 0, i % 2 ? 22 : -22), new Vector3(Math.cos(a) * (w - 40), Math.sin(a) * (w - 40), 0), 1.2, mats.part))
      }
      wheel.add(rod(new Vector3(0, 0, -45), new Vector3(0, 0, 45), 14, mats.part))
      wheel.position.copy(v(axle))
      group.add(wheel)
    }
    const bb = v(b.bb)
    const seatTop = v(b.seatTubeTop)
    const tubeR = type === 'tri' ? 22 : 18
    group.add(
      rod(bb, seatTop, tubeR, mats.frame), rod(bb, v(b.headBottom), tubeR + 6, mats.frame),
      rod(seatTop.clone().lerp(bb, 0.06), v(b.headTop).lerp(v(b.headBottom), 0.15), tubeR - 3, mats.frame),
      rod(v(b.headTop), v(b.headBottom), 23, mats.frame), rod(v(b.headTop), v(b.stemBase), 17, mats.part),
      rod(new Vector3(0, 0, -40), new Vector3(0, 0, 40), 21, mats.part),
    )
    for (const z of [-1, 1]) group.add(
      rod(bb, v(b.rearAxle, 62 * z), 9, mats.frame),
      rod(seatTop.clone().lerp(bb, 0.12), v(b.rearAxle, 62 * z), 7, mats.frame),
      rod(v(b.headBottom), v(b.frontAxle, 52 * z), 12, mats.frame, 8),
    )
    const chainring = ring(90, 5, mats.part)
    chainring.position.z = 45
    group.add(chainring)

    // Saddle, seatpost
    group.add(rod(seatTop, v({ x: b.seat.x + 15, y: b.seat.y - 45 }), 14, mats.part))
    const saddle = new Shape([[-120, 0], [-118, 62], [-85, 72], [-20, 52], [50, 24], [145, 17], [150, 0], [145, -17], [50, -24], [-20, -52], [-85, -72], [-118, -62]].map(([x, y]) => new Vector2(x, y)))
    const top = new Mesh(new ExtrudeGeometry(saddle, { depth: 14, bevelSize: 7, bevelThickness: 7, bevelSegments: 3 }), mats.part)
    top.rotation.x = -Math.PI / 2
    top.position.set(b.seat.x, b.seat.y - 21, 0)
    group.add(top)
    // Cockpit
    const half = input.barWidth / 2
    group.add(rod(v(b.stemBase), v(b.barClamp), 16, mats.part))
    group.add(rod(v(b.barClamp, -half), v(b.barClamp, half), 13, mats.part))
    for (const z of [-half, half]) {
      if (type === 'tri') {
        const zp = Math.sign(z) * 95
        group.add(rod(v(b.barClamp, z), v({ x: b.barClamp.x + 130, y: b.barClamp.y - 5 }, z), 12, mats.part))
        group.add(rod(v(b.barClamp, zp), v({ x: b.pads.x, y: b.pads.y - 18 }, zp), 10, mats.part))
        const pad = new Mesh(new BoxGeometry(110, 16, 85), mats.part)
        pad.position.copy(v({ x: b.pads.x, y: b.pads.y - 10 }, zp))
        group.add(pad, rod(v({ x: b.pads.x - 40, y: b.pads.y - 24 }, zp * 0.6), v({ x: b.pads.x + 330, y: b.pads.y + 25 }, zp * 0.6), 11, mats.part))
      } else {
        const c = b.barClamp
        const flare = type === 'gravel' ? Math.sign(z) * 35 : 0
        const curve = new CatmullRomCurve3([v(c, z), v({ x: c.x + 55, y: c.y + 2 }, z), v({ x: c.x + 82, y: c.y - 35 }, z + flare * 0.3), v({ x: c.x + 60, y: c.y - 100 }, z + flare * 0.8), v({ x: c.x - 25, y: c.y - 125 }, z + flare)])
        group.add(new Mesh(new TubeGeometry(curve, 28, 13, 10), mats.part))
        group.add(rod(v({ x: c.x + 60, y: c.y - 2 }, z), v({ x: b.hoods.x + 25, y: b.hoods.y + 8 }, z), 14, mats.part, 11))
        group.add(rod(v({ x: b.hoods.x + 15, y: b.hoods.y - 8 }, z), v({ x: b.hoods.x - 8, y: b.hoods.y - 115 }, z + flare * 0.5), 5, mats.part))
      }
    }

    // Static rider upper body (does not move during pedal animation)
    const hip = hipPoint(seg, b.seat)
    const hand = handPoint(b, type)
    const u = upperBody(seg, hip, hand, input.elbowFlexion, type === 'tri')
    for (const side of [1, -1]) {
      limb(group, v(u.shoulder, 165 * side), v(u.elbow, type === 'tri' ? 95 * side : 205 * side), 40, 31, mats.rider)
      const wrist = type === 'tri' ? { x: b.pads.x + seg.forearm * 0.95, y: b.pads.y + 45 } : hand
      limb(group, v(u.elbow, type === 'tri' ? 95 * side : 205 * side), v(wrist, type === 'tri' ? 50 * side : (input.barWidth / 2) * side), 31, 23, mats.rider)
    }
    for (const z of [-62, 0, 62]) limb(group, v(hip, z), v(u.shoulder, z * 1.7), 78, 62, mats.rider)
    const lift = type === 'tri' ? 0.55 : 0.75
    const neck = { x: u.shoulder.x + 95, y: u.shoulder.y + 130 * lift }
    limb(group, v(u.shoulder), v(neck), 52, 48, mats.rider)
    const head = ball(v({ x: neck.x + 48, y: neck.y + 70 }), 88, mats.rider)
    head.scale.set(0.95, 1.28, 0.85)
    head.rotation.z = -0.35
    group.add(head)

    for (const p of targets) {
      const cross = ring(24, 5, mats.target)
      cross.position.copy(v(p, 130))
      const dot = ball(v(p, 130), 8, mats.target)
      cross.renderOrder = dot.renderOrder = 1
      group.add(cross, dot)
    }
    const floor = new Mesh(new PlaneGeometry(2600, 700), mats.ground)
    floor.rotation.x = -Math.PI / 2
    floor.position.set(centre.x, b.rearAxle.y - w, 0)
    if (!flat) group.add(floor)
    else group.add(rod(new Vector3(-900, floor.position.y, 0), new Vector3(1300, floor.position.y, 0), 2, mats.ground))
    scene.add(group)

    buildMovingRig()
    pose()
    if (!spinning) renderOnce()
  }

  /** Zero-allocation per-frame update of legs, cranks, and pedals. */
  function pose() {
    if (!input || !legRigs.length) return
    const { bike: b, seg, crank } = input
    const hip = hipPoint(seg, b.seat)
    for (const rig of legRigs) {
      const side = rig.side
      const l = leg(seg, hip, crank, (theta + (side < 0 ? 180 : 0)) % 360)
      const z = 88 * side

      tmpA.set(b.bb.x, b.bb.y, 55 * side)
      tmpB.set(l.pedal.x, l.pedal.y, 62 * side)
      placeRod(rig.crank, tmpA, tmpB)

      tmpA.set(l.pedal.x, l.pedal.y, 60 * side)
      tmpB.set(l.pedal.x, l.pedal.y, 125 * side)
      placeRod(rig.pedal, tmpA, tmpB)

      tmpA.set(hip.x, hip.y, z)
      tmpB.set(l.knee.x, l.knee.y, z)
      placeRod(rig.thigh, tmpA, tmpB)
      rig.hipBall.position.copy(tmpA)
      rig.kneeBall.position.copy(tmpB)

      tmpA.set(l.ankle.x, l.ankle.y, z)
      placeRod(rig.shank, tmpB, tmpA)
      rig.ankleBall.position.copy(tmpA)

      const toeX = l.pedal.x + (l.pedal.x - l.ankle.x) * 0.55
      const toeY = l.pedal.y + 14 - (l.ankle.y - l.pedal.y) * 0.18
      const heelX = l.ankle.x - 45
      const heelY = l.ankle.y - 48
      tmpA.set(heelX, heelY, z)
      tmpB.set(toeX, toeY, z)
      placeRod(rig.foot, tmpA, tmpB)
      rig.heelBall.position.copy(tmpA)
      rig.toeBall.position.copy(tmpB)
    }
  }

  function resize() {
    const { clientWidth: w, clientHeight: h } = host
    if (!w || !h) return
    renderer.setSize(w, h, false)
    const span = Math.max(1950, 2080 * (w / h))
    const tall = span / (w / h)
    Object.assign(ortho, { left: -span / 2, right: span / 2, top: tall / 2, bottom: -tall / 2 })
    ortho.position.set(centre.x, centre.y, 6000)
    ortho.updateProjectionMatrix()
    persp.aspect = w / h
    persp.fov = w / h < 1 ? 40 : 28
    persp.updateProjectionMatrix()
    onLayout((p) => ({ x: ((p.x - centre.x) / span + 0.5) * w, y: (0.5 - (p.y - centre.y) / tall) * h }))
    if (!spinning) renderOnce()
  }
  const watcher = new ResizeObserver(resize)
  watcher.observe(host)

  let last = performance.now()
  function syncLoop() {
    if (disposed) return
    if (spinning) {
      last = performance.now()
      renderer.setAnimationLoop((now) => {
        const dt = Math.min(100, now - last)
        last = now
        theta = (theta + dt * 0.21) % 360
        pose()
        if (!flat && orbit) orbit.update()
        renderer.render(scene, flat ? ortho : persp)
      })
    } else {
      renderer.setAnimationLoop(null)
      renderOnce()
    }
  }

  if (initial?.palette) applyPalette(initial.palette)
  if (!flat) void ensureOrbit()
  resize()
  rebuild()
  syncLoop()

  return {
    update(next: SceneInput) { input = next; rebuild() },
    setPalette,
    setFlat(f: boolean) {
      if (flat === f) return
      flat = f
      if (!f) void ensureOrbit()
      if (orbit) orbit.enabled = !f
      renderer.domElement.style.touchAction = f ? 'pan-y' : 'none'
      rebuild()
    },
    setSpinning(s: boolean) {
      if (spinning === s) return
      spinning = s
      syncLoop()
    },
    dispose() {
      disposed = true
      renderer.setAnimationLoop(null)
      watcher.disconnect()
      orbit?.removeEventListener('change', onOrbitChange)
      orbit?.dispose()
      clear(group)
      clear(moving)
      disposeMaterials()
      renderer.dispose()
      renderer.domElement.remove()
    },
  }
}
