// node build.mjs            out/result.pdf with contents, bookmarks and an index
// node build.mjs --check    only the layout check
// node build.mjs --grid     out/grid.pdf with the columns, the 24 px beat and the 4 px lines drawn over every page
import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import * as kit from './kit.mjs'

const {project, pages, icon, esc, withLogos, arrowHeads, codes} = kit
const {words} = project
await import('./pages.mjs')

const plain = (html) => html.replace(/[\u0001\u0002`*]/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
const pack = (items, height, limit = 552) => {
  const columns = [[]]
  let used = 0
  items.forEach((item, i) => {
    const h = height(item, used === 0), next = items[i + 1]
    const need = item.head && next ? h + height(next, false) : h
    if (used + need > limit) { columns.push([]); used = 0 }
    columns.at(-1).push(item)
    used += height(item, used === 0)
  })
  return columns
}
const chunk = (list, n) => Array.from({length: Math.ceil(list.length / n)}, (_, i) => list.slice(i * n, i * n + n))
const threeColumns = (columns, name, draw) => Array.from({length: 3}, (_, i) =>
  `<div class="block" data-size="4x6" style="grid-area:span 6/span 4"><div class="${name}">${(columns[i] ?? []).map(draw).join('')}</div></div>`).slice(0, 3).join('')

// ---- contents: their length depends on the number of pages, not on the page numbers
const entries = pages.slice(1).map((p) => ({page: p, head: p.kind === 'opener', title: plain(p.title)}))
const last = {page: {id: 'index', title: words.index}, title: words.index}
const tocColumns = pack([...entries, last], (e, first) => e.head ? (first ? 40 : 64) : e.title.length > 42 ? 56 : 32)
// A short document gets a column per chapter.
const heads = entries.filter((e) => e.head).length
if (tocColumns.length < 3 && heads < 4) {
  tocColumns.length = 0
  for (const e of [...entries, last]) (e.head || !tocColumns.length || (e.page.chapter === 0 && tocColumns.length === heads && heads < 3)) ? tocColumns.push([e]) : tocColumns.at(-1).push(e)
}
const tocPages = chunk(tocColumns, 3).map((columns, i) => ({kind: 'contents', id: i ? `contents${i + 1}` : 'contents', title: words.contents + (i ? `, ${i + 1}` : ''), chapter: 0, columns}))
pages.splice(1, 0, ...tocPages)
pages.forEach((p, i) => { p.number = i + 1; p.id ??= 'p' + (i + 1) })
const link = (page, text) => `<a href="#${page.id}">${text}</a>`

// ---- index: every name in code type, except whole sentences of code
const names = {}
for (const p of pages.slice(1)) for (const [, name] of (p.html ?? '').replace(/<figure[\s\S]*?<\/figure>/g, '').matchAll(/<code>([^<\s]{3,40})<\/code>/g))
  if (!project.notInIndex.includes(name)) (names[name] ??= new Map()).set(p.number, p)
const sorted = Object.keys(names).sort((a, b) => a.replace(/^\W+/, '').localeCompare(b.replace(/^\W+/, ''), 'en', {sensitivity: 'base'}))
const indexPages = chunk(chunk(sorted, sorted.length < 51 ? Math.max(6, Math.ceil(sorted.length / 3)) : 17), 3).map((columns, i) => ({kind: 'index', id: i ? `index${i + 1}` : 'index', title: words.index + (i ? `, ${i + 1}` : ''), chapter: 0, columns}))
if (!indexPages.length) throw new Error('There are no `names` in code type, so the index would be empty')
indexPages.forEach((p) => { pages.push(p); p.number = pages.length })
last.page = indexPages[0]

for (const p of tocPages) p.html = `<h1>${esc(p.title)}</h1><div class="body">${threeColumns(p.columns, 'toc', ({page, head, title}) =>
  `<a href="#${page.id}" class="${head ? 'ch' : ''}">${head ? icon(page.icon, 28) : ''}<span>${head ? page.chapter + '. ' : ''}${esc(title)}</span><span>${page.number}</span></a>`)}</div>`
for (const p of indexPages) p.html = `<h1>${esc(p.title)}</h1><div class="body">${threeColumns(p.columns, 'names', (name) =>
  `<p><span><code>${name}</code></span><span>${[...names[name].values()].slice(0, 6).map((x) => link(x, x.number)).join(', ')}</span></p>`)}</div>`

const chapters = pages.filter((p) => p.kind === 'opener')
const footer = (p) => {
  const now = chapters.find((c) => c.chapter === p.chapter)
  return `<footer>${now ? link(now, `${words.chapter} ${now.chapter}. ${esc(plain(now.title))}`) : `<span>${esc(project.footer)}</span>`}${(p.from ?? []).map(kit.origin).join('')}<span class="way">${chapters.map((c) => `<i class="${c.chapter <= p.chapter ? 'past' : ''}"></i>`).join('')}</span>${link(tocPages[0], words.contents)}<span class="num">${p.number} / ${pages.length}</span></footer>`
}
const sections = pages.map((p) => `<section id="${p.id}" class="${['cover', 'opener', 'contents', 'index'].includes(p.kind) ? p.kind : ''}" data-kind="${p.kind ?? 'page'}">${withLogos(p.html)}${p.kind === 'cover' ? '' : footer(p)}</section>`).join('\n')
const problems = [...new Set([...sections.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]))].filter((id) => !pages.some((p) => p.id === id)).map((id) => `a link leads to "#${id}", there is no such page`)

// ---- code on the pages against the files of the project
if (project.repo) for (const {file, text} of codes) {
  const full = path.join(project.repo.replace(/^~/, process.env.HOME), file)
  if (!/\.\w+$/.test(file) || !fs.existsSync(full)) continue
  const source = new Set(fs.readFileSync(full, 'utf8').split('\n').map((l) => l.trim()))
  const wrong = text.split('\n').map((l) => l.trim()).find((l) => l && !/…/.test(l) && !source.has(l))
  if (wrong) problems.push(`${file} has no line "${wrong}"`)
}

fs.mkdirSync('out', {recursive: true})
const grid = process.argv.includes('--grid')
const html = `<!doctype html><html lang="${project.language}"><meta charset="utf-8"><title>${esc(project.title)}</title><link rel="stylesheet" href="../theme.css"><link rel="stylesheet" href="../layout.css"><body class="${grid ? 'show-grid' : ''}">${arrowHeads()}${sections}<script src="../rhythm.js"></script><script src="../audit.js"></script></body></html>`
fs.writeFileSync('out/pages.html', html)

const chrome = process.env.CHROME ?? ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find((f) => fs.existsSync(f))
if (!chrome) throw new Error('Chrome is not found. Set CHROME to its path')
const profile = path.resolve('out/profile')
const run = (...args) => execFileSync(chrome, ['--headless=new', '--disable-gpu', '--allow-file-access-from-files', `--user-data-dir=${profile}`, '--virtual-time-budget=5000', ...args, 'file://' + path.resolve('out/pages.html')], {encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'], timeout: 120000})
const report = run('--window-size=1536,864', '--dump-dom').match(/<pre id="audit"[^>]*>([\s\S]*?)<\/pre>/)
if (!report) throw new Error('The layout check did not run')
const {found, summary} = JSON.parse(report[1].replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&'))
problems.push(...found)
problems.forEach((x) => console.log(x))
console.log(`${pages.length} pages. ${summary}. Problems: ${problems.length}`)

if (!process.argv.includes('--check')) {
  const outline = []
  for (const p of pages.slice(1)) {
    const entry = {title: (p.kind === 'opener' ? p.chapter + '. ' : '') + plain(p.title), page: p.number}
    if (p.kind === 'opener') outline.push({...entry, children: []})
    else if (p.chapter) outline.at(-1).children.push(entry)
    else if (p.kind !== 'contents' || p === tocPages[0]) outline.push(entry)
  }
  const {title, author, subject, language, keywords = []} = project
  fs.writeFileSync('out/info.json', JSON.stringify({title, author, subject, language, keywords, contents: tocPages.map((p) => p.number), outline}, null, 1))
  run('--no-pdf-header-footer', `--print-to-pdf=${path.resolve(grid ? 'out/grid.pdf' : 'out/printed.pdf')}`)
  console.log(grid ? 'out/grid.pdf' : 'out/printed.pdf and out/info.json. Now run finish_pdf.py')
}
process.exit(problems.length ? 1 : 0)
