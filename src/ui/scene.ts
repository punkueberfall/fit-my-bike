import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { handPoint, type BikePoints, type Discipline } from '../core/bike.ts'
import type { Point } from '../core/math.ts'
import { hipPoint, leg, upperBody, type Segments } from '../core/rider.ts'

export interface SceneInput {
  bike: BikePoints
  /** Recommended contact points, drawn as markers next to the current ones. */
  /** Contact points to move to, marked in pink. */
  targets: Point[]
  seg: Segments
  type: Discipline
  crank: number
  barWidth: number
  elbowFlexion: number
}

export interface Palette { frame: string; part: string; rider: string; target: string; ground: string }

/** 2D side view and free 3D view of the same model. Units are mm, exactly the calculated points. */
export function createScene(host: HTMLElement, onLayout: (project: (p: Point) => Point) => void) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.domElement.style.cssText = 'display:block;width:100%;height:100%;touch-action:pan-y'
  host.append(renderer.domElement)
  const scene = new THREE.Scene()
  const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 20000)
  const persp = new THREE.PerspectiveCamera(28, 1, 10, 20000)
  const centre = new THREE.Vector3(190, 560, 0)
  persp.position.set(1900, 1250, 3300)
  const orbit = new OrbitControls(persp, renderer.domElement)
  orbit.target.copy(centre)
  orbit.enablePan = false
  orbit.minDistance = 1500
  orbit.maxDistance = 7000
  orbit.maxPolarAngle = Math.PI / 2
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a9a98, 2.4))
  const sun = new THREE.DirectionalLight(0xffffff, 2)
  sun.position.set(1500, 3000, 2500)
  scene.add(sun)

  let input: SceneInput | null = null
  let flat = true
  let theta = 90
  let spinning = !matchMedia('(prefers-reduced-motion: reduce)').matches
  let group = new THREE.Group()
  let moving = new THREE.Group()
  let mats: Record<keyof Palette, THREE.MeshStandardMaterial>

  const mat = (c: string, opacity = 1) =>
    new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, transparent: opacity < 1, opacity })
  const setPalette = (p: Palette) => {
    mats = { frame: mat(p.frame), part: mat(p.part), rider: mat(p.rider), target: new THREE.MeshStandardMaterial({ color: p.target, depthTest: false }), ground: mat(p.ground, 0.35) }
    rebuild()
  }

  const v = (p: Point, z = 0) => new THREE.Vector3(p.x, p.y, z)
  const UP = new THREE.Vector3(0, 1, 0)
  function rod(a: THREE.Vector3, b: THREE.Vector3, r: number, m: THREE.Material, r2 = r) {
    const len = a.distanceTo(b)
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r2, r, len, 14), m)
    mesh.position.copy(a).lerp(b, 0.5)
    mesh.quaternion.setFromUnitVectors(UP, b.clone().sub(a).normalize())
    return mesh
  }
  const ball = (p: THREE.Vector3, r: number, m: THREE.Material) => {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 14), m)
    mesh.position.copy(p)
    return mesh
  }
  const limb = (g: THREE.Group, a: THREE.Vector3, b: THREE.Vector3, ra: number, rb: number) =>
    g.add(rod(a, b, ra, mats.rider, rb), ball(a, ra, mats.rider), ball(b, rb, mats.rider))
  const ring = (r: number, tube: number, m: THREE.Material) => new THREE.Mesh(new THREE.TorusGeometry(r, tube, 10, 72), m)

  const clear = (g: THREE.Group) => {
    g.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose() })
    scene.remove(g)
  }

  function rebuild() {
    clear(group)
    group = new THREE.Group()
    if (!input || !mats) return
    const { bike: b, type, targets } = input
    const w = b.wheelRadius
    const tyre = type === 'gravel' ? 21 : 14
    for (const axle of [b.rearAxle, b.frontAxle]) {
      const wheel = new THREE.Group()
      wheel.add(ring(w - tyre, tyre, mats.part), ring(w - tyre * 2 - (type === 'tri' ? 28 : 12), type === 'tri' ? 22 : 9, mats.part))
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * Math.PI * 2
        wheel.add(rod(new THREE.Vector3(0, 0, i % 2 ? 22 : -22), new THREE.Vector3(Math.cos(a) * (w - 40), Math.sin(a) * (w - 40), 0), 1.2, mats.part))
      }
      wheel.add(rod(new THREE.Vector3(0, 0, -45), new THREE.Vector3(0, 0, 45), 14, mats.part))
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
      rod(new THREE.Vector3(0, 0, -40), new THREE.Vector3(0, 0, 40), 21, mats.part),
    )
    for (const z of [-1, 1]) group.add(
      rod(bb, v(b.rearAxle, 62 * z), 9, mats.frame),
      rod(seatTop.clone().lerp(bb, 0.12), v(b.rearAxle, 62 * z), 7, mats.frame),
      rod(v(b.headBottom), v(b.frontAxle, 52 * z), 12, mats.frame, 8),
    )
    // Saddle, seatpost
    group.add(rod(seatTop, v({ x: b.seat.x + 15, y: b.seat.y - 45 }), 14, mats.part))
    const saddle = new THREE.Shape([[-120, 0], [-118, 62], [-85, 72], [-20, 52], [50, 24], [145, 17], [150, 0], [145, -17], [50, -24], [-20, -52], [-85, -72], [-118, -62]].map(([x, y]) => new THREE.Vector2(x, y)))
    const top = new THREE.Mesh(new THREE.ExtrudeGeometry(saddle, { depth: 14, bevelSize: 7, bevelThickness: 7, bevelSegments: 3 }), mats.part)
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
        const pad = new THREE.Mesh(new THREE.BoxGeometry(110, 16, 85), mats.part)
        pad.position.copy(v({ x: b.pads.x, y: b.pads.y - 10 }, zp))
        group.add(pad, rod(v({ x: b.pads.x - 40, y: b.pads.y - 24 }, zp * 0.6), v({ x: b.pads.x + 330, y: b.pads.y + 25 }, zp * 0.6), 11, mats.part))
      } else {
        const c = b.barClamp
        const flare = type === 'gravel' ? Math.sign(z) * 35 : 0
        const curve = new THREE.CatmullRomCurve3([v(c, z), v({ x: c.x + 55, y: c.y + 2 }, z), v({ x: c.x + 82, y: c.y - 35 }, z + flare * 0.3), v({ x: c.x + 60, y: c.y - 100 }, z + flare * 0.8), v({ x: c.x - 25, y: c.y - 125 }, z + flare)])
        group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 28, 13, 10), mats.part))
        group.add(rod(v({ x: c.x + 60, y: c.y - 2 }, z), v({ x: b.hoods.x + 25, y: b.hoods.y + 8 }, z), 14, mats.part, 11))
        group.add(rod(v({ x: b.hoods.x + 15, y: b.hoods.y - 8 }, z), v({ x: b.hoods.x - 8, y: b.hoods.y - 115 }, z + flare * 0.5), 5, mats.part))
      }
    }
    for (const p of targets) {
      const cross = ring(24, 5, mats.target)
      cross.position.copy(v(p, 130))
      const dot = ball(v(p, 130), 8, mats.target)
      // Always on top, otherwise the rider hides the very point to aim for.
      cross.renderOrder = dot.renderOrder = 1
      group.add(cross, dot)
    }
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(2600, 700), mats.ground)
    floor.rotation.x = -Math.PI / 2
    floor.position.set(centre.x, b.rearAxle.y - w, 0)
    if (!flat) group.add(floor)
    else group.add(rod(new THREE.Vector3(-900, floor.position.y, 0), new THREE.Vector3(1300, floor.position.y, 0), 2, mats.ground))
    scene.add(group)
    pose()
  }

  function pose() {
    clear(moving)
    moving = new THREE.Group()
    if (!input || !mats) return
    const { bike: b, seg, type, crank } = input
    const hip = hipPoint(seg, b.seat)
    const hand = handPoint(b, type)
    const u = upperBody(seg, hip, hand, input.elbowFlexion, type === 'tri')
    const chainring = ring(90, 5, mats.part)
    chainring.position.z = 45
    moving.add(chainring)
    for (const side of [1, -1]) {
      const l = leg(seg, hip, crank, (theta + (side < 0 ? 180 : 0)) % 360)
      moving.add(rod(v(b.bb, 55 * side), v(l.pedal, 62 * side), 11, mats.part), rod(v(l.pedal, 60 * side), v(l.pedal, 125 * side), 9, mats.part))
      const z = 88 * side
      limb(moving, v(hip, z), v(l.knee, z), 66, 46)
      limb(moving, v(l.knee, z), v(l.ankle, z), 46, 29)
      const toe = { x: l.pedal.x + (l.pedal.x - l.ankle.x) * 0.55, y: l.pedal.y + 14 - (l.ankle.y - l.pedal.y) * 0.18 }
      const heel = { x: l.ankle.x - 45, y: l.ankle.y - 48 }
      limb(moving, v(heel, z), v(toe, z), 27, 19)
      limb(moving, v(u.shoulder, 165 * side), v(u.elbow, type === 'tri' ? 95 * side : 205 * side), 40, 31)
      const wrist = type === 'tri' ? { x: b.pads.x + seg.forearm * 0.95, y: b.pads.y + 45 } : hand
      limb(moving, v(u.elbow, type === 'tri' ? 95 * side : 205 * side), v(wrist, type === 'tri' ? 50 * side : (input.barWidth / 2) * side), 31, 23)
    }
    // Torso as a soft hull of rods, neck and head with a helmet-sized sphere.
    for (const z of [-62, 0, 62]) limb(moving, v(hip, z), v(u.shoulder, z * 1.7), 78, 62)
    const lift = type === 'tri' ? 0.55 : 0.75
    const neck = { x: u.shoulder.x + 95, y: u.shoulder.y + 130 * lift }
    limb(moving, v(u.shoulder), v(neck), 52, 48)
    const head = ball(v({ x: neck.x + 48, y: neck.y + 70 }), 88, mats.rider)
    head.scale.set(0.95, 1.28, 0.85)
    head.rotation.z = -0.35
    moving.add(head)
    scene.add(moving)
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
  }
  const watcher = new ResizeObserver(resize)
  watcher.observe(host)

  let last = performance.now()
  renderer.setAnimationLoop((now) => {
    const dt = Math.min(100, now - last)
    last = now
    if (spinning) {
      theta = (theta + dt * 0.21) % 360
      pose()
    }
    if (!flat) orbit.update()
    renderer.render(scene, flat ? ortho : persp)
  })

  return {
    update(next: SceneInput) { input = next; rebuild() },
    setPalette,
    setFlat(f: boolean) { flat = f; orbit.enabled = !f; renderer.domElement.style.touchAction = f ? 'pan-y' : 'none'; rebuild() },
    setSpinning(s: boolean) { spinning = s },
    dispose() { renderer.setAnimationLoop(null); watcher.disconnect(); orbit.dispose(); clear(group); clear(moving); renderer.dispose(); renderer.domElement.remove() },
  }
}
