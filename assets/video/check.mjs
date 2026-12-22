// node check.mjs [3 7]   one still per scene when everything is on screen, layout and code checks, contact sheets
import {bundle} from '@remotion/bundler'
import {openBrowser, renderStill, selectComposition} from '@remotion/renderer'
import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import {scenesInTime} from './times.mjs'

const project = JSON.parse(fs.readFileSync('project.json', 'utf8'))
const only = process.argv.slice(2).map(Number)
const list = scenesInTime().filter((s) => !only.length || only.includes(s.n))
const dir = 'out/stills'
fs.mkdirSync(dir, {recursive: true})
const inputProps = {audit: true}
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts')})
const composition = await selectComposition({serveUrl, id: 'Video', inputProps})
const browser = await openBrowser('chrome')
const files = new Map()
let bad = 0

const codeProblems = ({file, code}) => {
  if (!project.repo) return ['project.json has no "repo": code on screen is not compared with the source']
  const full = path.join(project.repo.replace(/^~/, process.env.HOME), file)
  if (!fs.existsSync(full)) return [`no file ${file}`]
  const clean = (text) => text.split('\n').map((l) => l.trim()).filter(Boolean)
  if (!files.has(file)) files.set(file, clean(fs.readFileSync(full, 'utf8')))
  const source = files.get(file)
  // Lines must follow one another as in the file. A line with only a comment sign and "…" marks a cut.
  const blocks = [[]]
  for (const l of clean(code)) /^\W*(…|\.\.\.)\W*$/.test(l) ? blocks.push([]) : blocks.at(-1).push(l)
  let at = 0
  return blocks.filter((x) => x.length).flatMap((block) => {
    let best = 0
    for (let i = at; i < source.length; i++) {
      let k = 0
      while (k < block.length && source[i + k] === block[k]) k++
      if (k === block.length) {
        at = i + k
        return []
      }
      best = Math.max(best, k)
    }
    return [`differs from ${file} at "${block[best]}" (mark a cut with a "…" comment line)`]
  })
}

const one = async (s) => {
  let report
  await renderStill({
    serveUrl, composition, inputProps, puppeteerInstance: browser, imageFormat: 'jpeg', jpegQuality: 90,
    output: `${dir}/${String(s.n).padStart(3, '0')}.jpg`,
    frame: Math.floor((s.end - 0.45) * composition.fps),
    onBrowserLog: ({text}) => { if (text.startsWith('KT-AUDIT ')) report = JSON.parse(text.slice(9)) },
  })
  const found = report ? [...report.found, ...(report.code ? codeProblems(report.code) : [])] : ['the layout check did not run']
  bad += found.length
  found.forEach((f) => console.log(`scene ${s.n}: ${f}`))
}
const queue = [...list]
await Promise.all(Array.from({length: 4}, async () => { while (queue.length) await one(queue.shift()) }))
await browser.close({silent: true})

const shots = list.map((s) => `${dir}/${String(s.n).padStart(3, '0')}.jpg`)
for (let i = 0; i < shots.length; i += 6) {
  const part = shots.slice(i, i + 6)
  const cells = part.map((_, k) => `[${k}]scale=960:-1[v${k}]`).join(';')
  const place = part.map((_, k) => `${(k % 2) * 960}_${Math.floor(k / 2) * 540}`).join('|')
  const filter = part.length > 1 ? `${cells};${part.map((_, k) => `[v${k}]`).join('')}xstack=inputs=${part.length}:layout=${place}:fill=black` : '[0]scale=960:-1'
  execFileSync('ffmpeg', ['-v', 'error', '-y', ...part.flatMap((f) => ['-i', f]), '-filter_complex', filter, '-frames:v', '1', `out/sheet-${i / 6 + 1}.jpg`])
}
console.log(`${list.length} stills in ${dir}, contact sheets in out/. Problems: ${bad}`)
process.exit(bad ? 1 : 0)
