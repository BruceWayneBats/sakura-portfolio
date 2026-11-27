import '@fontsource-variable/inter-tight'
import '@fontsource-variable/jetbrains-mono'
import '@fontsource/playfair-display/400.css'
import '@fontsource/playfair-display/700.css'
import '@fontsource/playfair-display/400-italic.css'
import '@fontsource/playfair-display/500-italic.css'
import './style.css'

import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { createSakura } from './lib/sakura'
import { renderStack, renderWorks } from './works'

gsap.registerPlugin(ScrollTrigger)

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
const finePointer = window.matchMedia('(pointer: fine)').matches

/* ─────────────────────────── content ─────────────────────────── */
const worklist = document.getElementById('worklist')
const stackGrid = document.getElementById('stack-grid')
if (worklist) renderWorks(worklist)
if (stackGrid) renderStack(stackGrid)

/* ─────────────────────────── loader ─────────────────────────── */
const loader = document.getElementById('loader')
const fill = document.getElementById('loader-fill')
const pct = document.getElementById('loader-pct')
const loaderText = document.getElementById('loader-text')

// The curtain is decorative: it must never gate the page on `load`.
// It runs on a fixed, short budget and on font readiness, whichever is first.
const MIN_LOADER = 760
let progress = 0
let loaderDone = false
let loading = false

function beginLoader(): void {
  if (loading || loaderDone) return
  loading = true
  const startedAt = performance.now()
  const step = () => {
    const t = Math.min(1, (performance.now() - startedAt) / MIN_LOADER)
    const eased = 1 - Math.pow(1 - t, 2)
    progress += (eased * 100 - progress) * 0.3
    if (t >= 1) progress = 100
    if (fill) fill.style.transform = `scaleX(${progress / 100})`
    if (pct) pct.textContent = `${Math.round(progress)}%`
    if (loaderText) {
      loaderText.textContent = progress < 40 ? 'прорастает' : progress < 78 ? 'распускается' : 'лепестки'
    }
    if (progress < 99.5) requestAnimationFrame(step)
    else window.setTimeout(finishLoader, 140)
  }
  requestAnimationFrame(step)
}

function finishLoader(): void {
  if (!loader || loaderDone) return
  loaderDone = true
  loader.classList.add('is-done')
  window.setTimeout(() => loader.remove(), 900)
  startHero()
}

if (document.fonts?.ready) {
  document.fonts.ready.then(beginLoader).catch(beginLoader)
  window.setTimeout(beginLoader, 900)
} else {
  beginLoader()
}
// Last-resort curtain lift.
window.setTimeout(finishLoader, 2600)

/* ─────────────────────────── sakura ─────────────────────────── */
const canvas = document.getElementById('sakura') as HTMLCanvasElement | null
const specimen = document.getElementById('specimen-art')
if (specimen) {
  specimen.textContent = [
    '        .   ·   .',
    '     ·    ✿    ·',
    '  .     ✿ ✿ ✿     .',
    '     ·    ✿    ·',
    '        .   ·   .',
    '   ───────────────',
    '    stem · 花 · bud',
  ].join('\n')
}

const mGlyphs = document.getElementById('m-glyphs')
const mFps = document.getElementById('m-fps')
const mWind = document.getElementById('m-wind')
const mDepth = document.getElementById('m-depth')
const fpsEl = document.getElementById('fps')

const sakura = canvas
  ? createSakura(canvas, {
      onStats: (s) => {
        if (mGlyphs) mGlyphs.textContent = s.glyphs.toLocaleString('ru-RU')
        if (mFps) mFps.textContent = String(s.fps)
        if (fpsEl) fpsEl.textContent = String(s.fps)
        if (mWind) mWind.textContent = (s.wind / 50 + 0.5).toFixed(2)
        if (mDepth) mDepth.textContent = String(s.depth).padStart(2, '0')
      },
    })
  : null

/* ─────────────────────────── smooth scroll ─────────────────────────── */
let lenis: Lenis | null = null
if (!reduce) {
  lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 1, smoothWheel: true })
  lenis.on('scroll', ScrollTrigger.update)
  gsap.ticker.add((time) => lenis?.raf(time * 1000))
  gsap.ticker.lagSmoothing(0)
  lenis.on('scroll', ({ scroll }: { scroll: number }) => {
    const max = document.documentElement.scrollHeight - window.innerHeight
    sakura?.setScroll(max > 0 ? scroll / max : 0)
  })
} else {
  window.addEventListener(
    'scroll',
    () => {
      const max = document.documentElement.scrollHeight - window.innerHeight
      sakura?.setScroll(max > 0 ? window.scrollY / max : 0)
    },
    { passive: true },
  )
}

document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach((a) => {
  a.addEventListener('click', (e) => {
    const id = a.getAttribute('href')
    if (!id || id === '#') return
    const target = document.querySelector<HTMLElement>(id)
    if (!target) return
    e.preventDefault()
    if (lenis) lenis.scrollTo(target, { offset: -40, duration: 1.4 })
    else target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
  })
})

/* ─────────────────────────── scroll progress ─────────────────────────── */
const progressBar = document.createElement('div')
progressBar.className = 'progress'
progressBar.setAttribute('aria-hidden', 'true')
document.body.appendChild(progressBar)
const syncProgress = () => {
  const max = document.documentElement.scrollHeight - window.innerHeight
  const p = max > 0 ? clamp01(window.scrollY / max) : 0
  progressBar.style.transform = `scaleX(${p})`
}
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)
window.addEventListener('scroll', syncProgress, { passive: true })
window.addEventListener('resize', syncProgress, { passive: true })
syncProgress()

/* ─────────────────────────── clock ─────────────────────────── */
const clock = document.getElementById('clock')
function tickClock(): void {
  if (!clock) return
  clock.textContent = new Intl.DateTimeFormat('ru-RU', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    timeZone: 'Europe/Moscow',
  }).format(new Date())
}
tickClock()
window.setInterval(tickClock, 1000)

/* ─────────────────────────── marquee ─────────────────────────── */
document.querySelectorAll<HTMLElement>('.ticker__track').forEach((track) => {
  const clone = track.cloneNode(true) as HTMLElement
  clone.setAttribute('aria-hidden', 'true')
  track.parentElement?.appendChild(clone)
})

/* ─────────────────────────── hero intro ─────────────────────────── */
function startHero(): void {
  if (reduce) {
    gsap.set('.reveal-up', { clearProps: 'all' })
    return
  }
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } })
  tl.from(
    '.hero .line__in',
    { yPercent: 118, duration: 1.35, stagger: 0.1, ease: 'expo.out' },
    0.15,
  )
  tl.from(
    '.hero__sub, .hero__side, .hero__foot .hint, .hero__foot .coords, .hero__foot .scroll',
    { autoAlpha: 0, y: 22, duration: 1.1, stagger: 0.06 },
    0.55,
  )
}

// Fallback in case the loader never completes (blocked font, etc.).
window.setTimeout(() => {
  if (!loaderDone) finishLoader()
}, 3000)

/* ─────────────────────────── reveals ─────────────────────────── */
const revealEls = gsap.utils.toArray<HTMLElement>('.reveal-up')
if (!reduce) {
  revealEls.forEach((el) => {
    if (el.closest('.hero')) return
    // These get their own staggered reveal below — two tweens would fight.
    if (el.matches('.principles li, .timeline li')) return
    gsap.from(el, {
      autoAlpha: 0,
      y: 26,
      duration: 1,
      ease: 'power3.out',
      scrollTrigger: { trigger: el, start: 'top 88%', once: true },
    })
  })

  gsap.utils.toArray<HTMLElement>('.principles li').forEach((el, i) => {
    gsap.from(el, {
      autoAlpha: 0,
      x: -18,
      duration: 0.9,
      delay: i * 0.06,
      ease: 'power3.out',
      scrollTrigger: { trigger: el.parentElement, start: 'top 78%', once: true },
    })
  })

  gsap.utils.toArray<HTMLElement>('.timeline li').forEach((el, i) => {
    gsap.from(el, {
      autoAlpha: 0,
      y: 30,
      duration: 0.9,
      delay: i * 0.05,
      ease: 'power3.out',
      scrollTrigger: { trigger: el, start: 'top 90%', once: true },
    })
  })

  gsap.utils.toArray<HTMLElement>('.work').forEach((el, i) => {
    gsap.from(el, {
      autoAlpha: 0,
      y: 26,
      duration: 0.9,
      delay: Math.min(i * 0.05, 0.2),
      ease: 'power3.out',
      scrollTrigger: { trigger: el, start: 'top 92%', once: true },
    })
  })

  // Hero drifts away as you scroll.
  gsap.to('.hero__main', {
    yPercent: -12,
    autoAlpha: 0.25,
    ease: 'none',
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true },
  })
}

/* ─────────────────────────── chapter nav ─────────────────────────── */
const chapterLinks = Array.from(document.querySelectorAll<HTMLElement>('[data-chapter]'))
const sections = chapterLinks
  .map((link) => document.querySelector<HTMLElement>(`#${link.dataset.chapter}`))
  .filter((el): el is HTMLElement => Boolean(el))

if ('IntersectionObserver' in window && sections.length) {
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return
        const id = entry.target.id
        chapterLinks.forEach((l) => l.classList.toggle('is-active', l.dataset.chapter === id))
      })
    },
    { rootMargin: '-45% 0px -45% 0px', threshold: 0 },
  )
  sections.forEach((s) => io.observe(s))
}

/* ─────────────────────────── scramble on hover ─────────────────────────── */
const GLYPHS = '✿❀花·+*#%&@░▒▓'
function scramble(el: HTMLElement): void {
  const original = el.dataset.original ?? el.textContent ?? ''
  el.dataset.original = original
  let frame = 0
  const total = 16
  cancelAnimationFrame(Number(el.dataset.raf ?? 0))
  const step = () => {
    frame++
    const revealed = Math.floor((frame / total) * original.length)
    let out = ''
    for (let i = 0; i < original.length; i++) {
      out += i < revealed ? original[i] : original[i] === ' ' ? ' ' : GLYPHS[Math.floor(Math.random() * GLYPHS.length)]
    }
    el.textContent = out
    if (frame < total) el.dataset.raf = String(requestAnimationFrame(step))
    else el.textContent = original
  }
  el.dataset.raf = String(requestAnimationFrame(step))
}
document.querySelectorAll<HTMLElement>('[data-scramble]').forEach((el) => {
  el.dataset.original = el.textContent ?? ''
  el.addEventListener('pointerenter', () => scramble(el))
})

/* ─────────────────────────── works accordion ─────────────────────────── */
document.querySelectorAll<HTMLButtonElement>('.work__row').forEach((btn) => {
  const panel = document.getElementById(btn.getAttribute('aria-controls') ?? '')
  if (!panel) return
  btn.addEventListener('click', () => {
    const open = btn.getAttribute('aria-expanded') === 'true'
    document.querySelectorAll<HTMLButtonElement>('.work__row[aria-expanded="true"]').forEach((other) => {
      if (other === btn) return
      other.setAttribute('aria-expanded', 'false')
      const otherPanel = document.getElementById(other.getAttribute('aria-controls') ?? '')
      if (otherPanel) collapse(otherPanel)
    })
    if (open) {
      btn.setAttribute('aria-expanded', 'false')
      collapse(panel)
    } else {
      btn.setAttribute('aria-expanded', 'true')
      expand(panel)
    }
  })
})

function expand(panel: HTMLElement): void {
  panel.hidden = false
  const h = panel.scrollHeight
  if (reduce) {
    panel.style.height = 'auto'
    return
  }
  gsap.fromTo(
    panel,
    { height: 0, autoAlpha: 0 },
    {
      height: h,
      autoAlpha: 1,
      duration: 0.55,
      ease: 'power3.out',
      onComplete: () => {
        panel.style.height = 'auto'
      },
    },
  )
}

function collapse(panel: HTMLElement): void {
  if (reduce) {
    panel.hidden = true
    return
  }
  gsap.to(panel, {
    height: 0,
    autoAlpha: 0,
    duration: 0.4,
    ease: 'power2.inOut',
    onComplete: () => {
      panel.hidden = true
      panel.style.height = ''
    },
  })
}

/* ─────────────────────────── copy handle ─────────────────────────── */
const copyBtn = document.getElementById('copy-handle') as HTMLButtonElement | null
copyBtn?.addEventListener('click', async () => {
  const handle = copyBtn.dataset.handle ?? '@BruceWayneBats'
  const label = copyBtn.querySelector('span')
  try {
    await navigator.clipboard.writeText(handle)
    if (label) label.textContent = 'Скопировано ✓'
  } catch {
    if (label) label.textContent = handle
  }
  copyBtn.classList.add('is-copied')
  window.setTimeout(() => {
    if (label) label.textContent = 'Скопировать ник'
    copyBtn.classList.remove('is-copied')
  }, 1900)
})

/* ─────────────────────────── mobile menu ─────────────────────────── */
const navToggle = document.querySelector<HTMLButtonElement>('.nav__toggle')
const menu = document.getElementById('menu')
const setMenu = (open: boolean) => {
  if (!menu || !navToggle) return
  menu.classList.toggle('is-open', open)
  navToggle.setAttribute('aria-expanded', String(open))
  navToggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Меню')
  if (lenis) open ? lenis.stop() : lenis.start()
  document.documentElement.classList.toggle('menu-open', open)
}
navToggle?.addEventListener('click', () => setMenu(navToggle.getAttribute('aria-expanded') !== 'true'))
menu?.querySelectorAll('a').forEach((a) => {
  a.addEventListener('click', () => {
    setMenu(false)
    const id = a.getAttribute('href')
    const target = id ? document.querySelector<HTMLElement>(id) : null
    if (!target) return
    // Lenis ignores scrollTo while stopped, so wait one frame for start().
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (lenis) lenis.scrollTo(target, { offset: -40, duration: 1.4 })
        else target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
      })
    })
  })
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') setMenu(false)
})
// Past the mobile breakpoint the overlay has no reason to stay open.
window.matchMedia('(min-width: 1181px)').addEventListener('change', (e) => {
  if (e.matches) setMenu(false)
})

/* ─────────────────────────── cursor ─────────────────────────── */
if (finePointer && !reduce) {
  const cursor = document.createElement('div')
  cursor.className = 'cursor'
  cursor.setAttribute('aria-hidden', 'true')
  cursor.innerHTML = '<span class="cursor__ring"></span><span class="cursor__dot">+</span>'
  document.body.appendChild(cursor)
  document.documentElement.classList.add('has-cursor')

  const ring = cursor.querySelector<HTMLElement>('.cursor__ring')
  const dot = cursor.querySelector<HTMLElement>('.cursor__dot')
  let mx = window.innerWidth / 2
  let my = window.innerHeight / 2
  let rx = mx
  let ry = my

  window.addEventListener('pointermove', (e) => {
    mx = e.clientX
    my = e.clientY
    if (dot) dot.style.transform = `translate3d(${mx}px, ${my}px, 0)`
    const hover = (e.target as HTMLElement | null)?.closest('a, button, [data-scramble]')
    cursor.classList.toggle('is-hot', Boolean(hover))
  })

  const loop = () => {
    rx += (mx - rx) * 0.16
    ry += (my - ry) * 0.16
    if (ring) ring.style.transform = `translate3d(${rx}px, ${ry}px, 0)`
    requestAnimationFrame(loop)
  }
  requestAnimationFrame(loop)

  document.addEventListener('pointerdown', () => cursor.classList.add('is-down'))
  document.addEventListener('pointerup', () => cursor.classList.remove('is-down'))
}

/* ─────────────────────────── magnetic buttons ─────────────────────────── */
if (finePointer && !reduce) {
  document.querySelectorAll<HTMLElement>('.btn').forEach((btn) => {
    btn.addEventListener('pointermove', (e) => {
      const r = btn.getBoundingClientRect()
      const x = (e.clientX - r.left - r.width / 2) * 0.18
      const y = (e.clientY - r.top - r.height / 2) * 0.28
      gsap.to(btn, { x, y, duration: 0.4, ease: 'power2.out' })
    })
    btn.addEventListener('pointerleave', () => {
      gsap.to(btn, { x: 0, y: 0, duration: 0.6, ease: 'elastic.out(1, 0.5)' })
    })
  })
}

/* ─────────────────────────── misc ─────────────────────────── */
// Keep the year in the footer honest.
document.querySelectorAll<HTMLElement>('[data-year]').forEach((el) => {
  el.textContent = String(new Date().getFullYear())
})
