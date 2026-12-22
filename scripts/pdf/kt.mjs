// The only command of the PDF. It lives in the skill and works on a folder that holds nothing but the content.
//
//   node kt.mjs new <folder> --repo <project>   a folder with a sample of every block
//   node kt.mjs check [folder]                  every check except "is anything missing"; use it after each chapter
//   node kt.mjs look [folder] [pages]           pictures of the pages in out/look, for example: look . 12-20
//   node kt.mjs prove <name> [--in <folder>] -- <command>   runs a command and records the result as a proof
//   node kt.mjs sample [folder]                 out/sample.pdf, stamped on every page, before the whole PDF is ready
//   node kt.mjs build [folder]                  out/result.pdf, only when there is not a single problem
//   node kt.mjs compare <old.pdf> [folder]     after a change in the skill: which pages look different, side by side in out/compare
//   node kt.mjs grid [folder]                   out/grid.pdf with the grid drawn over every page
import {execFileSync, spawnSync} from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {fileURLToPath, pathToFileURL} from 'node:url'
import {repoFolder, prove, readSource} from './facts.mjs'
import {checkLinks, checkStack} from './claims.mjs'
import {esc, makeKit} from './kit.mjs'
import {checkComplete, checkSettings, checkTerms, checkTexts, checkTheme} from './rules.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
export const TEMPLATE = path.join(HERE, '../../assets/pdf')

// ---- the contents and the index

const plain = (text) => text.replace(/[\u0001\u0002`*]/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
const chunk = (list, n) => Array.from({length: Math.ceil(list.length / n)}, (_, i) => list.slice(i * n, i * n + n))
const pack = (items, height, limit = 552) => {
  const columns = [[]]
  let used = 0
  items.forEach((item, i) => {
    const h = height(item, used === 0), next = items[i + 1]
    if (used + (item.head && next ? h + height(next, false) : h) > limit) { columns.push([]); used = 0 }
    columns.at(-1).push(item)
    used += height(item, used === 0)
  })
  return columns
}
const threeColumns = (columns, name, draw) => Array.from({length: 3}, (_, i) =>
  `<div class="block" data-size="4x6" style="grid-area:span 6/span 4"><div class="${name}">${(columns[i] ?? []).map(draw).join('')}</div></div>`).join('')

function compose({project, kit, stamp, grid, work}) {
  const {pages, icon, origin, withLogos, arrowHeads} = kit, {words} = project, problems = []
  const entries = pages.slice(1).map((p) => ({page: p, head: p.kind === 'opener', title: plain(p.title)}))
  const last = {page: {id: 'index', title: words.index}, title: words.index}
  const tocColumns = pack([...entries, last], (e, first) => e.head ? (first ? 40 : 64) : e.title.length > 42 ? 56 : 32)
  // A short document gets a column per chapter.
  const heads = entries.filter((e) => e.head).length
  if (tocColumns.length < 3 && heads < 4) {
    tocColumns.length = 0
    for (const e of [...entries, last]) (e.head || !tocColumns.length || (e.page.chapter === 0 && tocColumns.length === heads && heads < 3)) ? tocColumns.push([e]) : tocColumns.at(-1).push(e)
  }
  const tocPages = chunk(tocColumns, 3).map((columns, i) => ({kind: 'contents', id: i ? `contents${i + 1}` : 'contents', title: words.contents + (i ? `, ${i + 1}` : ''), chapter: 0, columns, texts: [], problems: []}))
  pages.splice(1, 0, ...tocPages)
  pages.forEach((p, i) => { p.number = i + 1; p.id ??= 'p' + (i + 1) })
  const link = (page, text) => `<a href="#${page.id}">${text}</a>`

  // Every name in code type, except whole sentences of code.
  const names = {}
  for (const p of pages.slice(1)) for (const [, name] of (p.html ?? '').replace(/<figure[\s\S]*?<\/figure>/g, '').matchAll(/<code>([^<\s]{3,40})<\/code>/g))
    if (!project.notInIndex?.includes(name)) (names[name] ??= new Map()).set(p.number, p)
  const sorted = Object.keys(names).sort((a, b) => a.replace(/^\W+/, '').localeCompare(b.replace(/^\W+/, ''), 'en', {sensitivity: 'base'}))
  // A long name next to many page numbers takes two lines.
  const indexHeight = (name) => name.length * 9.8 > 424 - Math.min(names[name].size, 6) * 26 ? 57 : 33
  const indexColumns = sorted.length < 51 ? chunk(sorted, Math.max(6, Math.ceil(sorted.length / 3))) : pack(sorted, indexHeight)
  const indexPages = chunk(sorted.length ? indexColumns : [], 3).map((columns, i) => ({kind: 'index', id: i ? `index${i + 1}` : 'index', title: words.index + (i ? `, ${i + 1}` : ''), chapter: 0, columns, texts: [], problems: []}))
  if (!indexPages.length) problems.push('there are no `names` in code type, so the index is empty')
  indexPages.forEach((p) => { pages.push(p); p.number = pages.length })
  if (indexPages.length) last.page = indexPages[0]

  for (const p of tocPages) p.html = `<h1>${esc(p.title)}</h1><div class="body">${threeColumns(p.columns, 'toc', ({page, head, title}) =>
    `<a href="#${page.id}" class="${head ? 'ch' : ''}">${head ? icon(page.icon, 28) : ''}<span>${head ? page.chapter + '. ' : ''}${esc(title)}</span><span>${page.number}</span></a>`)}</div>`
  for (const p of indexPages) p.html = `<h1>${esc(p.title)}</h1><div class="body">${threeColumns(p.columns, 'names', (name) =>
    `<p><span><code>${name}</code></span><span>${[...names[name].values()].slice(0, 6).map((x) => link(x, x.number)).join(', ')}</span></p>`)}</div>`

  const chapters = pages.filter((p) => p.kind === 'opener')
  const footer = (p) => {
    const now = chapters.find((c) => c.chapter === p.chapter)
    return `<footer>${now ? link(now, `${esc(words.chapter)} ${now.chapter}. ${esc(plain(now.title))}`) : `<span>${esc(project.footer)}</span>`}${(p.from ?? []).map(origin).join('')}<span class="way">${chapters.map((c) => `<i class="${c.chapter <= p.chapter ? 'past' : ''}"></i>`).join('')}</span>${link(tocPages[0], esc(words.contents))}<span class="num">${p.number} / ${pages.length}</span></footer>`
  }
  // A long name may go to the next line only between its words.
  const breakable = (html) => html.replace(/(?<!<pre>)<code>([^<]{12,})<\/code>/g, (all, name) => `<code>${name.replace(/(?<=[a-z0-9])(?=[A-Z])|(?<=[._/:-])(?=\w)/g, '<wbr>')}</code>`)
  const sections = pages.map((p) => `<section id="${p.id}" class="${['cover', 'opener', 'contents', 'index'].includes(p.kind) ? p.kind : ''}" data-kind="${p.kind ?? 'page'}">${(p.alias ?? []).map((id) => `<a id="${id}" class="alias">&nbsp;</a>`).join('')}${withLogos(breakable(p.html))}${p.kind === 'cover' ? '' : footer(p)}${stamp ? `<b class="stamp">${stamp}</b>` : ''}</section>`).join('\n')
  const ids = pages.flatMap((p) => [p.id, ...(p.alias ?? [])])
  for (const id of new Set(ids.filter((x, i) => ids.indexOf(x) !== i))) problems.push(`two pages have the id "${id}"`)
  for (const p of pages) for (const [, id] of p.html.matchAll(/href="#([^"]+)"/g)) if (!ids.includes(id)) problems.push(`page ${p.number} (${plain(p.title)}): a link leads to "#${id}", there is no such page. Ids: ${ids.filter((x) => !/^p\d+$/.test(x)).join(', ')}`)

  // Read aloud one after another, two links with the same words must lead to the same place.
  const goals = {}
  for (const p of pages) for (const [, goal, label] of p.html.matchAll(/<a href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)) {
    const words_ = label.replace(/<[^>]+>|[\u0001\u0002]/g, '').trim(), to = goal.replace(/(?<=^https.*)#.*/, '')
    if (!words_) problems.push(`page ${p.number} (${plain(p.title)}): a link has no words`)
    else if (/^(here|this|link|click here|read more|more|тут|здесь|ссылка|сюда|подробнее|дальше)$/i.test(words_)) problems.push(`page ${p.number} (${plain(p.title)}): the link "${words_}" does not say where it leads`)
    else if ((goals[words_] ??= to) !== to) problems.push(`page ${p.number} (${plain(p.title)}): the link "${words_}" leads to ${to}, but elsewhere the same words lead to ${goals[words_]}`)
  }

  const css = (file) => `<link rel="stylesheet" href="${pathToFileURL(file)}">`, js = (file) => `<script src="${pathToFileURL(path.join(HERE, file))}"></script>`
  const html = `<!doctype html><html lang="${esc(project.language)}"><meta charset="utf-8"><title>${esc(project.title)}</title>${css(path.join(work, 'theme.css'))}${css(path.join(HERE, 'layout.css'))}<body class="${grid ? 'show-grid' : ''}">${arrowHeads()}${sections}${js('rhythm.js')}${js('audit.js')}</body></html>`

  const outline = []
  for (const p of pages.slice(1)) {
    const entry = {title: (p.kind === 'opener' ? p.chapter + '. ' : '') + plain(p.title), page: p.number}
    if (p.kind === 'opener') outline.push({...entry, children: []})
    else if (p.chapter && outline.at(-1)?.children) outline.at(-1).children.push(entry)
    else if (p.kind !== 'contents' || p === tocPages[0]) outline.push(entry)
  }
  return {html, problems, info: {contents: tocPages.map((p) => p.number), continued: indexPages.slice(1).map((p) => p.number), outline}}
}

// ---- programs

function chromeRun(out, ...args) {
  const chrome = process.env.CHROME ?? ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find((f) => fs.existsSync(f))
  if (!chrome) throw new Error('Chrome is not found. Set CHROME to its path')
  return execFileSync(chrome, ['--headless=new', '--disable-gpu', '--allow-file-access-from-files', `--user-data-dir=${path.join(out, 'profile')}`, '--virtual-time-budget=5000', ...args, String(pathToFileURL(path.join(out, 'pages.html')))], {encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'], timeout: 180000})
}
function python(script, ...args) {
  const versions = path.join(os.homedir(), 'Library/Python')
  const uv = ['uv', path.join(os.homedir(), '.local/bin/uv'), ...(fs.existsSync(versions) ? fs.readdirSync(versions).map((v) => path.join(versions, v, 'bin/uv')) : [])]
    .find((f) => spawnSync(f, ['--version'], {stdio: 'ignore'}).status === 0)
  if (!uv) throw new Error('uv is not found. Install it: https://docs.astral.sh/uv/')
  const run = spawnSync(uv, ['run', '-q', path.join(HERE, script), ...args], {encoding: 'utf8'})
  if (run.error) throw run.error
  return {ok: run.status === 0, text: (run.stdout + run.stderr).trim()}
}

// ---- one pass over the content

/** mode: check, look, grid, sample or build. Returns every problem found; prints nothing. */
export async function inspect(folder, mode = 'check', {browser = true} = {}) {
  const work = path.resolve(folder), out = path.join(work, 'out')
  const problems = [], say = (id, text) => problems.push({id, text})
  fs.mkdirSync(out, {recursive: true})
  // An old result must never be taken for a new one.
  for (const f of ['result.pdf', 'sample.pdf', 'grid.pdf', 'printed.pdf', 'info.json', 'pages.html']) fs.rmSync(path.join(out, f), {force: true})
  for (const f of ['project.json', 'pages.mjs', 'theme.css', 'package.json']) if (!fs.existsSync(path.join(work, f))) { say('folder', `${work} has no ${f}. Make the folder with: kt.mjs new <folder> --repo <project>`); return {problems} }
  if (!fs.existsSync(path.join(work, 'node_modules/@phosphor-icons/core'))) { say('folder', `run npm install in ${work}`); return {problems} }

  let project
  try { project = JSON.parse(fs.readFileSync(path.join(work, 'project.json'), 'utf8')) } catch (e) { say('settings', `project.json is broken: ${e.message}`); return {problems} }
  checkSettings({project, work, say, template: TEMPLATE})
  if (problems.length) return {problems}
  const fonts = checkTheme({work, project, say, template: TEMPLATE, mode, untouched: untouched(work)})
  const source = readSource({work, project, problem: say})
  if (!source.commit) return {problems}

  const kit = makeKit({work, project, source})
  for (const f of fs.readdirSync(work, {recursive: true}).filter((x) => /\.m?js$/.test(x) && !/^(node_modules|out)[\\/]/.test(x)))
    for (const [, goal] of fs.readFileSync(path.join(work, f), 'utf8').matchAll(/(?:\bfrom|\bimport)\s*\(?\s*['"]([^'"]+)['"]/g)) if (!/^\.\.?\//.test(goal)) say('import', `${f} imports "${goal}". Pages use only the blocks they are given and files of this folder`)
  if (problems.some((p) => p.id === 'import')) return {problems}
  try {
    const content = (await import(`${pathToFileURL(path.join(work, 'pages.mjs'))}?${Date.now()}${Math.random()}`)).default
    if (typeof content !== 'function') throw new Error('pages.mjs must have: export default ({cover, chapter, page, ...}) => { ... }')
    await content(kit.blocks)
  } catch (e) {
    const at = String(e.stack).split('\n').find((l) => l.includes(String(pathToFileURL(work))))?.match(/([\w-]+\.m?js)[^:]*:(\d+)/)
    say('content', `${at ? `${at[1]} line ${at[2]}: ` : ''}${e.message}. Blocks: ${Object.keys(kit.blocks).join(', ')}`)
    return {problems}
  }
  if (kit.pages[0]?.kind !== 'cover') { say('order', 'the first page must be the cover'); return {problems} }
  if (kit.left().length) kit.pages.at(-1).problems.push(...kit.left())
  if (mode === 'build') checkComplete({kit, project, work, source, say, template: TEMPLATE})
  kit.answerPages()

  const done = compose({project, kit, work, grid: mode === 'grid', stamp: {look: 'DRAFT', grid: 'GRID', sample: 'SAMPLE'}[mode]})
  for (const p of kit.pages) {
    const where = `page ${p.number} (${plain(p.title).slice(0, 40)})`
    for (const x of p.problems) say(x.id, `${where}: ${x.text}`)
    checkTexts({page: p, project, source, lines: kit.used.lines, say: (id, text) => say(id, `${where}: ${text}`)})
  }
  done.problems.forEach((text) => say('link', text))
  checkTerms({pages: kit.pages, project, say, plain})
  checkStack({source, project, used: kit.used, say})
  const remarks = ['sample', 'build'].includes(mode) ? await checkLinks(kit.used.web, say) : []
  for (const k of kit.claims.unused()) say('settings', `project.json: indirect["${k}"] is not needed, the code shows it or no arrow says it`)
  for (const name of Object.keys(project.icons ?? {})) if (!kit.used.icons.has(name)) say('settings', `project.json: the icon "${name}" is not used on any page`)
  for (const name of Object.keys(project.facts ?? {})) if (!kit.used.facts.has(name)) say('settings', `project.json: the fact "${name}" is not used on any page`)

  let summary = ''
  if (browser) {
    fs.writeFileSync(path.join(out, 'pages.html'), done.html)
    const report = chromeRun(out, '--window-size=1536,864', '--dump-dom').match(/<pre id="audit"[^>]*>([\s\S]*?)<\/pre>/)
    if (!report) say('layout', 'the layout check did not run')
    else {
      const read = JSON.parse(report[1].replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&'))
      summary = read.summary
      read.found.forEach((text) => say('layout', text))
    }
  }
  const info = {title: project.title, author: project.author, subject: `${project.footer}. ${source.asOf}`, language: project.language, keywords: project.keywords ?? [], fonts, pictures: done.html.match(/role="img"|<img (?![^>]*alt="")/g)?.length ?? 0, ...done.info}
  fs.writeFileSync(path.join(out, 'info.json'), JSON.stringify(info, null, 1))
  const unique = problems.filter((p, i) => problems.findIndex((q) => q.text === p.text) === i)
  return {problems: unique, pages: kit.pages, summary, out, source, project, remarks}
}
const untouched = (work) => ['pages.mjs', 'theme.css'].every((f) => fs.readFileSync(path.join(work, f), 'utf8') === fs.readFileSync(path.join(TEMPLATE, f), 'utf8'))

// ---- the command line

async function main([mode, ...rest]) {
  const option = (name) => { const i = rest.indexOf(name); return i < 0 ? undefined : rest.splice(i, 2)[1] }
  if (mode === 'new') {
    const repo = option('--repo'), folder = rest[0]
    if (!folder || !repo) throw new Error('kt.mjs new <folder> --repo <project>')
    if (fs.existsSync(folder) && fs.readdirSync(folder).length) throw new Error(`${folder} is not empty`)
    if (path.resolve(folder).startsWith(path.resolve(HERE, '../..') + path.sep)) throw new Error('Never build inside the skill. Take another folder')
    fs.cpSync(TEMPLATE, folder, {recursive: true, filter: (f) => !/[\\/](node_modules|out)$/.test(f)})
    const file = path.join(folder, 'project.json')
    fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace(/"repo": "[^"]*"/, `"repo": ${JSON.stringify(path.resolve(repo))}`))
    execFileSync('npm', ['install', '--no-audit', '--no-fund', '--loglevel=error'], {cwd: folder, stdio: 'inherit'})
    console.log(`${path.resolve(folder)} is ready. Fill in project.json and theme.css, then replace the sample in pages.mjs and art/`)
    return 0
  }
  if (mode === 'prove') {
    const cut = rest.indexOf('--')
    const command = cut < 0 ? '' : rest.splice(cut).slice(1).join(' '), folder = option('--in'), work = option('--work') ?? '.'
    const run = prove({work, project: JSON.parse(fs.readFileSync(path.join(work, 'project.json'), 'utf8')), name: rest[0], folder, command})
    console.log(run.output.split('\n').slice(-15).join('\n'))
    console.log(`proofs/${rest[0]}.json: ${run.exit === 0 ? 'passed' : `FAILED with code ${run.exit}, cannot be used as a proof`}, ${run.seconds} s`)
    return run.exit === 0 ? 0 : 1
  }
  const old = mode === 'compare' ? path.resolve(rest.shift() ?? '') : ''
  if (old && !/\.pdf$/.test(old)) throw new Error('kt.mjs compare <old.pdf> [folder]')
  // The old PDF may be the result in this folder, which the next lines replace.
  const kept = old && path.join(os.tmpdir(), `kt-${process.pid}.pdf`)
  if (kept) fs.copyFileSync(old, kept)
  if (!['check', 'look', 'compare', 'grid', 'sample', 'build'].includes(mode)) { console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(0, 10).map((l) => l.slice(3)).join('\n')); return 2 }

  const {problems, pages, summary, out, project, remarks} = await inspect(rest[0] ?? '.', mode)
  problems.forEach((p) => console.log(`[${p.id}] ${p.text}`))
  if (pages) console.log(`${pages.length} pages. ${summary}. Problems: ${problems.length}`)
  if (!pages) return 1
  for (const r of remarks) console.log(`Link: ${r}`)
  if (mode === 'check' || (problems.length && (mode === 'sample' || mode === 'build'))) {
    if (mode !== 'check') console.log('No PDF was made. Fix every problem above, in the content and not in the skill')
    return problems.length ? 1 : 0
  }
  chromeRun(out, '--no-pdf-header-footer', `--print-to-pdf=${path.join(out, 'printed.pdf')}`)
  if (mode === 'grid') { fs.renameSync(path.join(out, 'printed.pdf'), path.join(out, 'grid.pdf')); console.log(path.join(out, 'grid.pdf')); return 0 }
  if (mode === 'compare') {
    const seen = python('compare.py', kept, path.join(out, 'printed.pdf'), path.join(out, 'info.json'), path.join(out, 'compare'))
    fs.rmSync(kept)
    console.log(seen.text)
    return seen.ok ? 0 : 1
  }
  if (mode === 'look') {
    const seen = python('look.py', path.join(out, 'printed.pdf'), path.join(out, 'look'), rest[1] ?? '')
    console.log(seen.text)
    return seen.ok ? 0 : 1
  }
  const result = path.join(out, mode === 'build' ? 'result.pdf' : 'sample.pdf')
  const end = python('finish_pdf.py', path.join(out, 'printed.pdf'), path.join(out, 'info.json'), result)
  console.log(end.text)
  fs.rmSync(path.join(out, 'printed.pdf'), {force: true})
  if (!end.ok) { fs.rmSync(result, {force: true}); console.log('No PDF was made') } else console.log(result)
  const own = Object.entries(project?.ownDesign ?? {})
  if (end.ok && own.length) console.log(`Pages of your own design instead of a ready one: ${own.map(([k, why]) => `${k} (${why})`).join('; ')}. If one came out better, tell the user: it can become the ready page`)
  return end.ok ? 0 : 1
}
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) main(process.argv.slice(2)).then((code) => process.exit(code), (e) => { console.error(e.message); process.exit(1) })
