import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'

const URL = process.env.URL ?? 'http://localhost:4319/'
const OUT = 'shots'
await mkdir(OUT, { recursive: true })

const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })

const problems = []
page.on('console', (m) => {
  if (m.type() === 'error' || m.type() === 'warning') problems.push(`[${m.type()}] ${m.text()}`)
})
page.on('pageerror', (e) => problems.push(`[pageerror] ${e.message}`))
page.on('requestfailed', (r) => problems.push(`[requestfailed] ${r.url()} ${r.failure()?.errorText}`))

await page.goto(URL, { waitUntil: 'networkidle' })
// Wait for the intro to finish instead of guessing a timeout.
await page.waitForFunction(() => !document.getElementById('loader'), null, { timeout: 12000 })
await page.waitForTimeout(2200)
await page.mouse.move(900, 400)
await page.mouse.move(1100, 300, { steps: 20 })
await page.waitForTimeout(800)

const report = await page.evaluate(() => {
  const out = {}
  out.title = document.title
  out.hOverflow = document.documentElement.scrollWidth - window.innerWidth
  out.loaderGone = !document.getElementById('loader')
  out.canvas = (() => {
    const c = document.getElementById('sakura')
    return c ? { w: c.width, h: c.height, css: c.getBoundingClientRect().width } : null
  })()
  out.fonts = {
    playfair: document.fonts.check('700 40px "Playfair Display"'),
    mono: document.fonts.check('400 12px "JetBrains Mono Variable"'),
    sans: document.fonts.check('400 16px "Inter Tight Variable"'),
  }
  out.fpHero = (() => {
    const h = document.querySelector('.hero .display')
    if (!h) return null
    const r = h.getBoundingClientRect()
    return { w: Math.round(r.width), h: Math.round(r.height) }
  })()
  out.stats = {
    works: document.querySelectorAll('.work').length,
    stack: document.querySelectorAll('.stack__group').length,
    principles: document.querySelectorAll('.principles li').length,
    timeline: document.querySelectorAll('.timeline li').length,
    petalsCanvasPx: document.getElementById('sakura')?.width,
  }
  out.metrics = {
    glyphs: document.getElementById('m-glyphs')?.textContent,
    fps: document.getElementById('m-fps')?.textContent,
    wind: document.getElementById('m-wind')?.textContent,
    clock: document.getElementById('clock')?.textContent,
  }
  out.hiddenReveals = Array.from(document.querySelectorAll('.reveal-up')).filter((el) => {
    const cs = getComputedStyle(el)
    return Number(cs.opacity) < 0.05 || cs.visibility === 'hidden'
  }).length
  out.bodyBg = getComputedStyle(document.body).backgroundColor
  out.h1Color = getComputedStyle(document.querySelector('.display .line__in')).color
  // Every heading should be non-empty and not clipped sideways.
  out.clipped = Array.from(document.querySelectorAll('h1, h2, h3, p')).filter((el) => {
    const r = el.getBoundingClientRect()
    return r.width > 0 && (r.right > window.innerWidth + 2 || r.left < -2)
  }).length
  return out
})

console.log(JSON.stringify(report, null, 2))

await page.screenshot({ path: `${OUT}/01-hero.png` })

// Work row interaction
const row = page.locator('.work__row').first()
await row.scrollIntoViewIfNeeded()
await page.waitForTimeout(900)
await row.hover()
await page.waitForTimeout(500)
await row.click()
await page.waitForTimeout(900)
const accordion = await page.evaluate(() => {
  const btn = document.querySelector('.work__row')
  const panel = document.getElementById(btn.getAttribute('aria-controls'))
  return {
    expanded: btn.getAttribute('aria-expanded'),
    panelHeight: panel ? Math.round(panel.getBoundingClientRect().height) : 0,
  }
})
console.log('accordion:', JSON.stringify(accordion))
await page.screenshot({ path: `${OUT}/02-works-open.png` })

// Copy button
await page.locator('#contact').scrollIntoViewIfNeeded()
await page.waitForTimeout(1200)
await page.screenshot({ path: `${OUT}/03-contact.png` })
await page.locator('#copy-handle').click()
await page.waitForTimeout(300)
const copyLabel = await page.locator('#copy-handle span').first().textContent()
console.log('copy label:', copyLabel)

// Sections screenshots
for (const [id, name] of [
  ['approach', '04-approach'],
  ['stack', '05-stack'],
]) {
  await page.locator(`#${id}`).scrollIntoViewIfNeeded()
  await page.waitForTimeout(1000)
  await page.screenshot({ path: `${OUT}/${name}.png` })
}

// Scroll through the whole page to trigger all reveals
for (let i = 0; i < 14; i++) {
  await page.mouse.wheel(0, 700)
  await page.waitForTimeout(180)
}
await page.waitForTimeout(1200)
const afterScroll = await page.evaluate(() => ({
  hiddenReveals: Array.from(document.querySelectorAll('.reveal-up')).filter((el) => {
    const cs = getComputedStyle(el)
    return Number(cs.opacity) < 0.05 || cs.visibility === 'hidden'
  }).length,
  scrollY: Math.round(window.scrollY),
}))
console.log('after scroll:', JSON.stringify(afterScroll))
await page.screenshot({ path: `${OUT}/06-full.png`, fullPage: true })

// Mobile
const mobile = await browser.newPage({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
})
mobile.on('pageerror', (e) => problems.push(`[mobile pageerror] ${e.message}`))
await mobile.goto(URL, { waitUntil: 'networkidle' })
await mobile.waitForTimeout(3200)
const mobileReport = await mobile.evaluate(() => ({
  hOverflow: document.documentElement.scrollWidth - window.innerWidth,
  displayFont: Number.parseFloat(getComputedStyle(document.querySelector('.display')).fontSize),
  navLinksVisible: getComputedStyle(document.querySelector('.nav__links')).display,
  canvasCss: document.getElementById('sakura').getBoundingClientRect().width,
  workRows: document.querySelectorAll('.work__row').length,
}))
console.log('mobile:', JSON.stringify(mobileReport))
await mobile.screenshot({ path: `${OUT}/07-mobile.png` })
await mobile.screenshot({ path: `${OUT}/08-mobile-full.png`, fullPage: true })

// Wide screen sanity
const wide = await browser.newPage({ viewport: { width: 1920, height: 1080 } })
await wide.goto(URL, { waitUntil: 'networkidle' })
await wide.waitForTimeout(2400)
const wideReport = await wide.evaluate(() => ({
  hOverflow: document.documentElement.scrollWidth - window.innerWidth,
  glyphs: document.getElementById('m-glyphs')?.textContent,
}))
console.log('wide:', JSON.stringify(wideReport))
await wide.screenshot({ path: `${OUT}/09-wide.png` })

console.log('\nPROBLEMS:', problems.length ? problems : 'none')
await browser.close()
