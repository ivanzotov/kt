// Takes the pictures of the README from a finished document: node readme.mjs <result.html>
// Needs Chrome and the packages playwright-core and sharp, looked for in the folder in NODE_PATH.
import {createRequire} from 'node:module'
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath, pathToFileURL} from 'node:url'
const need = createRequire(path.join(process.env.NODE_PATH ?? process.cwd(), 'x.js')), {chromium} = need('playwright-core'), sharp = need('sharp')
const file = pathToFileURL(path.resolve(process.argv[2])).href, to = path.join(path.dirname(fileURLToPath(import.meta.url)), '../assets')

const browser = await chromium.launch({channel: 'chrome'})
/** Rounded corners, so that the picture stands well on a light and on a dark page. */
const round = async (png, width) => {
  const {height} = await sharp(png).resize(width).toBuffer({resolveWithObject: true}).then((x) => x.info)
  const shape = (more) => Buffer.from(`<svg width="${width}" height="${height}"><rect x=".75" y=".75" width="${width - 1.5}" height="${height - 1.5}" rx="14" ${more}/></svg>`)
  const cut = await sharp(png).resize(width).composite([{input: shape('fill="#fff"'), blend: 'dest-in'}]).png().toBuffer()
  return sharp(cut).composite([{input: shape('fill="none" stroke="#b9b4c2" stroke-width="1.5"')}])
}

// One picture for every question a reader has.
const pages = await browser.newPage({viewport: {width: 1536, height: 1008}, deviceScaleFactor: 1.5})
for (const id of ['change', 'map', 'code', 'look', 'screen', 'failure']) {
  await pages.goto(`${file}#s-${id}`)
  await pages.waitForTimeout(300)
  const box = await pages.locator(`#s-${id} section`).boundingBox()
  const picture = await round(await pages.screenshot({clip: box}), 1200)
  await picture.webp({quality: 86}).toFile(path.join(to, `page-${id}.webp`))
}

// All pages of both versions, so that one look tells how they differ.
const small = await browser.newPage({viewport: {width: 1536, height: 1008}, deviceScaleFactor: .5})
for (const [name, columns, rows] of [['short', 4, 6], ['full', 8, 9]]) {
  await small.goto(file)
  const ids = await small.evaluate((v) => [...document.querySelectorAll(`[data-version="${v}"] .page`)].map((x) => x.id), name)
  const gap = name === 'short' ? 16 : 10, width = Math.floor((1200 - gap * (columns - 1)) / columns), height = Math.round(width * 9 / 16), tiles = []
  if (ids.length > columns * rows) throw new Error(`${name}: ${ids.length} pages do not fit into ${columns} by ${rows}`)
  for (const [i, id] of ids.entries()) {
    await small.goto(`${file}#${id}`)
    await small.waitForTimeout(60)
    const shape = (more) => Buffer.from(`<svg width="${width}" height="${height}"><rect x=".5" y=".5" width="${width - 1}" height="${height - 1}" rx="5" ${more}/></svg>`)
    const page = await sharp(await small.screenshot({clip: await small.locator(`#${id} section`).boundingBox()})).resize(width, height, {fit: 'fill', kernel: 'lanczos3'}).composite([{input: shape('fill="#fff"'), blend: 'dest-in'}]).png().toBuffer()
    tiles.push({input: await sharp(page).composite([{input: shape('fill="none" stroke="#b9b4c2"')}]).png().toBuffer(), left: i % columns * (width + gap), top: Math.floor(i / columns) * (height + gap)})
  }
  const lines = Math.ceil(ids.length / columns)
  await sharp({create: {width: 1200, height: lines * (height + gap) - gap, channels: 4, background: {r: 0, g: 0, b: 0, alpha: 0}}}).composite(tiles).webp({quality: 88}).toFile(path.join(to, `${name}.webp`))
  console.log(`${name}: ${ids.length} pages`)
}

// The tour: a reader goes through the document. The pointer is drawn, a headless browser has none.
const tour = await browser.newPage({viewport: {width: 1440, height: 810}})
const frames = [], delay = []
const point = `<svg id="pointer" style="position:fixed;z-index:99;pointer-events:none;width:26px;height:26px;filter:drop-shadow(0 1px 2px rgb(0 0 0/.35))" viewBox="0 0 24 24"><path d="M5 2.5v17l4.6-4.3 2.9 6.6 3-1.3-2.9-6.5h6.4z" fill="#1d1b22" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/></svg>`
let at = [980, 520]
const shoot = async (ms) => { frames.push(await (await round(await tour.screenshot(), 1200)).png().toBuffer()); delay.push(ms) }
const move = async (target) => {
  const b = await target.boundingBox(), end = [b.x + Math.min(b.width / 2, 260), b.y + b.height / 2], start = at
  for (const part of [.35, .75, 1]) {
    at = start.map((v, i) => v + (end[i] - v) * part)
    await tour.mouse.move(...at)
    await tour.evaluate(([x, y]) => { const p = document.querySelector('#pointer'); p.style.left = x - 5 + 'px'; p.style.top = y - 2 + 'px' }, at)
    if (part === 1) await tour.waitForTimeout(250)
    await shoot(part === 1 ? 1300 : 70)
  }
}
await tour.goto(file)
await tour.evaluate((svg) => document.body.insertAdjacentHTML('beforeend', svg), point)
await tour.evaluate(([x, y]) => { const p = document.querySelector('#pointer'); p.style.left = x + 'px'; p.style.top = y + 'px' }, at)
await tour.waitForTimeout(400)
await shoot(2000)
const visit = async (id, ms) => {
  const link = tour.locator(`.side a[href="#${id}"]`).first()
  await link.scrollIntoViewIfNeeded()
  await move(link)
  delay[delay.length - 1] = 250
  await link.click()
  await tour.waitForTimeout(250)
  await shoot(ms)
}
await visit('s-change', 2600)
await visit('s-map', 2200)
await visit('s-code', 1200)
for (const n of [1, 2, 3]) await move(tour.locator(`#s-code [data-note="${n}"]`).first())
await visit('s-look', 2600)
await visit('s-screen', 1800)
for (const n of [1, 3, 4]) await move(tour.locator(`#s-screen [data-mark="${n}"]`).first())
await visit('s-failure', 2600)
// From the short version to the full one.
const full = tour.locator('[data-version="short"] .which a:not(.now)')
await move(full)
delay[delay.length - 1] = 500
await full.click()
await tour.waitForTimeout(250)
await shoot(2600)
await visit('classes', 2200)
await visit('lost', 2400)
await browser.close()
await sharp(frames, {join: {animated: true}}).webp({quality: 90, delay, loop: 0, effort: 5}).toFile(path.join(to, 'tour.webp'))
for (const f of fs.readdirSync(to)) console.log(f, Math.round(fs.statSync(path.join(to, f)).size / 1000) + ' KB')
