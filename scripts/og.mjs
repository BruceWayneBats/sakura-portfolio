import { chromium } from 'playwright'
import { readFile, writeFile } from 'node:fs/promises'

const URL = process.env.URL ?? 'http://localhost:4319/'
const browser = await chromium.launch({ channel: 'chrome' })

// ── Open Graph card: the real canvas, real fonts, real palette ──
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2 })
await page.goto(URL, { waitUntil: 'networkidle' })
await page.waitForTimeout(3800)

const sakura = await page.evaluate(() => document.getElementById('sakura')?.toDataURL('image/png') ?? '')

await page.evaluate((dataUrl) => {
  document.body.innerHTML = ''
  document.body.style.margin = '0'
  const wrap = document.createElement('div')
  wrap.style.cssText = 'position:relative;width:1200px;height:630px;overflow:hidden;background:#0f0a0d;'
  wrap.innerHTML = `
    <div style="position:absolute;inset:0;background:
      radial-gradient(90% 80% at 92% 8%, #2a1520 0%, transparent 60%),
      radial-gradient(70% 60% at 4% 96%, #1c1017 0%, transparent 62%);"></div>
    <img src="${dataUrl}" style="position:absolute;inset:0;width:1200px;height:630px;opacity:.82" />
    <div style="position:absolute;inset:0;background:linear-gradient(90deg,rgba(15,10,13,.94) 0%,rgba(15,10,13,.72) 44%,rgba(15,10,13,0) 76%)"></div>
    <div style="position:absolute;left:74px;top:70px;right:74px;font-family:'JetBrains Mono Variable',monospace;
      font-size:13px;letter-spacing:.24em;color:#f2a6bd;text-transform:uppercase;display:flex;justify-content:space-between">
      <span>портфолио · 2026</span><span>花 / ascii sakura</span>
    </div>
    <div style="position:absolute;left:70px;top:180px;font-family:'Playfair Display',serif;font-weight:700;
      font-size:132px;line-height:.9;letter-spacing:-0.035em;color:#f4e9ec">
      Скарлет<span style="color:#f2a6bd">.</span>
    </div>
    <div style="position:absolute;left:74px;top:330px;font-family:'Inter Tight Variable',sans-serif;
      font-size:27px;line-height:1.35;color:#c5aeb6;max-width:520px">
      Рашид Хаметшин — разработчик полного цикла: интерфейсы, боты, инфраструктура.
    </div>
    <div style="position:absolute;left:74px;bottom:64px;font-family:'JetBrains Mono Variable',monospace;
      font-size:15px;letter-spacing:.2em;color:#927985;text-transform:uppercase">
      цветёт то, что работает
    </div>
    <div style="position:absolute;right:74px;bottom:64px;font-family:'JetBrains Mono Variable',monospace;
      font-size:15px;letter-spacing:.14em;color:#c4708b">github.com/BruceWayneBats</div>
  `
  document.body.appendChild(wrap)
}, sakura)
await page.waitForTimeout(400)
const card = page.locator('div > div').first()
await card.screenshot({ path: 'public/og.png' })
console.log('og.png written')

// ── Touch icon from the favicon ──
const svg = await readFile('public/favicon.svg', 'utf8')
const iconPage = await browser.newPage({ viewport: { width: 180, height: 180 }, deviceScaleFactor: 1 })
await iconPage.setContent(
  `<html><body style="margin:0;background:#0f0a0d;width:180px;height:180px;display:grid;place-items:center">
     <div style="width:180px;height:180px">${svg.replace('<svg ', '<svg style="width:180px;height:180px" ')}</div>
   </body></html>`,
)
await iconPage.waitForTimeout(200)
await iconPage.screenshot({ path: 'public/apple-touch-icon.png' })
console.log('apple-touch-icon.png written')

await writeFile('/tmp/og-ok', 'ok')
await browser.close()
