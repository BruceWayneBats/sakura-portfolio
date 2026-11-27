/**
 * ASCII sakura — a branch that grows in monospace cells and blooms into
 * five-petalled flowers. Everything is computed: no images, no data.
 *
 * Layers:
 *   branchLayer        trunk and limbs, revealed bottom-up on first paint
 *   flowerLayers[0..5] blossoms, faded in by distance from the trunk
 *   live               falling petals, click rings, hover glints
 */

export interface SakuraStats {
  glyphs: number
  fps: number
  wind: number
  depth: number
}

export interface SakuraHandle {
  destroy(): void
  burst(x: number, y: number): void
  setScroll(progress: number): void
}

interface Cell {
  g: string
  c: number
  p: number
}

interface Flower {
  x: number
  y: number
  r: number
  rot: number
  layer: number
  tint: number
  phase: number
  delay: number
}

interface Petal {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  max: number
  g: number
  phase: number
  amp: number
  tint: number
}

interface Ring {
  x: number
  y: number
  life: number
  max: number
}

const TAU = Math.PI * 2
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v)
const lerp = (a: number, b: number, t: number) => a + (b - a) * t

function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function hash1(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return s - Math.floor(s)
}

function noise1(x: number): number {
  const i = Math.floor(x)
  const f = x - i
  const u = f * f * (3 - 2 * f)
  return lerp(hash1(i), hash1(i + 1), u)
}

const TRUNK_COLORS = ['#4a2e3a', '#5b3a47', '#6e4755', '#7f5564', '#906473', '#a07484', '#b08a99']
const BLOSSOM_COLORS = ['#b45f7c', '#c8738e', '#d98aa2', '#e79ab0', '#f2a6bd', '#f7bccd', '#fbd6e1']
const PETAL_GLYPHS = ['·', '·', '*', '+', '✿', '❀', '·', '﹡']
const RING_GLYPHS = ['·', '·', '*', '+', '·']

export function createSakura(
  canvas: HTMLCanvasElement,
  opts: { onStats?: (s: SakuraStats) => void } = {},
): SakuraHandle {
  const context = canvas.getContext('2d', { alpha: true })
  if (!context) return { destroy() {}, burst() {}, setScroll() {} }
  const ctx: CanvasRenderingContext2D = context

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const seed = Math.floor(Math.random() * 1e9)
  const rnd = mulberry32(seed)

  let W = 0
  let H = 0
  let dpr = 1
  let cellW = 6
  let cellH = 12
  let cols = 0
  let rows = 0
  let fontSize = 10

  let branchLayer: HTMLCanvasElement | null = null
  const flowerLayers: HTMLCanvasElement[] = []
  let branchGlyphCount = 0
  let flowerGlyphCount = 0
  const flowers: Flower[] = []

  const petals: Petal[] = []
  const rings: Ring[] = []

  let windX = 0
  let windY = 0
  let targetWindX = 0
  let targetWindY = 0
  let windTimer = 0
  let scrollProgress = 0
  let pointerX = -9999
  let pointerY = -9999
  let pointerActive = false
  let lastMoveAt = 0
  let startAt = performance.now()
  let raf = 0
  let running = true
  let destroyed = false
  let petalAcc = 0

  let fpsAcc = 0
  let fpsFrames = 0
  let fpsValue = 60
  let lastReport = 0
  let lastTime = performance.now()

  const fontFor = (size: number) => `${size}px 'JetBrains Mono Variable', ui-monospace, monospace`
  const easeOut = (t: number) => 1 - Math.pow(1 - t, 3)

  function measure(): void {
    const rect = canvas.getBoundingClientRect()
    W = Math.max(320, rect.width || window.innerWidth)
    H = Math.max(320, rect.height || window.innerHeight)
    dpr = Math.min(window.devicePixelRatio || 1, 1.6)
    canvas.width = Math.round(W * dpr)
    canvas.height = Math.round(H * dpr)

    fontSize = Math.round(clamp(Math.min(W, H) / 112, 6.6, 10) * 10) / 10
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.font = fontFor(fontSize)
    const m = ctx.measureText('M').width || fontSize * 0.62
    cellW = Math.max(4.6, m)
    cellH = Math.max(9, fontSize * 1.24)
    cols = Math.ceil(W / cellW) + 2
    rows = Math.ceil(H / cellH) + 2
  }

  function newLayer(): HTMLCanvasElement {
    const c = document.createElement('canvas')
    c.width = canvas.width
    c.height = canvas.height
    const lc = c.getContext('2d')
    if (lc) {
      lc.setTransform(dpr, 0, 0, dpr, 0, 0)
      lc.font = fontFor(fontSize)
      lc.textAlign = 'center'
      lc.textBaseline = 'middle'
    }
    return c
  }

  /** Directional stroke: diagonals read as limbs instead of noise. */
  function branchGlyph(width: number, angle: number, t: number, r: () => number): string {
    const c = Math.cos(angle)
    const sn = Math.sin(angle)
    const diag = Math.abs(sn) > 0.86 ? '|' : Math.abs(c) > 0.94 ? '-' : c * sn > 0 ? '\\' : '/'
    if (width > 3.1) return r() < 0.08 ? '%' : '#'
    if (width > 2.2) return r() < 0.22 ? '%' : r() < 0.34 ? diag : '#'
    if (width > 1.55) return r() < 0.55 ? diag : r() < 0.55 ? '#' : '+'
    if (width > 1.0) return r() < 0.7 ? diag : r() < 0.5 ? '+' : ':'
    if (width > 0.6) return r() < 0.46 ? diag : r() < 0.5 ? ':' : '.'
    return t > 0.72 ? '.' : r() < 0.5 ? ':' : '\\'
  }

  function trunkColor(depth: number, r: () => number): number {
    const base = clamp(depth / 5, 0, 1)
    return clamp(Math.round(lerp(0, TRUNK_COLORS.length - 1, base * 0.8 + r() * 0.32)), 0, TRUNK_COLORS.length - 1)
  }

  /**
   * Draw one five-petalled blossom into a layer as an ASCII line drawing.
   * The petal radius follows |cos(2.5θ)| — five lobes, deep notches between.
   */
  function drawFlower(
    grid: Map<number, Cell>,
    cx: number,
    cy: number,
    R: number,
    rot: number,
    tintBase: number,
  ): void {
    const put = (x: number, y: number, g: string, c: number, p = 1) => {
      const gx = Math.round(x / cellW)
      const gy = Math.round(y / cellH)
      if (gx < 0 || gy < 0 || gx >= cols || gy >= rows) return
      const key = gy * cols + gx
      const prev = grid.get(key)
      if (prev && prev.p >= p) return
      grid.set(key, { g, c, p })
    }

    const radiusAt = (th: number) => {
      const lobe = Math.abs(Math.cos(2.5 * (th - rot)))
      return R * (0.42 + 0.58 * Math.pow(lobe, 0.6))
    }

    // Petal outlines, denser sampling for bigger flowers.
    const steps = Math.max(90, Math.round(R * 4.4))
    for (let i = 0; i < steps; i++) {
      const th = (i / steps) * TAU
      const rr = radiusAt(th)
      const lobe = Math.abs(Math.cos(2.5 * (th - rot)))
      const edge = rr > R * 0.78 ? (lobe > 0.85 ? '❀' : '*') : lobe > 0.6 ? '*' : '·'
      const tint = clamp(tintBase + (lobe > 0.7 ? 1 : 0), 0, BLOSSOM_COLORS.length - 1)
      put(cx + Math.cos(th) * rr, cy + Math.sin(th) * rr * 0.94, edge, tint, 3)

    }

    // A few radial veins per petal — like ink on paper.
    for (let k = 0; k < 5; k++) {
      const th = (k / 5) * TAU + rot + 0.62
      const reach = radiusAt(th) * 0.72
      for (let d = 1; d <= 3; d++) {
        const t = d / 4
        put(cx + Math.cos(th) * reach * t, cy + Math.sin(th) * reach * t * 0.94, '.', Math.max(0, tintBase - 3), 1)
      }
    }

    // Stamens radiating from the heart.
    const spokes = 6 + Math.floor(R / (cellW * 2.4))
    for (let k = 0; k < spokes; k++) {
      const th = (k / spokes) * TAU + rot * 0.5
      const len = R * (0.1 + 0.07 * ((k % 3) / 2))
      for (let d = 1; d <= 2; d++) {
        const t = d / 2
        put(cx + Math.cos(th) * len * t, cy + Math.sin(th) * len * t * 0.94, d === 2 ? '*' : '·', 6, 4)
      }
    }
    put(cx, cy, '✿', 6, 5)

  }

  function build(): void {
    measure()
    branchLayer = newLayer()
    flowerLayers.length = 0
    for (let i = 0; i < 6; i++) flowerLayers.push(newLayer())
    flowers.length = 0

    const branchGrid = new Map<number, Cell>()
    const flowerGrids: Array<Map<number, Cell>> = Array.from({ length: 6 }, () => new Map<number, Cell>())

    const putBranch = (x: number, y: number, g: string, c: number) => {
      const gx = Math.round(x / cellW)
      const gy = Math.round(y / cellH)
      if (gx < 0 || gy < 0 || gx >= cols || gy >= rows) return
      const key = gy * cols + gx
      const prev = branchGrid.get(key)
      if (prev && prev.p >= c) return
      branchGrid.set(key, { g, c, p: c })
    }

    const addFlower = (x: number, y: number, cells: number, depth: number, delayBase: number) => {
      if (flowers.length > 16) return
      if (x < -30 || y < -30 || x > W + 30 || y > H + 30) return
      const layer = clamp(depth - 1 + Math.floor(rnd() * 2), 0, 5)
      const fl: Flower = {
        x,
        y,
        r: cells,
        rot: rnd() * TAU,
        layer,
        tint: clamp(1 + Math.floor(rnd() * 4), 0, 6),
        phase: rnd() * TAU,
        delay: delayBase + rnd() * 400,
      }
      flowers.push(fl)
      drawFlower(flowerGrids[layer], x, y, cells * cellW, fl.rot, fl.tint)
    }

    interface Pt {
      x: number
      y: number
    }
    const S = (x: number, y: number): Pt => ({ x: x * W, y: y * H })

    /** Catmull-Rom through control points — limbs curve instead of zig-zagging. */
    const spline = (pts: Pt[], perSegment = 14): Pt[] => {
      const out: Pt[] = []
      const get = (i: number) => pts[clamp(i, 0, pts.length - 1)]
      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = get(i - 1)
        const p1 = get(i)
        const p2 = get(i + 1)
        const p3 = get(i + 2)
        for (let k = 0; k < perSegment; k++) {
          const t = k / perSegment
          const t2 = t * t
          const t3 = t2 * t
          out.push({
            x:
              0.5 *
              (2 * p1.x +
                (-p0.x + p2.x) * t +
                (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
                (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
            y:
              0.5 *
              (2 * p1.y +
                (-p0.y + p2.y) * t +
                (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
                (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
          })
        }
      }
      out.push(pts[pts.length - 1])
      return out
    }

    const strokePath = (pts: Pt[], width: number, withTwigs: boolean): void => {
      let prev = pts[0]
      pts.forEach((p, i) => {
        const t = i / Math.max(1, pts.length - 1)
        const w = width * (1 - t * 0.58)
        const ang = Math.atan2(p.y - prev.y, p.x - prev.x)
        const jitter = (noise1(i * 0.23 + width * 3.1) - 0.5) * cellW * 0.4
        const px = p.x + Math.cos(ang + Math.PI / 2) * jitter
        const py = p.y + Math.sin(ang + Math.PI / 2) * jitter
        putBranch(px, py, branchGlyph(w, ang, t, rnd), trunkColor(clamp(5 - Math.floor(w), 0, 6), rnd))
        if (w > 1.1) {
          const nx = Math.cos(ang + Math.PI / 2) * cellW
          const ny = Math.sin(ang + Math.PI / 2) * cellH * 0.78
          putBranch(px + nx, py + ny, branchGlyph(w * 0.68, ang, t, rnd), trunkColor(2, rnd))
          putBranch(px - nx, py - ny, branchGlyph(w * 0.52, ang, t, rnd), trunkColor(1, rnd))
        }

        if (withTwigs && i > 4 && i % 7 === 0 && rnd() < 0.55) {
          const dir = rnd() < 0.5 ? -1 : 1
          const tAng = clamp(ang + dir * (0.55 + rnd() * 0.5), -Math.PI + 0.2, -0.2)
          const len = H * (0.04 + rnd() * 0.05)
          const end1: Pt = { x: px + Math.cos(tAng) * len * 0.6, y: py + Math.sin(tAng) * len * 0.6 }
          const end2: Pt = { x: px + Math.cos(tAng + dir * 0.22) * len, y: py + Math.sin(tAng + dir * 0.22) * len }
          strokePath(spline([{ x: px, y: py }, end1, end2], 5), 0.5, false)
          if (rnd() < 0.5) addFlower(end2.x, end2.y, 3.4 + rnd() * 3.2, 5, 340)
        }
        prev = p
      })
    }

    // ── composition: one branch, entering bottom-right, blooming upward ──
    strokePath(spline([S(0.875, 1.09), S(0.86, 0.97), S(0.825, 0.87), S(0.79, 0.77)], 16), 4.3, false)

    strokePath(spline([S(0.827, 0.885), S(0.9, 0.765), S(0.945, 0.625), S(0.915, 0.48), S(0.845, 0.36)], 13), 2.5, true)
    addFlower(S(0.845, 0.36).x, S(0.845, 0.36).y, 12.5, 4, 180)
    addFlower(S(0.945, 0.625).x, S(0.945, 0.625).y, 9.4, 2, 60)

    strokePath(spline([S(0.79, 0.77), S(0.71, 0.69), S(0.64, 0.58), S(0.615, 0.45), S(0.67, 0.33), S(0.75, 0.25)], 12), 2.1, true)
    addFlower(S(0.75, 0.25).x, S(0.75, 0.25).y, 13.5, 4, 240)
    addFlower(S(0.615, 0.45).x, S(0.615, 0.45).y, 8.8, 2, 90)

    strokePath(spline([S(0.772, 0.8), S(0.748, 0.68), S(0.775, 0.56), S(0.835, 0.47)], 11), 1.6, true)
    addFlower(S(0.835, 0.47).x, S(0.835, 0.47).y, 10.5, 3, 300)


    paintLayer(branchLayer, branchGrid)
    branchGlyphCount = branchGrid.size
    let count = 0
    flowerLayers.forEach((layer, i) => {
      paintLayer(layer, flowerGrids[i])
      count += flowerGrids[i].size
    })
    flowerGlyphCount = count
  }

  function paintLayer(layer: HTMLCanvasElement, grid: Map<number, Cell>): void {
    const lc = layer.getContext('2d')
    if (!lc) return
    const byGlyph = new Map<string, number[]>()
    for (const [key, cell] of grid) {
      const k = `${cell.g}|${cell.c}`
      let arr = byGlyph.get(k)
      if (!arr) {
        arr = []
        byGlyph.set(k, arr)
      }
      arr.push((key % cols) * cellW + cellW / 2, Math.floor(key / cols) * cellH + cellH / 2)
    }
    for (const [k, pts] of byGlyph) {
      const [g, c] = k.split('|')
      lc.fillStyle = BLOSSOM_COLORS[Number(c)] ?? BLOSSOM_COLORS[4]
      // Branch layers use the cooler trunk ramp.
      if (layer === branchLayer) lc.fillStyle = TRUNK_COLORS[Number(c)] ?? TRUNK_COLORS[3]
      for (let i = 0; i < pts.length; i += 2) lc.fillText(g, pts[i], pts[i + 1])
    }
  }

  function spawnPetal(x: number, y: number, burst = false): void {
    if (petals.length > 200) return
    petals.push({
      x,
      y,
      vx: (Math.random() - 0.5) * (burst ? 160 : 24),
      vy: burst ? (Math.random() - 0.5) * 130 - 40 : 8 + Math.random() * 16,
      life: 0,
      max: 7 + Math.random() * 9,
      g: Math.floor(Math.random() * PETAL_GLYPHS.length),
      phase: Math.random() * TAU,
      amp: 6 + Math.random() * 20,
      tint: 2 + Math.floor(Math.random() * 5),
    })
  }

  function ambientPetal(): void {
    if (!flowers.length) return
    const f = flowers[Math.floor(Math.random() * flowers.length)]
    spawnPetal(f.x + (Math.random() - 0.5) * f.r * cellW, f.y + (Math.random() - 0.5) * f.r * cellH)
  }

  function draw(now: number): void {
    if (!branchLayer) return
    const t = now / 1000
    const dt = Math.min(0.05, (now - lastTime) / 1000)
    lastTime = now

    ctx.clearRect(0, 0, W, H)

    if (now - lastMoveAt > 900) {
      targetWindX = Math.sin(t * 0.33) * 6 + scrollProgress * 8
      targetWindY = 0
    }
    windX = lerp(windX, targetWindX, 0.055)
    windY = lerp(windY, targetWindY, 0.055)

    const sway = Math.sin(t * 0.5) * 2.4 + windX * 0.26
    const bob = Math.cos(t * 0.4) * 1.2

    // Branches grow upward out of the corner.
    const growT = reduce ? 1 : easeOut(clamp((now - startAt) / 2400, 0, 1))
    if (growT < 1) {
      ctx.save()
      ctx.beginPath()
      ctx.rect(0, H * (1 - growT), W, H * growT)
      ctx.clip()
    }
    ctx.globalAlpha = 0.92
    ctx.drawImage(branchLayer, sway, bob, W, H)
    ctx.globalAlpha = 1
    if (growT < 1) ctx.restore()

    // Blossoms, one layer at a time, blooming outward from the trunk.
    for (let i = 0; i < flowerLayers.length; i++) {
      const delay = 900 + i * 230
      const a = reduce ? 1 : clamp((now - startAt - delay) / 800, 0, 1)
      if (a <= 0.01) continue
      ctx.globalAlpha = easeOut(a)
      ctx.drawImage(flowerLayers[i], sway, bob, W, H)
    }
    ctx.globalAlpha = 1

    // Glints where the pointer touches a blossom.
    if (pointerActive) {
      ctx.font = fontFor(fontSize)
      ctx.fillStyle = BLOSSOM_COLORS[6]
      for (const f of flowers) {
        const dx = pointerX - f.x
        const dy = pointerY - f.y
        const d2 = dx * dx + dy * dy
        const reach = f.r * cellW + 90
        if (d2 > reach * reach) continue
        const k = 1 - Math.sqrt(d2) / reach
        ctx.globalAlpha = 0.25 + k * 0.55
        const rr = f.r * cellW * 0.5
        for (let s = 0; s < 3; s++) {
          const ang = t * 1.6 + f.phase + s * 2.1
          ctx.fillText(s === 0 ? '✿' : '·', f.x + Math.cos(ang) * rr, f.y + Math.sin(ang) * rr * 0.9)
        }
      }
      ctx.globalAlpha = 1
    }

    // Falling petals.
    if (!reduce) {
      petalAcc += dt * clamp(1.8 + scrollProgress * 5, 1.8, 7)
      while (petalAcc >= 1) {
        petalAcc -= 1
        if (Math.random() < 0.6) ambientPetal()
      }
    }

    const buckets = new Map<string, number[]>()
    for (let i = petals.length - 1; i >= 0; i--) {
      const p = petals[i]
      p.life += dt
      p.vy = clamp(p.vy + 9 * dt, -80, 92)
      const swirl = Math.sin(t * 1.5 + p.phase) * p.amp
      p.x += (p.vx + windX * 2.2 + swirl) * dt
      p.y += (p.vy + windY * 1.6) * dt
      p.vx *= 1 - 0.4 * dt

      if (pointerActive) {
        const dx = p.x - pointerX
        const dy = p.y - pointerY
        const d2 = dx * dx + dy * dy
        if (d2 < 130 * 130 && d2 > 1) {
          const d = Math.sqrt(d2)
          const force = (1 - d / 130) * 420
          p.vx += (dx / d) * force * dt
          p.vy += (dy / d) * force * dt
        }
      }

      const fade = p.life > p.max - 1.6 ? clamp((p.max - p.life) / 1.6, 0, 1) : 1
      if (fade <= 0.02 || p.y > H + 40 || p.x < -60 || p.x > W + 60) {
        petals.splice(i, 1)
        continue
      }
      const g = PETAL_GLYPHS[(p.g + Math.floor(t * 2 + p.phase)) % PETAL_GLYPHS.length]
      const key = `${g}|${p.tint}|${Math.round(fade * 4)}`
      let arr = buckets.get(key)
      if (!arr) {
        arr = []
        buckets.set(key, arr)
      }
      arr.push(p.x, p.y)
    }

    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = fontFor(fontSize)
    for (const [key, pts] of buckets) {
      const [glyph, tint, fadeStep] = key.split('|')
      ctx.globalAlpha = clamp(Number(fadeStep) / 4, 0.12, 0.92)
      ctx.fillStyle = BLOSSOM_COLORS[Number(tint)]
      for (let i = 0; i < pts.length; i += 2) ctx.fillText(glyph, pts[i], pts[i + 1])
    }
    ctx.globalAlpha = 1

    // Click ripples.
    for (let i = rings.length - 1; i >= 0; i--) {
      const ring = rings[i]
      ring.life += dt
      const k = ring.life / ring.max
      if (k >= 1) {
        rings.splice(i, 1)
        continue
      }
      const radius = 10 + 230 * (1 - Math.pow(1 - k, 2))
      const count = Math.max(10, Math.floor(radius / 7))
      ctx.globalAlpha = (1 - k) * 0.7
      ctx.fillStyle = BLOSSOM_COLORS[5]
      for (let j = 0; j < count; j++) {
        const ang = (j / count) * TAU + k * 1.2
        ctx.fillText(RING_GLYPHS[j % RING_GLYPHS.length], ring.x + Math.cos(ang) * radius, ring.y + Math.sin(ang) * radius * 0.72)
      }
    }
    ctx.globalAlpha = 1

    fpsAcc += 1 / Math.max(dt, 0.001)
    fpsFrames++
    if (now - lastReport > 480) {
      fpsValue = fpsAcc / Math.max(1, fpsFrames)
      fpsAcc = 0
      fpsFrames = 0
      lastReport = now
      opts.onStats?.({
        glyphs: branchGlyphCount + flowerGlyphCount,
        fps: Math.round(fpsValue),
        wind: windX,
        depth: 6,
      })
    }
  }

  function frame(now: number): void {
    if (!running || destroyed) return
    draw(now)
    raf = requestAnimationFrame(frame)
  }

  function start(): void {
    if (reduce) {
      startAt = performance.now() - 20_000
      lastTime = performance.now()
      draw(performance.now())
      opts.onStats?.({ glyphs: branchGlyphCount + flowerGlyphCount, fps: 60, wind: 0, depth: 6 })
      return
    }
    raf = requestAnimationFrame(frame)
  }

  let resizeTimer = 0
  const onResize = () => {
    window.clearTimeout(resizeTimer)
    resizeTimer = window.setTimeout(() => {
      build()
      startAt = performance.now()
      lastTime = performance.now()
      petals.length = 0
      if (reduce) draw(performance.now())
    }, 200)
  }

  const onPointerMove = (e: PointerEvent) => {
    const now = performance.now()
    const dtm = Math.max(8, now - lastMoveAt)
    const dx = e.clientX - pointerX
    const dy = e.clientY - pointerY
    pointerX = e.clientX
    pointerY = e.clientY
    pointerActive = e.pointerType !== 'touch'
    lastMoveAt = now
    if (Number.isFinite(dx)) {
      targetWindX = clamp(targetWindX + (dx / dtm) * 26, -55, 55)
      targetWindY = clamp(targetWindY + (dy / dtm) * 18, -32, 32)
    }
    window.clearTimeout(windTimer)
    windTimer = window.setTimeout(() => {
      targetWindX = 0
      targetWindY = 0
    }, 260)
  }

  const onPointerLeave = () => {
    pointerActive = false
    targetWindX = 0
    targetWindY = 0
  }

  const onPointerDown = (e: PointerEvent) => {
    for (let i = 0; i < 26; i++) spawnPetal(e.clientX, e.clientY, true)
    rings.push({ x: e.clientX, y: e.clientY, life: 0, max: 1.25 })
  }

  const onVisibility = () => {
    running = !document.hidden
    if (running && !reduce) {
      lastTime = performance.now()
      raf = requestAnimationFrame(frame)
    } else {
      cancelAnimationFrame(raf)
    }
  }

  const boot = () => {
    if (destroyed) return
    build()
    startAt = performance.now()
    lastTime = performance.now()
    start()
  }
  if (document.fonts?.ready) document.fonts.ready.then(boot).catch(boot)
  else boot()

  window.addEventListener('resize', onResize, { passive: true })
  window.addEventListener('pointermove', onPointerMove, { passive: true })
  window.addEventListener('pointerdown', onPointerDown, { passive: true })
  document.addEventListener('pointerleave', onPointerLeave)
  document.addEventListener('visibilitychange', onVisibility)

  return {
    destroy() {
      destroyed = true
      running = false
      cancelAnimationFrame(raf)
      window.clearTimeout(resizeTimer)
      window.clearTimeout(windTimer)
      window.removeEventListener('resize', onResize)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('pointerleave', onPointerLeave)
      document.removeEventListener('visibilitychange', onVisibility)
    },
    burst(x: number, y: number) {
      for (let i = 0; i < 24; i++) spawnPetal(x, y, true)
      rings.push({ x, y, life: 0, max: 1.1 })
    },
    setScroll(progress: number) {
      scrollProgress = clamp(progress, 0, 1)
    },
  }
}
