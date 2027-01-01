// The commands of the HTML document and the PDF, the same for every skill that uses this engine.
// What differs between the skills comes from their profile, see skill.mjs. The command file of a skill names it and calls main.
import {execFile, execFileSync, spawnSync} from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {fileURLToPath, pathToFileURL} from 'node:url'
import {promisify} from 'node:util'
import {failed, repoFolder, prove, readSource} from './facts.mjs'
import {nearestColor, palette, projectPalette} from './colors.mjs'
import {checkLinks, checkStack, libraries} from './claims.mjs'
import {checkScreens, recordScreen, chromeStopped, STOPPED} from './screen.mjs'
import {survey, surveyText} from './survey.mjs'
import {typograph} from './typography.mjs'
import {checkLogic} from './logic.mjs'
import {checkExample, takeAnswers, unread, withWords, writeList} from './voice.mjs'
import {LATER, askOf, blame, hasCards, layOut, turn} from './cards.mjs'
import {createHash} from 'node:crypto'
import {esc, makeKit} from './kit.mjs'
import {LARGEST, makeReader, PREVIEW, serve} from './reader.mjs'
import {checkSettings, checkTerms, checkTexts, checkTheme} from './rules.mjs'
import {skill} from './skill.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))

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

/** A page that only asks the reader. */
const asks = (page) => page.kinds?.length > 0 && page.kinds.every((k) => k === 'ask')
function compose({project, kit, stamp, grid, work, short, colors}) {
  const {pages, icon, origin, withLogos, arrowHeads} = kit, {words} = project, problems = []
  // A table that goes on over several pages has one line, without its number.
  const parted = (p) => plain(p?.title ?? '').match(/^(.+), (\d+)$/), entries = pages.slice(1).filter((p, i, all) => { const now = parted(p), was = parted(all[i - 1]); return !(now && was && now[1] === was[1] && Number(now[2]) === Number(was[2]) + 1) }).map((p) => ({page: p, head: p.kind === 'opener', title: typograph(parted(p)?.[2] === '1' ? parted(p)[1] : plain(p.title), project.language)}))
  const last = {page: {id: 'index', title: words.index}, title: words.index}
  let listed = short ? entries : [...entries, last]
  // A long name of a chapter takes two lines, as a long title of a page does.
  const columnsOf = () => pack(listed, (e, first) => e.head ? (first ? 40 : 64) + (e.title.length > 29 ? 28 : 0) : e.title.length > 42 ? 56 : 32)
  let tocColumns = columnsOf()
  // If that saves a second page of contents: one line for all pages with answers, then no lines for the questions that end every chapter.
  const all = listed, answers = all.filter((e) => e.page.kind === 'answers'), before = tocColumns
  const fewer = [(e) => !answers.includes(e) || e === answers[0], (e) => (!answers.includes(e) || e === answers[0]) && !asks(e.page)]
  for (const keep of tocColumns.length > 3 && answers.length > 1 ? fewer : []) {
    listed = all.filter(keep).map((e) => e === answers[0] ? {...e, title: words.answers} : e)
    tocColumns = columnsOf()
    if (Math.ceil(tocColumns.length / 3) < Math.ceil(before.length / 3)) break
    listed = all
    tocColumns = before
  }
  // A short document gets a column per chapter.
  const heads = entries.filter((e) => e.head).length
  // The short version has no chapters: one list over the whole width, or two.
  if (short) tocColumns.splice(0, Infinity, ...(entries.length > 11 ? chunk(entries, Math.ceil(entries.length / 2)) : [entries]))
  else if (tocColumns.length < 3 && heads < 4) {
    tocColumns.length = 0
    for (const e of listed) (e.head || !tocColumns.length || (e.page.chapter === 0 && tocColumns.length === heads && heads < 3)) ? tocColumns.push([e]) : tocColumns.at(-1).push(e)
  }
  const tocPages = chunk(tocColumns, 3).map((columns, i) => ({kind: 'contents', id: i ? `contents${i + 1}` : 'contents', title: words.contents + (i ? `, ${i + 1}` : ''), chapter: 0, columns, texts: [], problems: []}))
  pages.splice(1, 0, ...tocPages)
  pages.forEach((p, i) => { p.number = i + 1; p.id ??= 'p' + (i + 1) })
  const link = (page, text) => `<a href="#${page.id}">${text}</a>`

  // Every name in code type, except whole sentences of code.
  const names = {}
  for (const p of pages.slice(1)) for (const [, name] of (p.html ?? '').replace(/<figure[\s\S]*?<\/figure>/g, '').matchAll(/<code>([^<\s]{3,40})<\/code>/g))
    // A place in a file stands under the name of the file, and a number is not a name.
    if (!project.notInIndex?.includes(name) && /\p{L}/u.test(name)) (names[name.replace(/(\.\w+):\d+(-\d+)?$/, '$1')] ??= new Map()).set(p.number, p)
  const sorted = Object.keys(names).sort((a, b) => a.replace(/^\W+/, '').localeCompare(b.replace(/^\W+/, ''), 'en', {sensitivity: 'base'}))
  // A long name next to many page numbers takes two lines.
  const indexHeight = (name) => name.length * 9.8 > 424 - Math.min(names[name].size, 6) * 26 ? 57 : 33
  const indexColumns = sorted.length < 51 ? chunk(sorted, Math.max(6, Math.ceil(sorted.length / 3))) : pack(sorted, indexHeight)
  const indexPages = chunk(sorted.length && !short ? indexColumns : [], 3).map((columns, i) => ({kind: 'index', id: i ? `index${i + 1}` : 'index', title: words.index + (i ? `, ${i + 1}` : ''), chapter: 0, columns, texts: [], problems: []}))
  if (!indexPages.length && !short) problems.push('there are no `names` in code type, so the index is empty')
  indexPages.forEach((p) => { pages.push(p); p.number = pages.length })
  if (indexPages.length) last.page = indexPages[0]

  if (short) for (const p of tocPages) p.html = `<h1>${esc(p.title)}</h1><div class="body">${p.columns.map((list, i) =>
    `<div class="block" data-size="${12 / p.columns.length}x6" style="grid-area:1/${1 + i * 6}/span 6/span ${12 / p.columns.length}"><div class="toc plain${entries.length > 15 ? ' close' : ''}">${list.map(({page, title}) => `<a href="#${page.id}"><span>${esc(title)}</span><span>${page.number}</span></a>`).join('')}</div></div>`).join('')}</div>`
  else for (const p of tocPages) p.html = `<h1>${esc(p.title)}</h1><div class="body">${threeColumns(p.columns, 'toc', ({page, head, title}) =>
    `<a href="#${page.id}" class="${head ? 'ch' : ''}">${head ? icon(page.icon, 28) : ''}<span>${head ? page.chapter + '. ' : ''}${esc(title)}</span><span>${page.number}</span></a>`)}</div>`
  for (const p of indexPages) p.html = `<h1>${esc(p.title)}</h1><div class="body">${threeColumns(p.columns, 'names', (name) =>
    `<p><span><code>${name}</code></span><span>${[...names[name].values()].slice(0, 6).map((x) => link(x, x.number)).join(', ')}</span></p>`)}</div>`

  const chapters = pages.filter((p) => p.kind === 'opener')
  const footer = (p) => {
    const now = chapters.find((c) => c.chapter === p.chapter)
    return `<footer>${now ? link(now, `${esc(words.chapter)} ${now.chapter}. ${esc(typograph(plain(now.title), project.language))}`) : `<span>${esc(project.footer)}${short ? `. ${esc(words.short)}` : ''}</span>`}${(p.from ?? []).map(origin).join('')}${p.example ? `<span class="from">${icon('user', 20)}${esc(words.example ?? '')}</span>` : ''}${p.answers ? `<a class="from" href="#ch${p.answers}">${icon('lightning', 20)}${esc(words.guessed ?? '')}</a>` : ''}<span class="way">${chapters.map((c) => `<i class="${c.chapter <= p.chapter ? 'past' : ''}"></i>`).join('')}</span>${link(tocPages[0], esc(words.contents))}<span class="num">${p.number} / ${pages.length}</span></footer>`
  }
  // A long name may go to the next line only between its words.
  const breakable = (html) => html.replace(/(?<!<pre>)<code>([^<]{12,})<\/code>/g, (all, name) => `<code>${name.replace(/(?<=[a-z0-9])(?=[A-Z])|(?<=[._/:-])(?=\w)/g, '<wbr>')}</code>`)
  const ids = pages.flatMap((p) => [p.id, ...(p.alias ?? [])])
  // A page taken over from the full version may lead to a page that stayed there.
  for (const p of pages) if (p.reused) p.html = p.html.replace(/<a href="#([^"]+)"[^>]*>([\s\S]*?)<\/a>/g, (all, id, text) => ids.includes(id) ? all : `<span data-full="${id}">${text}<i> (${esc(words.inFull)})</i></span>`)
  const sections = pages.map((p) => `<section id="${p.id}" class="${['cover', 'opener', 'contents', 'index'].includes(p.kind) ? p.kind : ''}" data-kind="${p.kind ?? 'page'}"${skill.series?.(p) ? ` data-series="${esc(skill.series(p))}"` : ''}>${(p.alias ?? []).map((id) => `<a id="${id}" class="alias">&nbsp;</a>`).join('')}${withLogos(breakable(p.html))}${p.kind === 'cover' ? '' : footer(p)}${stamp ? `<b class="stamp">${stamp}</b>` : ''}</section>`).join('\n')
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
  const html = `<!doctype html><html lang="${esc(project.language)}"><meta charset="utf-8"><title>${esc(project.title)}</title>${css(path.join(work, 'theme.css'))}<style>:root{${Object.entries(colors).map(([k, v]) => `--${k}:${v}`).join(';')}}</style>${css(path.join(HERE, 'layout.css'))}<body class="${grid ? 'show-grid' : ''}">${arrowHeads()}${sections}${js('rhythm.js')}${js('audit.js')}</body></html>`

  const outline = []
  for (const p of pages.slice(1)) {
    const entry = {title: (p.kind === 'opener' ? p.chapter + '. ' : '') + typograph(plain(p.title), project.language), page: p.number}
    if (p.kind === 'opener') outline.push({...entry, children: []})
    else if (p.chapter && outline.at(-1)?.children) outline.at(-1).children.push(entry)
    else if (p.kind !== 'contents' || p === tocPages[0]) outline.push(entry)
  }
  // What the HTML document needs to know about the pages.
  const name = (p) => typograph(plain(p.title), project.language)
  const parts = {short, ids, pages: pages.map((p) => ({id: p.id, title: name(p)})), toc: listed.filter((e) => e.page.number).map((e) => ({id: e.page.id, head: !!e.head, number: e.page.number, title: (e.head ? e.page.chapter + '. ' : '') + e.title})), answers: Object.fromEntries(kit.questions.map((q) => [q.number, q.html]))}
  return {html, parts, problems, info: {contents: tocPages.map((p) => p.number), continued: indexPages.slice(1).map((p) => p.number), outline}}
}

// ---- programs

const CHROME = ['--headless=new', '--disable-gpu']
const chrome = () => {
  const found = process.env.CHROME ?? ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find((f) => fs.existsSync(f))
  if (!found) throw new Error('Chrome is not found. Set CHROME to its path')
  return found
}
function chromeRun(out, page, ...args) {
  try { return chromeStart(out, page, ...args) } catch (e) { throw chromeStopped(e) ? new Error(STOPPED) : e }
}
function chromeStart(out, page, ...args) {
  return execFileSync(chrome(), [...CHROME, '--allow-file-access-from-files', `--user-data-dir=${path.join(out, 'profile')}`, '--virtual-time-budget=5000', ...args, String(pathToFileURL(path.join(out, page)))], {encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'], timeout: 180000})
}
export function python(script, ...args) {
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
/** Runs the files with the pages, the short version last. */
async function write(kit, work, files) {
  for (const file of files) {
    const content = (await import(`${pathToFileURL(path.join(work, file))}?${Date.now()}${Math.random()}`)).default
    if (typeof content !== 'function') throw new Error(`${file} must have: export default ({cover, page, ...}) => { ... }`)
    if (file === 'short.mjs') kit.startShort()
    await content(kit.blocks)
  }
}

/** Has a file of the document changed since this moment? What the commands write into out does not count. */
const touched = (work, since) => fs.readdirSync(work, {recursive: true}).some((f) => !/^(node_modules|out)([\\/]|$)/.test(f) && fs.statSync(path.join(work, f), {throwIfNoEntry: false})?.mtimeMs > since)

export async function inspect(folder, mode = 'check', {browser = true, short = false, keep = false} = {}) {
  const work = path.resolve(folder), out = path.join(work, 'out'), tag = short ? '-short' : ''
  const problems = [], advice = [], say = (id, text) => problems.push({id, text})
  fs.mkdirSync(out, {recursive: true})
  // An old result must never be taken for a new one.
  // The guide only asks, so it leaves the finished document where it is.
  for (const f of ['sample.pdf', 'sample.html', 'grid.pdf', 'printed.pdf', 'info.json', 'pages.html']) fs.rmSync(path.join(out, f.replace('.', tag + '.')), {force: true})
  // A check of a finished document that nobody has touched since leaves it where it is.
  if (!keep) for (const f of [`result${tag}.pdf`, 'result.html'].map((x) => path.join(out, x))) if (fs.existsSync(f) && (mode === 'build' || touched(work, fs.statSync(f).mtimeMs))) {
    fs.rmSync(f)
    if (mode !== 'build') console.log(`${path.relative(work, f)} was made from older pages and is removed. Build it again when the pages are ready`)
  }
  for (const f of ['project.json', 'theme.css', 'package.json']) if (!fs.existsSync(path.join(work, f))) { say('folder', `${work} has no ${f}. Make the folder with: ${skill.name}.mjs new <folder> --repo <project>`); return {problems} }
  if (!fs.existsSync(path.join(work, 'node_modules/@phosphor-icons/core'))) { say('folder', `run npm install in ${work}`); return {problems} }

  let project
  try { project = withWords(JSON.parse(fs.readFileSync(path.join(work, 'project.json'), 'utf8'))) } catch (e) { say('settings', `project.json is broken: ${e.message}`); return {problems} }
  checkSettings({project, work, say, template: skill.template})
  const versions = project.versions ?? ['full', 'short'], both = versions.length > 1
  if (!problems.length && !versions.includes(short ? 'short' : 'full')) say('settings', `versions of project.json has no "${short ? 'short' : 'full'}"${short ? '' : ', so add --short'}`)
  if (versions.includes('short') && !fs.existsSync(path.join(work, 'short.mjs'))) say('folder', `${work} has no short.mjs. Write the short version, or take "short" out of versions in project.json`)
  if (problems.some((p) => p.id !== 'style')) return {problems}
  const colors = projectPalette(project.colors, (text) => say('colors', text))
  if (!colors) return {problems}
  const fonts = checkTheme({colors, work, project, say, template: skill.template, mode, untouched: untouched(work)})
  const source = readSource({work, project, problem: say})
  if (!source.commit) return {problems}
  skill.prepare?.({work, project, source, say})

  // What a script finds in the module, and the numbers it counts for free.
  const found = {...survey(source), own: {...source.facts}}, number = new Intl.NumberFormat(project.language)
  for (const [k, v] of Object.entries({files: found.files, lines: found.lines, endpoints: found.endpoints.length, tables: found.tables.length, testfiles: found.tests.length, parts: Object.keys(project.parts ?? {}).length})) source.facts[k] ??= number.format(v)
  const kit = makeKit({work, project, source, colors})
  // A project that lives in the work folder is code to describe, not a part of the pages.
  const inside = path.relative(work, repoFolder(work, project)), theirs = (f) => inside && !inside.startsWith('..') && f.startsWith(inside + path.sep)
  for (const f of fs.readdirSync(work, {recursive: true}).filter((x) => /\.m?js$/.test(x) && !/^(node_modules|out)[\\/]/.test(x) && !theirs(x)))
    for (const [, goal] of fs.readFileSync(path.join(work, f), 'utf8').matchAll(/(?:\bfrom|\bimport)\s*\(?\s*['"]([^'"]+)['"]/g)) if (!/^\.\.?\//.test(goal)) say('import', `${f} imports "${goal}". Pages use only the blocks they are given and files of this folder. A helper script or a copy of the code stands beside the work folder, not in it`)
  if (problems.some((p) => p.id === 'import')) return {problems}
  try {
    await write(kit, work, [...(versions.includes('full') ? ['pages.mjs'] : []), ...(short ? ['short.mjs'] : [])])
  } catch (e) {
    const at = String(e.stack).split('\n').find((l) => l.includes(String(pathToFileURL(work))))?.match(/([\w-]+\.m?js)[^:]*:(\d+)/)
    say('content', `${at ? `${at[1]} line ${at[2]}: ` : ''}${e.message}. Blocks: ${Object.keys(kit.blocks).join(', ')}`)
    return {problems}
  }
  if (kit.pages[0]?.kind !== 'cover') { say('order', 'the first page must be the cover'); return {problems} }
  if (kit.left().length) kit.pages.at(-1).problems.push(...kit.left())
  if (mode === 'build' && (typeof skill.screens === 'function' ? skill.screens(project) : skill.screens) !== false) checkScreens({pages: kit.pages, project, found, short, say})
  if (mode === 'build' && short) skill.checkShort({kit, project, source, say, template: skill.template})
  else if (mode === 'build') skill.checkComplete({kit, project, work, source, say, template: skill.template, found})
  kit.answerPages()
  skill.finishPages?.({pages: kit.pages, kit, project, work, short})
  kit.growTrees(found)
  // Code is read slowly and pictures take a moment: 130 words a minute, in steps of five minutes.
  const amount = kit.pages.reduce((n, p) => n + (p.html ?? '').replace(/<svg[\s\S]*?<\/svg>|<[^>]+>/g, ' ').split(/\s+/).filter((w) => /\p{L}{2}/u.test(w)).length, 0)
  kit.pages[0].html = kit.pages[0].html.replace('{minutes}', String(Math.max(5, Math.ceil(amount / 130 / 5) * 5)))

  const done = compose({project, kit, work, short, colors, grid: mode === 'grid', stamp: {look: 'DRAFT', grid: 'GRID', sample: 'SAMPLE'}[mode]})
  for (const p of kit.pages) {
    const where = `page ${p.number} (${plain(p.title).slice(0, 40)})`
    for (const x of p.problems) say(x.id, `${where}: ${x.text}`)
    checkTexts({page: p, project, source, lines: kit.used.lines, say: (id, text) => say(id, `${where}: ${text}`)})
  }
  done.problems.forEach((text) => say('link', text))
  checkTerms({pages: kit.pages, project, say, advise: (text) => advice.push(text), plain, short})
  checkExample({pages: kit.pages, project, say, plain})
  skill.checkPages?.({pages: kit.pages, project, source, work, say, advise: (text) => advice.push(text), plain, mode, short})
  const proofs = checkLogic({pages: kit.pages, project, found, say, advise: (text) => advice.push(text), plain, strict: mode === 'build'})
  if (mode === 'build') { const left = unread(work, kit.pages).length; if (left) say('read', `${left} texts were not read by a second pair of eyes. Run: ${skill.name}.mjs read`) }
  // The short version may show a part of the stack, and leftovers are looked for in the full one.
  if (!short) checkStack({source, project, used: kit.used, say})
  const remarks = ['sample', 'build'].includes(mode) ? await checkLinks(kit.used.web, say) : []
  // What neither version uses is a leftover. A mistake in short.mjs is reported by its own check.
  let all = kit
  if (both && !short) {
    all = makeKit({work, project, source, colors})
    try { await write(all, work, ['pages.mjs', 'short.mjs']) } catch { all = null }
  }
  if (all && !(both && short)) {
    for (const k of all.claims.unused()) say('settings', `project.json: indirect["${k}"] is not needed, the code shows it or no arrow says it`)
    for (const name of Object.keys(project.icons ?? {})) if (!all.used.icons.has(name)) say('settings', `project.json: the icon "${name}" is not used on any page`)
    const written = new Set([...kit.pages, ...all.pages].flatMap((p) => (p.texts ?? []).map((t) => t.raw)))
    for (const k of Object.keys(project.style ?? {})) if (!written.has(k)) say('settings', `project.json: style["${k.slice(0, 40)}"] is not needed, no page has this text`)
    for (const name of Object.keys(project.facts ?? {})) if (!all.used.facts.has(name)) say('settings', `project.json: the fact "${name}" is not used on any page`)
  }

  let summary = '', dom = ''
  if (browser) {
    fs.writeFileSync(path.join(out, `pages${tag}.html`), done.html)
    dom = chromeRun(out, `pages${tag}.html`, '--window-size=1536,960', '--dump-dom')
    const report = dom.match(/<pre id="audit"[^>]*>([\s\S]*?)<\/pre>/)
    if (!report) say('layout', 'the layout check did not run')
    else {
      const read = JSON.parse(report[1].replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&'))
      summary = read.summary
      read.found.forEach((text) => say('layout', text))
    }
  }
  const info = {title: project.title + (short ? `. ${project.words.short}` : ''), author: project.author, subject: `${project.footer}. ${source.asOf}`, language: project.language, keywords: project.keywords ?? [], fonts, pictures: done.html.match(/role="img"|<img (?![^>]*alt="")/g)?.length ?? 0, ...done.info}
  fs.writeFileSync(path.join(out, `info${tag}.json`), JSON.stringify(info, null, 1))
  const unique = problems.filter((p, i) => problems.findIndex((q) => q.text === p.text) === i)
  // A page looks the same as long as its content, the colours and the fonts are the same.
  const look = JSON.stringify(colors) + fs.readFileSync(path.join(work, 'theme.css'), 'utf8')
  const marks = kit.pages.map((p) => createHash('sha1').update(look + p.html).digest('hex').slice(0, 12))
  return {problems: unique, advice: [...new Set(advice)], proofs, pages: kit.pages, summary, out, source, project, remarks, marks, colors, view: {...done.parts, dom}}
}
const untouched = (work) => ['pages.mjs', 'theme.css'].every((f) => fs.existsSync(path.join(work, f)) && fs.readFileSync(path.join(work, f), 'utf8') === fs.readFileSync(path.join(skill.template, f), 'utf8'))

/** Colours typed in an SVG. */
const TYPED = /#[\da-f]{6}\b|(?<=["':\s])#[\da-f]{3}(?=["';\s])/gi

// ---- the command line

export async function main([mode, ...rest]) {
  const option = (name) => { const i = rest.indexOf(name); return i < 0 ? undefined : rest.splice(i, 2)[1] }
  if (skill.commands?.[mode]) return skill.commands[mode](rest, {option})
  if (mode === 'new') {
    const repo = option('--repo'), own = skill.newFolder?.({repo, option}), folder = rest[0]
    if (!folder || !(repo || own)) throw new Error(`${skill.name}.mjs new <folder> --repo <project>`)
    if (fs.existsSync(folder) && fs.readdirSync(folder).length) throw new Error(`${folder} is not empty`)
    if (path.resolve(folder).startsWith(path.resolve(HERE, '../..') + path.sep)) throw new Error('Never build inside the skill. Take another folder')
    fs.cpSync(skill.template, folder, {recursive: true, filter: (f) => !/[\\/](node_modules|out)$/.test(f)})
    const file = path.join(folder, 'project.json')
    if (own) own(path.resolve(folder))
    else fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace(/"repo": "[^"]*"/, `"repo": ${JSON.stringify(path.resolve(repo))}`))
    execFileSync('npm', ['install', '--no-audit', '--no-fund', '--loglevel=error'], {cwd: folder, stdio: 'inherit'})
    if (skill.cards) fs.mkdirSync(path.join(folder, 'cards'))
    console.log(`${path.resolve(folder)} is ready. ${skill.cards ? `Now: node ${skill.entry} next ${folder}    It asks one question after another and draws the pages from your answers` : 'Fill in project.json, also the brand colour, and the fonts in theme.css, then replace the sample in pages.mjs and art/'}`)
    return 0
  }
  if (mode === 'cards') {
    const work = path.resolve(rest[0] ?? '.')
    if (!hasCards(work)) throw new Error(`${work} has no cards, its pages are written by hand`)
    const open = turn(work).list.filter((c) => c.state === 'empty')
    for (const c of open) console.log(`\n=== ${layOut(work, c)}\n${askOf(c).join('\n')}`)
    console.log(open.length ? `\n${open.length} cards are open. Some cards decide which others follow, so more may come. Then: node ${skill.entry} next ${rest[0] ?? '.'}` : 'No card is open')
    return 0
  }
  if (mode === 'colors') {
    const page = option('--page')
    if (!/^#([\da-f]{3}|[\da-f]{6})$/i.test(rest[0] ?? '')) throw new Error(`${skill.name}.mjs colors '#2456c9' [--page '#0f1115']`)
    console.log(JSON.stringify(palette({brand: rest[0], also: rest.slice(1), page}, (text) => { throw new Error(text) }), null, 1))
    return 0
  }
  if (mode === 'recolor') {
    const [file, work = '.'] = rest, mistakes = []
    const colors = projectPalette(JSON.parse(fs.readFileSync(path.join(work, 'project.json'), 'utf8')).colors, (text) => mistakes.push(text))
    if (!colors) throw new Error(mistakes.join('\n'))
    const seen = {}
    fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace(TYPED, (x) => { seen[x] = nearestColor(x, colors); return `var(--${seen[x]})` }))
    for (const [x, name] of Object.entries(seen)) console.log(`${x} -> --${name} ${colors[name]}`)
    console.log(`${Object.keys(seen).length} colours of ${file} are taken from the palette now. Look at the picture: each part must have its own colour`)
    return 0
  }
  if (mode === 'survey') {
    const work = path.resolve(rest[0] ?? '.'), project = withWords(JSON.parse(fs.readFileSync(path.join(work, 'project.json'), 'utf8'))), wrong = []
    const source = readSource({work, project, problem: (id, text) => wrong.push(text)})
    if (!source.commit || !source.scope.length) throw new Error([...wrong, 'Set repo and scope in project.json first'].join('\n'))
    console.log(`Looked at ${[].concat(project.scope).join(', ')}${project.base ? `, compared with ${project.base}` : ''}: scope and base in project.json`)
    console.log(surveyText(survey(source), libraries(source)))
    return 0
  }
  if (mode === 'read') {
    const given = option('--answers'), work = path.resolve(rest[0] ?? '.')
    if (given) {
      const done = takeAnswers({work, answers: JSON.parse(fs.readFileSync(given, 'utf8'))})
      done.problems.forEach((x) => console.log(x))
      if (done.read) console.log(`${done.read} texts read, ${done.changed} changed`)
      return done.problems.length ? 1 : 0
    }
    const {versions = ['full', 'short']} = JSON.parse(fs.readFileSync(path.join(work, 'project.json'), 'utf8')), pages = []
    for (const v of versions) { const seen = await inspect(work, 'check', {browser: false, short: v === 'short', keep: true}); if (!seen.pages) throw new Error(seen.problems.map((p) => p.text).join('\n')); pages.push(...seen.pages) }
    const {file, count} = writeList({work, pages})
    console.log(count ? `${count} texts are in ${file}, without the layout.\nGive this file and ${path.join(HERE, '../../references/voice.md')} to a fresh agent that has not written them. The words the check refuses are in ${path.join(HERE, 'wording.json')}. Or read them yourself aloud, one by one.\nThe answer is a JSON file: {"1": "ok", "2": "the new wording", ...}. Then: ${skill.name}.mjs read --answers <file> [folder]` : 'Every text has been read')
    return 0
  }
  if (mode === 'logic') {
    const work = rest[0] ?? '.', {versions = ['full', 'short']} = JSON.parse(fs.readFileSync(path.join(work, 'project.json'), 'utf8'))
    let bad = 0
    for (const v of versions) { const seen = await inspect(work, 'build', {browser: false, short: v === 'short', keep: true}), wrong = seen.problems.filter((p) => p.id === 'logic'); bad += wrong.length; console.log(`${v}: ${wrong.length} mistakes. Tested:`); (seen.proofs ?? []).forEach((x) => console.log('  ' + x)); wrong.forEach((p) => console.log(`[logic] ${p.text}`)) }
    return bad ? 1 : 0
  }
  if (mode === 'next') { const step = await next(rest[0] ?? '.'); console.log(step.text); return step.done ? 0 : 1 }
  if (mode === 'screen') {
    const signIn = rest.includes('--sign-in')
    if (signIn) rest.splice(rest.indexOf('--sign-in'), 1)
    const sketch = rest.includes('--sketch')
    if (sketch) rest.splice(rest.indexOf('--sketch'), 1)
    const click = []
    for (let c; (c = option('--click'));) click.push(c)
    const work = path.resolve(option('--work') ?? '.'), [select, data, width, folder, saved] = ['--select', '--data', '--width', '--in', '--answer'].map(option), [name, given] = rest
    // A sketch is a file of the work folder, drawn by hand for a screen that is not built yet.
    const url = sketch && given && !/^[a-z]+:/.test(given) ? String(pathToFileURL(path.resolve(work, given))) : given
    const project = JSON.parse(fs.readFileSync(path.join(work, 'project.json'), 'utf8'))
    const s = await recordScreen({chrome: chrome(), work, repo: path.resolve(folder ?? repoFolder(work, {repo: project.frontend ?? project.repo})), name, url, select, data, saved, width, click, signIn, sketch})
    console.log(`screens/${name}.png: ${Math.round(s.width)}x${Math.round(s.height)}, commit ${s.commit.slice(0, 8)}${s.changed.length ? `, with changes that are not committed: ${s.changed.slice(0, 3).join(', ')}` : ''}`)
    console.log(`Texts: ${s.texts.slice(0, 20).map((t) => `"${t.text.slice(0, 40)}"`).join(', ')}`)
    if (s.answer) console.log(`${s.answer.method} ${s.answer.route} ${s.answer.status}: ${JSON.stringify(s.answer.body).slice(0, 400)}`)
    if (sketch) console.log('Recorded as a sketch: every page marks it as not built, and it proves nothing')
    console.log('Look at the picture: does it show made-up data only, and no names or addresses of real people?')
    return 0
  }
  if (mode === 'prove') {
    const cut = rest.indexOf('--'), expect = []
    const command = cut < 0 ? '' : rest.splice(cut).slice(1).join(' ')
    for (let line; (line = option('--expect')) !== undefined;) expect.push(line)
    const folder = option('--in'), work = option('--work') ?? '.'
    const run = prove({work, project: JSON.parse(fs.readFileSync(path.join(work, 'project.json'), 'utf8')), name: rest[0], folder, command, expect}), why = failed(rest[0], run)
    if (!command) { console.log(`proofs/${rest[0]}.json says ${expect.map((x) => `"${x}"`).join(', ')}${why ? `, but ${why}` : '. It is a proof now'}`); return why ? 1 : 0 }
    console.log(run.output.split('\n').slice(-15).join('\n'))
    console.log(`proofs/${rest[0]}.json: ${why ? `NOT A PROOF, ${why}` : 'passed'}, ${run.seconds} s`)
    return why ? 1 : 0
  }
  const old = mode === 'compare' ? path.resolve(rest.shift() ?? '') : ''
  if (old && !/\.pdf$/.test(old)) throw new Error(`${skill.name}.mjs compare <old.pdf> [folder]`)
  // The old PDF may be the result in this folder, which the next lines replace.
  const kept = old && path.join(os.tmpdir(), `${skill.name}-${process.pid}.pdf`)
  if (kept) fs.copyFileSync(old, kept)
  if (!['check', 'look', 'compare', 'grid', 'sample', 'build'].includes(mode)) { const lines = fs.readFileSync(skill.entry, 'utf8').split('\n'); console.log(lines.slice(0, lines.findIndex((l) => !l.startsWith('//'))).map((l) => l.slice(3)).join('\n')); return 2 }

  const short = rest.includes('--short')
  if (short) rest.splice(rest.indexOf('--short'), 1)
  const all = rest.includes('--advice')
  if (all) rest.splice(rest.indexOf('--advice'), 1)
  const folder = rest[0] ?? '.'
  if (mode === 'build') return buildAll(folder, short)
  const seen = await one(folder, mode, short, all)
  if (!seen.pages) return 1
  const {problems, out} = seen, tag = short ? '-short' : '', at = (name) => path.join(out, name.replace('.', tag + '.'))
  if (mode === 'check') return problems.length ? 1 : 0
  if (mode === 'sample' && problems.length) { console.log(NOTHING); return 1 }
  if (mode === 'sample') return await makeAll([[short, seen]], 'sample') ? 0 : 1
  print(out, tag)
  if (mode === 'grid') { fs.renameSync(at('printed.pdf'), at('grid.pdf')); console.log(at('grid.pdf')); return 0 }
  const drawn = mode === 'compare'
    ? python('compare.py', kept, at('printed.pdf'), at('info.json'), path.join(out, 'compare' + tag))
    : python('look.py', at('printed.pdf'), path.join(out, 'look' + tag), rest[1] ?? '')
  if (kept) fs.rmSync(kept)
  console.log(drawn.text)
  if (drawn.ok && mode === 'look') {
    const [, a, b] = (rest[1] ?? '').match(/^(\d+)(?:-(\d+))?$/) ?? [], from = Number(a ?? 1), to = Number(b ?? a ?? seen.marks.length)
    remember(out, tag, seen.marks, seen.marks.filter((_, i) => i + 1 >= from && i + 1 <= to))
  }
  return drawn.ok ? 0 : 1
}

// ---- what was looked at, and what to do next

const seenFile = (out, tag) => path.join(out, `seen${tag}.json`)
const readList = (file) => { try { return JSON.parse(fs.readFileSync(file, 'utf8')) } catch { return [] } }
/** Keeps the marks of the pages that were drawn for the eye, and forgets pages that no longer exist. */
const remember = (out, tag, now, drawn) => fs.writeFileSync(seenFile(out, tag), JSON.stringify([...new Set([...readList(seenFile(out, tag)), ...drawn])].filter((m) => now.includes(m))))
/** Numbers of the pages that changed since they were last drawn. */
const unseen = ({out, marks}, tag) => { const had = readList(seenFile(out, tag)); return marks.flatMap((m, i) => had.includes(m) ? [] : [i + 1]) }
const ranges = (numbers) => numbers.reduce((list, n) => { const last = list.at(-1); last && last[1] === n - 1 ? last[1] = n : list.push([n, n]); return list }, []).map(([a, b]) => a === b ? `${a}` : `${a}-${b}`)

/** The card to fill in or to repair now, or nothing when all of them are good. */
async function nextCard(work, folder, {list, kept}, versions) {
  const file = (c) => path.join(work, 'cards', c.id + '.json'), at = (c) => `card ${list.indexOf(c) + 1} of ${list.length}`
  const wrong = list.filter((c) => c.state === 'wrong')
  if (wrong.length) return {title: `Repair ${wrong.length === 1 ? 'this card' : `these ${wrong.length} cards`}.`, lines: wrong.slice(0, 4).flatMap((c) => [file(c), ...c.problems.slice(0, 12).map((x) => '  ' + x), ...(c.problems.some((x) => /\[\d+\]/.test(x)) ? ['  (The items of a list are counted from 1)'] : [])])}
  // A page is looked at as soon as its card is good, so that a mistake is not made again in the next one.
  if (list.some((c) => c.state === 'good' && c.id !== 'start')) {
    const seen = []
    for (const v of versions) { const r = await inspect(work, 'check', {short: v === 'short', keep: true}); seen.push(...r.problems.map((p) => blame(p, r.pages, list)).filter((p) => !r.pages || p.card && !LATER.includes(p.id))) }
    const found = [...new Map(seen.map((p) => [p.text.replace(/^page \d+/, ''), p])).values()]
    if (found.length) return {title: `The new pages have ${found.length} problems. Repair the cards, not the pages.`, lines: found.slice(0, 15).map((p) => `[${p.id}] ${p.text}`)}
  }
  const open = list.filter((c) => c.state === 'empty')
  if (!open.length) return null
  layOut(work, open[0])
  return {title: `Fill in ${at(open[0])}: ${file(open[0])}`, lines: [...askOf(open[0]), '',
    ...(open.length > 1 ? [`Open after it: ${open.slice(1).map((c) => c.id).join(', ')}. All questions at once: node ${skill.entry} cards ${folder}`] : []),
    ...(kept.length ? [`Pages written by hand, their cards are not used: ${kept.join(', ')}`] : [])]}
}

/** The one step to do now, found from what the folder holds. It never asks in which order the work was done. */
export async function next(folder) {
  const work = path.resolve(folder), STEPS = skill.steps, me = `node ${skill.entry}`, total = STEPS.length + 4
  const say = (n, title, lines, done = false) => ({step: n, done, text: [`Step ${n} of ${total}. ${title}`, ...lines.map((l) => '  ' + l), ...(done ? [] : ['', `Then run again: ${me} next ${folder}`])].join('\n')})
  let versions = ['full', 'short']
  try { versions = JSON.parse(fs.readFileSync(path.join(work, 'project.json'), 'utf8')).versions ?? versions } catch { /* inspect says what is wrong */ }
  let cards = null
  if (hasCards(work)) {
    cards = turn(work)
    versions = cards.ctx.project.versions ?? versions
    const step = await nextCard(work, folder, cards, versions)
    if (step) return say(2, step.title, step.lines)
  }
  const runs = []
  for (const v of Array.isArray(versions) && versions.length ? versions : ['full']) runs.push({short: v === 'short', tag: v === 'short' ? '-short' : '', ...await inspect(work, 'build', {short: v === 'short', keep: true})})
  const problems = runs.flatMap((r) => r.problems.map((p) => cards ? blame(p, r.pages, cards.list) : p).map((p) => ({...p, text: (r.short ? 'short: ' : '') + p.text}))).filter((p, i, all) => all.findIndex((q) => q.text.replace(/^short: /, '') === p.text.replace(/^short: /, '')) === i)
  const show = (list) => [...list.slice(0, 15).map((p) => `[${p.id}] ${p.text}`), ...(list.length > 15 ? [`and ${list.length - 15} more of this kind`] : [])]
  const stopped = runs.some((r) => !r.pages)
  if (stopped) return say(1, `${STEPS[0][0]}: ${problems.length} to fix.`, show(problems))
  // A document with the short version alone has no pages.mjs.
  const sample = (f) => fs.existsSync(path.join(work, f)) && fs.readFileSync(path.join(work, f), 'utf8') === fs.readFileSync(path.join(skill.template, f), 'utf8')
  if (untouched(work) || sample('pages.mjs') || (!fs.existsSync(path.join(work, 'pages.mjs')) && sample('short.mjs'))) return say(2, skill.start.title, skill.start.lines(me, folder))
  const steps = STEPS.map(([title, ids], i) => ({title, list: problems.filter((p) => ids.includes(p.id) || i === 3 && !STEPS.some((s) => s[1].includes(p.id)))})).filter((s) => s.list.length)
  if (steps.length) {
    const n = 1 + STEPS.findIndex((s) => s[0] === steps[0].title) + (steps[0].title === STEPS[0][0] ? 0 : 1)
    return say(n, `${steps[0].title}: ${steps[0].list.length} to fix.`, [...show(steps[0].list), ...(steps.length > 1 ? [`After that: ${steps.slice(1).map((s) => `${s.title.toLowerCase()} (${s.list.length})`).join(', ')}`] : [])])
  }
  // A skill may know of something else that has to be done before the document is made again.
  const own = await skill.next?.({work, folder, me, runs})
  if (own) return say(total - 3, own.title, own.lines)
  const blind = runs.map((r) => [r, unseen(r, r.tag)]).filter(([, pages]) => pages.length)
  if (blind.length) return say(total - 2, 'Look at the pages that changed since you last saw them.', [
    ...blind.map(([r, pages]) => `${me} look ${folder} ${r.short ? '--short' : ''}    ${pages.length} pages: ${ranges(pages).slice(0, 12).join(', ')}`.replace(/  +--short/, ' --short')),
    'Open every page-*.png at full size, then the sheets. Is the main thing seen first, does every page differ from its neighbours, is there air?',
    'A range like 12-20 after the folder draws only those pages',
  ])
  const built = readList(path.join(work, 'out/built.json')), now = runs.map((r) => r.marks.join(''))
  const files = resultFiles(work, runs[0].project, runs.map((r) => r.short))
  if (built.join() !== [formatsOf(runs[0].project).join(), ...now].join() || !files.every((f) => fs.existsSync(f))) return say(total - 1, 'Everything passes. Make the document.', [`${me} build ${folder}`])
  return say(total, 'Nothing is left. Hand over.', [...files, ...publishing(runs[0]), ...[].concat(typeof skill.handOver === 'function' ? skill.handOver({work, runs}) : skill.handOver)], true)
}

const NOTHING = 'Nothing was made. Fix every problem above, in the content and not in the skill'
export const print = (out, tag) => chromeRun(out, `pages${tag}.html`, '--no-pdf-header-footer', `--print-to-pdf=${path.join(out, `printed${tag}.pdf`)}`)

/** Checks one version and prints what it found. */
async function one(folder, mode, short, all = false) {
  const seen = await inspect(folder, mode, {short})
  seen.problems.forEach((p) => console.log(`[${p.id}] ${p.text}`))
  if (seen.pages) console.log(`${short ? 'Short: ' : ''}${seen.pages.length} pages. ${seen.summary}. Problems: ${seen.problems.length}`)
  for (const r of seen.remarks ?? []) console.log(`Link: ${r}`)
  if (all) (seen.advice ?? []).forEach((x) => console.log(`Advice: ${x}`))
  else if (seen.advice?.length) console.log(`Advice: ${seen.advice.length}. It stops nothing: ${skill.name}.mjs check ${folder}${short ? ' --short' : ''} --advice`)
  return seen
}
/** Prints one version, adds bookmarks and details, and checks the file itself. */
function finish({out}, short, name) {
  const tag = short ? '-short' : '', result = path.join(out, name.replace('.', tag + '.')), printed = path.join(out, `printed${tag}.pdf`)
  print(out, tag)
  const end = python('finish_pdf.py', printed, path.join(out, `info${tag}.json`), result)
  console.log(end.text)
  fs.rmSync(printed, {force: true})
  if (end.ok) console.log(result)
  else { fs.rmSync(result, {force: true}); console.log('No PDF was made') }
  return end.ok
}
const formatsOf = (project) => project?.formats ?? ['html']
/** The files a build makes: one HTML document with every version, or a PDF for each version. */
const resultFiles = (work, project, shorts) => formatsOf(project).flatMap((f) => f === 'html' ? ['result.html'] : shorts.map((s) => `result${s ? '-short' : ''}.pdf`)).map((f) => path.join(path.resolve(work), 'out', f))
/** The command that puts the document on a pull request. Never run by the skill itself. */
const publishing = ({project, source, out}) => skill.artifact && !project.subject && formatsOf(project).includes('html')
  ? [`On a pull request, after the user agrees: gh pr-artifact publish <pull request> ${path.join(out, 'result.html')} --name "${skill.artifact}" --commit ${source.commit}`] : []
/** Makes the formats of project.json from pages that have passed the check. */
async function makeAll(seen, name) {
  const formats = formatsOf(seen[0][1].project)
  if (formats.includes('html') && !await finishHtml(seen, name)) return false
  return !formats.includes('pdf') || seen.map(([short, x]) => finish(x, short, name + '.pdf')).every(Boolean)
}
/** One HTML file with every version, tried out page by page the way a preview on GitHub, a phone and a browser show it. */
async function finishHtml(seen, name) {
  const {out, project, colors} = seen[0][1], work = path.dirname(out), at = (f) => path.join(out, f)
  const file = at(name + (seen.length === 1 && seen[0][0] && name === 'sample' ? '-short' : '') + '.html')
  // Whoever is new here starts with the short version.
  const versions = [...seen].sort((a, b) => b[0] - a[0]).map(([, x]) => x.view)
  const pack = (given) => {
    fs.writeFileSync(at('pack.json'), JSON.stringify(given))
    const done = python('pack.py', at('pack.json'), at('packed.json'))
    if (!done.ok) throw new Error(`the fonts and pictures cannot be packed: ${done.text}`)
    return JSON.parse(fs.readFileSync(at('packed.json'), 'utf8'))
  }
  const made = makeReader({versions, project, colors, work, stamp: name === 'sample' ? 'SAMPLE' : '', pack})
  const problems = [...made.problems, ...await tryHtml(out, made)], size = Buffer.byteLength(made.html)
  problems.forEach((x) => console.log(`[html] ${x}`))
  for (const f of ['pack.json', 'packed.json']) fs.rmSync(at(f), {force: true})
  if (problems.length) { fs.rmSync(file, {force: true}); console.log('No HTML was made'); return false }
  fs.writeFileSync(file, made.html)
  console.log(`HTML: ${versions.map((v) => v.pages.length).join(' + ')} pages in one file of ${(size / 1e6).toFixed(1)} MB. Every page was opened in a preview like the one of GitHub, on a phone and in a browser. Problems: 0`)
  if (size > LARGEST) console.log(`The file is larger than ${LARGEST / 1e6} MB, and GitHub may refuse it. Use fewer or smaller screenshots, or one version, if it goes to a pull request`)
  console.log(file)
  return true
}
/** Opens the document in every way it will be read and tries everything in it. Returns what does not work. */
export async function tryHtml(out, made) {
  const ways = [['preview', 'in a preview like the one of GitHub', `${PREVIEW.width},${PREVIEW.height + 88}`], ['phone', 'on a phone', '800,900'], ['browser', 'in a browser', '1440,900']]
  return serve(made, async (address) => (await Promise.all(ways.map(async ([name, where, size]) => {
    // Chrome ignores more than 200 changes of the address in ten seconds, and a long document has more pages than that.
    const {stdout, stopped} = await promisify(execFile)(chrome(), [...CHROME, '--disable-ipc-flooding-protection', `--user-data-dir=${path.join(out, 'profile-' + name)}`, '--virtual-time-budget=60000', `--window-size=${size}`, '--dump-dom', address(name)], {encoding: 'utf8', maxBuffer: 1 << 28, timeout: 900000}).catch((e) => ({stdout: '', stopped: chromeStopped(e)}))
    const text = stdout.match(/<pre id="audit"[^>]*>([\s\S]+?)<\/pre>/)?.[1]
    if (!text) return [stopped ? STOPPED : `${where}: the document could not be tried out`]
    return JSON.parse(text.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')).found.map((x) => `${where}: ${x}`)
  }))).flat()).then((found) => [...new Set(found)])
}
/** Every version that project.json asks for. Either all of them are made or none. */
async function buildAll(folder, onlyShort) {
  let versions = ['full']
  try { versions = JSON.parse(fs.readFileSync(path.join(folder, 'project.json'), 'utf8')).versions ?? ['full', 'short'] } catch { /* inspect says what is wrong */ }
  if (onlyShort) throw new Error('build makes the versions of project.json. For the short one alone write "versions": ["short"] there')
  const clear = () => ['result.html', 'result.pdf', 'result-short.pdf'].forEach((f) => fs.rmSync(path.join(folder, 'out', f), {force: true}))
  clear()
  const seen = []
  for (const v of Array.isArray(versions) && versions.length ? versions : ['full']) seen.push([v === 'short', await one(folder, 'build', v === 'short')])
  if (seen.some(([, x]) => !x.pages || x.problems.length)) { console.log(NOTHING); return 1 }
  if (!await makeAll(seen, 'result')) { clear(); return 1 }
  fs.writeFileSync(path.join(seen[0][1].out, 'built.json'), JSON.stringify([formatsOf(seen[0][1].project).join(), ...seen.map(([, x]) => x.marks.join(''))]))
  skill.built?.({work: path.resolve(folder), out: seen[0][1].out, runs: seen.map(([short, x]) => ({short, ...x}))})
  publishing(seen[0][1]).forEach((x) => console.log(x))
  for (const [short, x] of seen) {
    const pages = unseen(x, short ? '-short' : '')
    if (pages.length) console.log(`${short ? 'Short: ' : ''}${pages.length} pages changed since you last looked at them: ${ranges(pages).slice(0, 12).join(', ')}. Run look${short ? ' --short' : ''} and look at them before you hand over`)
  }
  const own = Object.entries(seen[0][1].project?.ownDesign ?? {})
  if (own.length) console.log(`Pages of your own design instead of a ready one: ${own.map(([k, why]) => `${k} (${why})`).join('; ')}. If one came out better, tell the user: it can become the ready page`)
  return 0
}
