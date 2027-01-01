// The blocks a page is built from. pages.mjs gets them as arguments and cannot put anything else on a page.
// Nothing here throws on a mistake in the content: every mistake is collected and reported with its page.
import {COLORS, contrast, rgb} from './colors.mjs'
import {typograph} from './typography.mjs'
import {iconsFor} from './signs.mjs'
import {columns, folders, treeRows} from './tree.mjs'
import {TEST} from './survey.mjs'
import fs from 'node:fs'
import path from 'node:path'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {makeClaims} from './claims.mjs'
import {makePatterns} from './patterns.mjs'
import {findText, lead, linesOf, readScreen, shows, spread, valueAt, withoutGaps, writeAnswer} from './screen.mjs'
import {QUOTE_WORDS, failed, notQuoted, silentlyCut, unrecorded} from './facts.mjs'
import {skill} from './skill.mjs'

const COL = 118, ROW = 96, GAP = 24
export const TONES = ['accent', 'good', 'warn', 'bad', 'none', 'a', 'b', 'c', 'd']
/** Is something that sounds bad a problem, or meant? */
export const STATES = {problem: ['warning-circle', 'bad'], intended: ['flag', 'accent'], open: ['question', 'warn'], solved: ['check-circle', 'good']}
/** Where a claim comes from. A skill may add its own in its profile. */
const FROM = {run: 'flask', read: 'code', doc: 'file-text', plan: 'flag', idea: 'lightbulb'}
const LANGUAGES = {java: 'java', kt: 'kotlin', kts: 'kotlin', js: 'javascript', mjs: 'javascript', jsx: 'jsx', ts: 'typescript', tsx: 'tsx', py: 'python', go: 'go', rs: 'rust', rb: 'ruby', php: 'php', cs: 'csharp', swift: 'swift', scala: 'scala', c: 'c', h: 'c', cpp: 'cpp', sql: 'sql', sh: 'bash', yml: 'yaml', yaml: 'yaml', json: 'json', xml: 'markup', html: 'markup', vue: 'markup', svelte: 'markup', css: 'css', scss: 'scss', gradle: 'groovy', properties: 'properties', toml: 'toml', graphql: 'graphql', proto: 'protobuf', tf: 'hcl', dockerfile: 'docker'}
export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const attr = (s) => esc(s).replace(/"/g, '&quot;')

/** The word closest to a mistyped one. */
export function nearest(word, list) {
  const distance = (a, b) => {
    let row = Array.from({length: b.length + 1}, (_, i) => i)
    for (let i = 1; i <= a.length; i++) {
      let last = row[0]
      row[0] = i
      for (let j = 1; j <= b.length; j++) [last, row[j]] = [row[j], Math.min(row[j] + 1, row[j - 1] + 1, last + (a[i - 1] === b[j - 1] ? 0 : 1))]
    }
    return row[b.length]
  }
  const near = list.filter((x) => x.includes(word) || word.includes(x) && x.length > 3)
  return [...new Set([...near.sort((a, b) => a.length - b.length).slice(0, 3), ...[...list].map((x) => [distance(word, x), x]).sort((a, b) => a[0] - b[0]).slice(0, 3).map((x) => x[1])])].slice(0, 4).join(', ')
}

/** The fixed set: one meaning, one icon, the same in every document. */
export const ICONS = Object.assign({}, ...Object.values(JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'icons.json'), 'utf8'))))

const repoName = (project) => String(project.repo ?? '').replace(/\/+$/, '')

class Block {
  constructor(kind, sizes, render, data = {}) { Object.assign(this, {kind, sizes, render, ...data}) }
}

/** The way of an arrow between two boxes of a map, or nothing if there is none. A shift must not move an end past the edge of its box. down: leave the first box at its top or bottom. */
export function route(a, b, {shift: s = 0, down: first} = {}) {
  const [ax, ay, bx, by] = [a.x + a.w / 2, a.y + a.h / 2, b.x + b.w / 2, b.y + b.h / 2]
  const beside = a.x + a.w <= b.x || b.x + b.w <= a.x, right = bx > ax, down = by > ay, past = (...sizes) => sizes.some((size) => Math.abs(s) > size / 2 - 12)
  if (Math.abs(ay - by) < 1) {
    if (past(a.h, b.h)) return null
    const x1 = right ? a.x + a.w : a.x, x2 = right ? b.x - 6 : b.x + b.w + 6
    return {points: [[x1, ay + s], [x2, ay + s]], d: `M${x1} ${ay + s}H${x2}`, lx: (x1 + x2) / 2, ly: ay + s - 28, mode: 'middle'}
  }
  if (Math.abs(ax - bx) < 1) {
    if (past(a.w, b.w)) return null
    const y1 = down ? a.y + a.h : a.y, y2 = down ? b.y - 6 : b.y + b.h + 6
    return {points: [[ax + s, y1], [ax + s, y2]], d: `M${ax + s} ${y1}V${y2}`, lx: ax + s + 8, ly: (y1 + y2) / 2 - 12, mode: 'start'}
  }
  if (!beside || past(first ? a.w : b.w)) return null
  const r = down ? 8 : -8, q = right ? 8 : -8
  if (first) {
    const y1 = down ? a.y + a.h : a.y, x2 = right ? b.x - 6 : b.x + b.w + 6
    return {points: [[ax + s, y1], [ax + s, by], [x2, by]], d: `M${ax + s} ${y1}V${by - r}q0 ${r} ${q} ${r}H${x2}`, lx: (ax + s + x2) / 2, ly: by - 28, mode: 'middle'}
  }
  const x1 = right ? a.x + a.w : a.x, y2 = down ? b.y - 6 : b.y + b.h + 6
  return {points: [[x1, ay], [bx + s, ay], [bx + s, y2]], d: `M${x1} ${ay}H${bx + s - q}q${q} 0 ${q} ${r}V${y2}`, lx: (x1 + bx + s) / 2, ly: ay - 28, mode: 'middle'}
}
/** The place of a box on the grid of a page, in pixels. */
export const boxAt = ([c, r], [w, h] = [3, 1]) => ({x: c * COL, y: r * ROW, w: w * COL - GAP, h: h * ROW - GAP})

/** work: the folder with the content. source: what the project's code really has, see facts.mjs. */
export function makeKit({work, project, source, colors}) {
  const require = createRequire(path.join(work, 'package.json'))
  const {words, logos} = project, ORIGINS = {...FROM, ...skill.origins}, MARKS = {...STATES, ...skill.states}
  const pages = [], questions = [], used = {icons: new Set(), arts: [], facts: new Set(), proofs: new Set(), lines: new Set(), web: new Map(), stack: null}
  let shelter = null, cellNow = null, pageProof = [], pending = [], texts = [], chapterNow = 0, full = null, now = '', data = [], asked = null
  const fixed = new Set([words, words.titles ?? {}, words.leads ?? {}].flatMap(Object.values).filter((x) => typeof x === 'string'))
  /** What a block shows, kept for the proofs of logic.mjs. */
  const record = (kind, x) => { data.push({kind, ...x}) }
  const versions = project.versions ?? ['full', 'short']
  const problem = (id, text) => { pending.push({id, text}) }
  const claims = makeClaims({project, source, problem})

  // ---- icons, logos, text

  const iconFolder = path.join(work, 'node_modules/@phosphor-icons/core/assets/regular')
  const iconNames = fs.readdirSync(iconFolder).map((f) => f.slice(0, -4))
  const files = {}
  const icon = (name, size = 24) => {
    if (typeof name !== 'string') { problem('icon', `an icon is missing (got ${JSON.stringify(name)})`); name = 'question' }
    if (name.startsWith('logo:')) {
      const file = String(logos[name.slice(5)] ?? '')
      if (/\.(svg|png|jpe?g|webp)$/i.test(file)) {
        if (fs.existsSync(path.join(work, file))) return `<svg class="i" aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24"><image href="../${attr(file)}" width="24" height="24"/></svg>`
        problem('logo', `logos: there is no file ${file}`)
        name = 'logo:'
      }
      const brand = logos[name.slice(5)] && require('simple-icons')['si' + logos[name.slice(5)].replace(/^./, (c) => c.toUpperCase())]
      // A mark that would vanish on this background is drawn in the colour of the text.
      if (brand) return `<svg class="i" aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24"><path fill="${contrast(rgb(brand.hex.length === 6 ? '#' + brand.hex : '#000000'), rgb(colors.panel)) < 1.8 ? 'var(--ink)' : '#' + brand.hex}" d="${brand.path}"/></svg>`
      problem('logo', `no logo "${name.slice(5)}". Add "${name.slice(5)}": "<its name in simple-icons, or an official file like logos/name.svg>" to logos in project.json, or use an icon`)
      name = 'question'
    }
    if (!iconNames.includes(name)) { problem('icon', `there is no icon "${name}". Close: ${nearest(name, iconNames)}`); name = 'question' }
    else if (!(name in ICONS)) {
      if (name in (project.icons ?? {})) used.icons.add(name)
      else problem('icon', `the icon "${name}" is not in the set. Close in the set: ${nearest(name, Object.keys(ICONS))}. All of them with their meaning: scripts/pdf/icons.json. If the project has a thing of its own that none of them shows, add "${name}": "<what it means>" to icons in project.json`)
    }
    files[name] ??= fs.readFileSync(path.join(iconFolder, name + '.svg'), 'utf8').replace(/<\/?svg[^>]*>/g, '')
    return `<svg class="i" aria-hidden="true" data-icon="${name}" width="${size}" height="${size}" viewBox="0 0 256 256" fill="currentColor">${files[name]}</svg>`
  }
  const tone = (name) => {
    if (TONES.includes(name)) return name
    problem('tone', `there is no tone "${name}". Use one of: ${TONES.join(', ')}`)
    return 'none'
  }
  /** The icon of a title. null: the icon of the part, or the one that fits the first telling word of the title. */
  const sign = (name, title) => {
    if (name) return name
    const mine = project.parts?.[String(title).replace(/`/g, '')]
    if (mine) return mine.icon
    const brand = Object.keys(logos).find((n) => String(title).includes(n))
    const owned = Object.values(project.parts ?? {}).map((x) => x.icon) // the icon of a part means only this part
    const found = brand ? 'logo:' + brand : iconsFor(title, project.language, project.icons).find((x) => !owned.includes(x))
    if (!found) problem('icon', `no icon fits the title "${title}" by itself. Name the thing in the title, or choose an icon`)
    return found ?? 'circle'
  }
  const chip = (name, t = 'accent', small = false) => (record('chip', {icon: name, tone: t}), `<div class="chip ${small ? 's' : ''} t-${tone(t)}">${icon(name, small ? 24 : 32)}</div>`)

  /** A part of the module has the same icon and colour wherever its name is the heading. */
  const part = (title, name, t, text) => {
    // What the title says and what the icon shows, compared by logic.mjs.
    if (title && !fixed.has(title)) record('sign', {title: String(title), icon: String(name), tone: t, text: String(text ?? '')})
    const mine = project.parts?.[String(title).replace(/`/g, '')]
    if (mine && !String(name).startsWith('logo:') && (name !== mine.icon || t !== mine.tone)) problem('parts', `"${title}" has the icon ${name} and the tone ${t}, but project.json gives this part ${mine.icon} and ${mine.tone}`)
  }

  const names = Object.keys(logos)
  const brands = names.length ? new RegExp(`(?<![\\w./@-])(${names.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?![\\w/-])`, 'g') : null
  /** {name} in a text is a number the computer counted, see facts in project.json. */
  const facts = (s) => s.replace(/\{([a-z][\w-]*)\}/gi, (all, name) => {
    if (name in source.facts) { used.facts.add(name); return source.facts[name] }
    problem('fact', `there is no fact ${all}. Facts in project.json: ${Object.keys(source.facts).join(', ') || 'none'}`)
    return all
  })
  /** `code`, **bold**, [text](https://...), [text](#id of a page), [text](#ch4), {fact}. Brands get their logo once per page. */
  const rich = (s) => {
    if (typeof s === 'number') s = String(s)
    if (typeof s !== 'string') { problem('text', `expected a text, got ${s instanceof Block ? 'a block' : JSON.stringify(s)}`); return '' }
    if (/<\/?[a-z][^>]*>/i.test(s.replace(/`[^`]*`/g, ''))) problem('html', `HTML in a text: "${s.slice(0, 60)}". Use **bold**, \`code\` and [links](#id)`)
    const parts = s.split(/(`[^`]+`)/)
    const code = (part) => part[0] === '`' && part.length > 2
    const filled = parts.map((part) => code(part) ? part : facts(part))
    texts.push({raw: s, text: filled.join(''), kind: now, ...(shelter && {status: shelter}), ...(cellNow && {cell: cellNow}), ...(fixed.has(s) && {fixed: true})})
    return filled.map((part) => code(part)
      ? `<code>${esc(part.slice(1, -1))}</code>`
      : (brands ? esc(typograph(part, project.language)).replace(brands, '\u0001$1\u0002') : esc(typograph(part, project.language)))
        .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
        .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, goal) => {
          if (!/^(#[\w-]+|https:\/\/\S+)$/.test(goal)) problem('link', `the link "${goal}" is neither #id nor https://`)
          return `<a href="${goal}">${label}</a>`
        })).join('')
  }
  /** Draws a text once more without counting it: the page with the answers has it already. */
  const quiet = (draw) => { const kept = [texts, pending]; texts = []; pending = []; const html = draw(); [texts, pending] = kept; return html }
  /** A title next to an icon that already is a logo. */
  const bare = (name, title) => String(name).startsWith('logo:') ? (rich(title), esc(title)) : rich(title)
  const withLogos = (html) => {
    const seen = new Set()
    return html.replace(/\u0001(.*?)\u0002/g, (_, name) => seen.has(name) ? name : (seen.add(name), `<span class="brand">${icon('logo:' + name, 20)}${name}</span>`))
  }
  /** A text in a table is read together with its row and the head of its column. */
  const cellOf = (row, column, draw) => { cellNow = {row: wordsIn(row), column: wordsIn(column)}; try { return draw() } finally { cellNow = null } }
  const wordsIn = (c) => facts(String(Array.isArray(c) ? c[1] : c ?? ''))
  /** The words on an arrow. */
  const onArrow = (s) => { const html = rich(s); if (texts.at(-1)) texts.at(-1).arrow = true; return html }
  /** A paragraph: the running text of a block, as opposed to its titles and labels. */
  const p = (s) => { if (!s) return ''; const html = rich(s); texts.at(-1).body = true; return `<p>${html}</p>` }

  /** Checks the names of the options, so that a typo is not silently ignored. */
  const take = (block, given, needed, optional = []) => {
    if (!given || typeof given !== 'object' || Array.isArray(given) || given instanceof Block) { problem('options', `${block}: expected {${needed.join(', ')}}`); given = {} }
    for (const key of Object.keys(given)) if (![...needed, ...optional].includes(key)) problem('options', `${block}: there is no option "${key}". Options: ${[...needed, ...optional].join(', ')}`)
    for (const key of needed) if (given[key] === undefined || given[key] === '') problem('options', `${block}: "${key}" is missing`)
    return given
  }
  const count = (block, items, least, most, what) => {
    if (!Array.isArray(items)) { problem('count', `${block}: expected a list of ${what}`); return [] }
    if (items.length < least || items.length > most) problem('count', `${block}: ${items.length} ${what}, allowed ${least === most ? least : `${least} to ${most}`}`)
    return items
  }

  // ---- is it meant this way

  /** What the reader has to know about anything that sounds bad: 'problem' (it is so today and should be repaired), 'solved' (it was so before),
      'open' (nobody has said whether it is meant), ['intended', where it was decided: 'docs/decisions.md:12', 'File.java:31', 'https://...' or 'owner']. */
  const statusOf = (given, what) => {
    const [name, where] = [].concat(given)
    if (!MARKS[name]) { problem('options', `${what}: there is no status "${name}". Use: ${Object.keys(MARKS).join(', ')}`); return null }
    if (name === 'intended' && !where) problem('claim', `${what} says it is intended but not where that was decided. Write ['intended', 'docs/decisions.md:12'], a line of code with the comment, a link, or 'owner' if the owner said so. If nobody has said it, the status is 'open'`)
    else if (name === 'intended' && where !== 'owner') claims.evidence(where, what)
    return name
  }
  const badge = (name, small = true) => name ? `<span class="tag state ${small ? 's' : ''} t-${MARKS[name][1]}" data-state="${name}">${small ? '' : icon(MARKS[name][0], 20)}${esc(words.states?.[name]?.[0] ?? name)}</span>` : ''
  /** The mark of a block or an item. Something bad without one is reported by logic.mjs, unless the page has a status. */
  const state = (given, what, t) => {
    const name = given ? statusOf(given, `"${what}"`) : null
    if (t === 'bad' && !given && !shelter) record('bare', {title: String(what)})
    return badge(name)
  }
  /** Draws an item under its own mark, so that the list for the second reader can name it. */
  const under = (given, draw) => { const before = shelter; shelter = given ? [].concat(given)[0] : before; try { return draw() } finally { shelter = before } }

  // ---- pages

  const add = (page) => {
    pages.push({chapter: chapterNow, ...page, title: typeof page.title === 'string' ? facts(page.title) : '', problems: pending, texts, data})
    pending = []; texts = []; data = []
  }
  const art = (file) => {
    const full = path.join(work, String(file))
    if (!fs.existsSync(full)) { problem('art', `no illustration ${file}`); return '<svg viewBox="0 0 802 696"></svg>' }
    used.arts.push({file, chapter: chapterNow})
    const svg = fs.readFileSync(full, 'utf8')
    if (/<script|<foreignObject|<image|href="(?!#)/i.test(svg)) problem('art', `${file}: only vector shapes and text are allowed, no scripts, pictures or outside links`)
    // A logo inside the picture keeps the colours of its brand: <g data-logo="Stripe">...</g>.
    for (const [, name] of svg.matchAll(/data-logo="([^"]*)"/g)) if (!(name in logos)) problem('art', `${file}: data-logo="${name}" is not in logos of project.json`)
    const typed = [...new Set(svg.replace(/<g\b[^>]*data-logo="[^"]*"[^>]*>[\s\S]*?<\/g>/g, '').match(/#[\da-f]{6}\b|(?<=["':\s])#[\da-f]{3}(?=["';\s])|\b(?:rgba?|hsla?|oklch|oklab)\(|(?<=(?:fill|stroke|stop-color)(?:="|:\s*))(?!none|var|url|color-mix|context-|currentColor|inherit|transparent)[a-z]+/gi) ?? [])]
    if (typed.length) problem('color', `${file} has its own colours: ${typed.slice(0, 5).join(', ')}. Use the palette, like var(--a) and var(--a1), or run: ${skill.name}.mjs recolor ${file}`)
    for (const [, name] of svg.matchAll(/var\(--([\w-]+)/g)) if (!COLORS.includes(name) && !['font', 'mono'].includes(name)) problem('color', `${file}: there is no colour --${name}. Close: ${nearest(name, COLORS)}`)
    // The block around it says what it shows, or hides it as decoration.
    return svg.slice(svg.indexOf('<svg')).replace(/\s(role|aria-[\w-]+)="[^"]*"/g, '')
  }

  /** The date and the commit appear under the text by themselves. */
  const cover = (options) => {
    const o = take('cover', options, ['title', 'art'], ['logo', 'text'])
    if (pages.length) problem('order', 'the cover must be the first page')
    if (o.logo && !fs.existsSync(path.join(work, o.logo))) problem('art', `no logo file ${o.logo}`)
    // The line under the title says the same in every document: for whom it is and how long it takes.
    if (o.text && !(o.text in (project.style ?? {}))) problem('style', `cover: leave text out, the skill writes this line: "${words[full ? 'coverShort' : 'coverFull']}". If yours is better, give the reason in style of project.json`)
    add({kind: 'cover', title: o.title, html: `<div class="words">${o.logo ? `<img class="logo" src="../${esc(o.logo)}" alt="">` : ''}<h1>${rich(o.title)}</h1><p>${o.text ? rich(o.text) : esc(words[full ? 'coverShort' : 'coverFull'] ?? '')}</p><small>${rich(project.footer)}. ${esc(source.asOf)}${full ? `<br>${esc(words.short)}${versions.includes('full') ? `. ${esc(words.more)}` : ''}` : ''}</small></div><div class="art" aria-hidden="true">${art(o.art)}</div>`})
  }

  /** goals: [[icon, text], ...], three of them. Chapters get their numbers by themselves.
      ask: [question, id]: something to think about before reading on, and the page of this chapter that answers it. */
  const chapter = (title, options) => {
    const o = take(`chapter "${title}"`, options, ['icon', 'text', 'goals', 'art'], ['ask'])
    if (full) problem('short', 'the short document has no chapters, only pages')
    chapterNow++
    const goals = count('chapter', o.goals, 3, 3, 'goals')
    const [question, to] = Array.isArray(o.ask) ? o.ask : []
    if (o.ask && !(question && /^[\w-]+$/.test(String(to)))) problem('options', `chapter "${title}": ask is [question, id of the page of this chapter that answers it]`)
    asked = question ? {chapter: chapterNow, to: String(to)} : null
    add({kind: 'opener', id: 'ch' + chapterNow, ...(asked && {asks: asked.to}), title, icon: (icon(o.icon), iconNames.includes(o.icon) ? o.icon : 'question'), html: `<div class="words ${question ? 'more' : ''} ${title.length > 32 ? 'long' : ''}"><h1>${rich(title)}</h1>${p(o.text)}<h2>${esc(words.goals)}</h2>${list(goals).render()}${question ? `<h2>${esc(words.guess)}</h2><p class="guess">${rich(question)}</p>` : ''}</div><div class="art" aria-hidden="true">${art(o.art)}</div>`})
  }

  /** page('Title that states the thought', {from: ['run'], proof: 'tests', id, lead, sub, explains: ['Word']}, [8, 6, block], [4, 3, block], ...) */
  /* lead: two or three sentences under the title: who does what, when, where it comes from and where it goes. */
  const page = (title, options, ...blocks) => {
    const o = take(`page "${title}"`, options, [], ['from', 'proof', 'id', 'lead', 'sub', 'explains', 'example', 'status', ...(skill.pageOptions ?? [])])
    const status = o.status ? statusOf(o.status, 'the page') : null
    // A skill may give a page marks of its own, and remember something about it.
    const more = skill.page?.(o, {problem, title}) ?? {}, marks = (more.marks ?? []).filter((m) => MARKS[m])
    if (status === 'intended' && !o.sub) problem('options', 'the page is intended: say in sub why it was decided so')
    if (!chapterNow && pages.length === 0) problem('order', 'the first page must be the cover')
    const before = pageProof
    pageProof = [].concat(o.from ?? []).includes('run') ? [].concat(o.proof ?? []) : []
    const good = blocks.filter((b, i) => {
      if (!Array.isArray(b) || b.length !== 3 || !(b[2] instanceof Block)) { problem('block', `item ${i + 1} is not [columns, rows, block]. HTML and texts must go through a block`); return false }
      return true
    })
    // The page that answers the question of its chapter says so, and leads back to it.
    const told = asked && o.id === asked.to && chapterNow === asked.chapter
    const html = good.map(([w, h, block]) => {
      const [ws, hs] = block.sizes
      if (w < ws[0] || w > ws[1] || h < hs[0] || h > hs[1]) {
        const say = ([a, b]) => (a === b ? a : `${a} to ${b}`)
        problem('size', `${block.kind} is ${w}x${h}, allowed ${say(ws)} columns by ${say(hs)} rows`)
      }
      now = block.kind
      return `<div class="block" data-kind="${block.kind}" data-size="${w}x${h}" style="grid-area:span ${h}/span ${w}">${block.render(w, h)}</div>`
    }).join('')
    pageProof = before
    const kinds = good.map((b) => b[2].kind)
    const main = [...good].sort((a, b) => b[0] * b[1] - a[0] * a[1])[0]?.[2]
    const origins = [].concat(o.from ?? [])
    for (const name of origins) if (!ORIGINS[name]) problem('origin', `from: there is no "${name}". Use: ${Object.keys(ORIGINS).join(', ')}`)
    if (!origins.length && !kinds.some((k) => k === 'ask' || k === 'judge')) problem('origin', `say where the page comes from, for example from: ['read']. Use: ${Object.keys(ORIGINS).join(', ')}`)
    if (origins.includes('run')) proof(o.proof, 'the page')
    else if (o.proof) problem('proof', `"proof" is only for pages with from: ['run']`)
    if (kinds.includes('code') !== kinds.includes('notes')) problem('notes', 'code and notes go together on one page')
    if (kinds.includes('matrix') && !kinds.includes('key')) problem('block', 'a matrix needs its key on the same page')
    if (kinds.filter((k) => k === 'quote').length > 1) problem('quote', 'two quotes on one page. One voice of somebody else is enough')
    add({id: o.id, title, kinds, status, ...(told && {answers: chapterNow}), lead: !!o.lead, example: !!o.example, explains: [].concat(o.explains ?? []), kind: main?.kind ?? 'empty', from: origins.filter((x) => ORIGINS[x]), proof: [].concat(o.proof ?? []), ...more.record, html: `<h1>${(now = 'title', rich(title))}</h1>${o.lead ? `<div class="lead">${(now = 'lead', p(o.lead))}</div>` : ''}${o.sub || status || marks.length ? `<div class="sub">${marks.map((m) => badge(m, false)).join('')}${badge(status, false)}<span>${o.sub ? (now = 'sub', rich(o.sub)) : esc((status === 'open' && words.openSays) || (words.states?.[status ?? (marks.length === 1 ? marks[0] : '')]?.[1] ?? ''))}</span></div>` : ''}<div class="body">${html}</div>`})
    now = ''
  }
  // ---- the short version

  /** From here on the pages belong to the short document. The pages made so far can be taken over with reuse. */
  const startShort = () => {
    full = pages.splice(0)
    questions.length = 0
    used.arts.length = 0
    used.stack = null
    chapterNow = 0
    asked = null
    pending = []; texts = []; data = []
  }
  /** A page of the full document, as it is. */
  const reuse = (id) => {
    const from = full?.find((x) => x.id === id)
    if (!full) problem('short', 'reuse is only for short.mjs')
    else if (!from) problem('short', `reuse('${id}'): pages.mjs has no page with this id${versions.includes('full') ? `. Ids: ${full.map((x) => x.id).filter(Boolean).join(', ') || 'none, give the page an id'}` : ', because versions of project.json has no full'}`)
    else if (from.kind === 'opener' || from.kinds?.some((k) => k === 'ask')) problem('short', `reuse('${id}'): openers and questions belong to their chapter. Write three questions for the short document`)
    else pages.push({...from, answers: undefined, chapter: 0, number: undefined, problems: [...from.problems], reused: true})
  }

  /** "Confirmed by running" needs a recorded run: the command prove <name> -- <command> */
  const told = new Set()
  const proof = (given, what) => {
    const list = [].concat(given ?? [])
    if (!list.length) problem('proof', `${what} says "run" but names no proof. Record one: ${skill.name}.mjs prove <name> -- <command>, then write proof: '<name>'`)
    for (const name of list) {
      const run = source.proofs[name] ?? (screenOf(name)?.recorded && !screenOf(name).sketch ? {...screenOf(name), exit: 0} : undefined)
      used.proofs.add(name)
      if (!run) problem('proof', `there is no recorded run "${name}". Recorded: ${Object.keys(source.proofs).join(', ') || 'none'}`)
      else if (!run.texts && failed(name, run) && !told.has(name)) { told.add(name); problem('proof', failed(name, run)) }
      else if (run.commit !== source.commit && !(run.texts && run.commit === source.front?.commit) && !(run.commit === source.old && list.some((x) => source.proofs[x]?.commit === source.commit))) problem('proof', `the run "${name}" was made on commit ${run.commit.slice(0, 8)}, the document describes ${source.commit.slice(0, 8)}. Run it again`)
    }
  }

  // ---- blocks for ideas and lists

  /** 3-6 x 3, or wide: true for 6-12 x 2 with the icon beside the text. */
  const tile = (options) => {
    const o = take('tile', options, ['title', 'text'], ['icon', 'tone', 'small', 'wide', 'tint', 'status'])
    const open = o.icon === null
    o.icon = sign(o.icon, o.title)
    const t = tone(o.tone ?? 'accent')
    part(o.title, o.icon, t, o.text)
    record('tile', {icon: open ? 'null' : String(o.icon), title: String(o.title), tone: t})
    const flag = state(o.status, o.title, t)
    return new Block('tile', o.wide ? [[6, 12], [2, 2]] : [[3, 6], [3, 3]], () => under(o.status, () =>
      `<div class="panel tile ${o.wide ? 'wide' : ''} ${o.tint ? 'tint' : ''} t-${t}">${o.wide ? `${chip(o.icon, t)}<div class="in">${flag ? `<div class="head"><h2>${rich(o.title)}</h2>${flag}</div>` : `<h2>${rich(o.title)}</h2>`}` : `<header>${chip(o.icon, t)}<h2>${rich(o.title)}</h2>${flag}</header><div class="in">`}${p(o.text)}${o.small ? `<small>${rich(o.small)}</small>` : ''}</div></div>`))
  }

  /** items: [[icon, text, tone], ...] or [[icon, {title, text, right, status}, tone], ...]. even: rows of equal height that fill the panel. */
  const list = (items, options = {}) => {
    const {tone: t = 'accent', even} = take('list', options, [], ['tone', 'even'])
    return new Block('list', [[4, 12], [2, 6]], () => `<ul class="list ${even ? 'even' : ''}">${count('list', items, 2, 7, 'items').map(([given, item, own]) => {
      const it = typeof item === 'string' ? {text: item} : take('list item', item, ['title'], ['text', 'right', 'status'])
      const mine = tone(own ?? t), name = sign(given, it.title ?? it.text)
      part(it.title, name, mine, it.text)
      const flag = state(it.status, it.title ?? it.text, mine)
      return under(it.status, () => `<li class="t-${mine}">${even ? chip(name, mine, true) : icon(name, 28)}<div>${flag ? `<div class="head">${it.title ? `<b>${rich(it.title)}</b>` : ''}${flag}</div>` : it.title ? `<b>${rich(it.title)}</b>` : ''}${p(it.text)}</div>${it.right ? `<small>${rich(it.right)}</small>` : ''}</li>`)
    }).join('')}</ul>`)
  }

  /** A panel with a heading and a list or a text inside. Two side by side compare: before and after, safe and not safe. */
  const panel = (options, inner) => {
    const o = take('panel', options, ['title'], ['icon', 'tone', 'tint', 'status'])
    const t = tone(o.tone ?? 'accent')
    if (o.icon) part(o.title, o.icon, t)
    if (!(inner instanceof Block) || !['list', 'text'].includes(inner.kind)) problem('block', `panel "${o.title}": inside a panel goes list(...) or text(...)`)
    // The items of a list have their own marks, unless the panel has one for all of them.
    return new Block('panel', [[4, 12], [3, 6]], () => {
      const flag = state(o.status, o.title, inner?.kind === 'list' ? 'none' : t)
      // The heading is written down before what stands under it.
      const heading = bare(o.icon, o.title), body = under(o.status, () => inner instanceof Block ? inner.render() : '')
      return `<div class="panel ${o.tint ? 'tint' : ''} t-${t}"><header>${o.icon ? chip(o.icon, t) : ''}<h2>${heading}</h2>${flag}</header>${body}</div>`
    })
  }
  /** Paragraphs inside a panel. */
  const text = (...paragraphs) => new Block('text', [[0, 0], [0, 0]], () => paragraphs.map(p).join(''))

  /** Words of somebody else, letter by letter: a comment in the code, a document of the project, a saved page of the documentation.
      at: where they stand, 'File.java:31'. from: how the source is shown, if not as the place. title: what the quote answers. Nobody rewords it, and it is no claim of the document. */
  const quote = (options) => {
    const o = take('quote', options, ['text', 'at'], ['from', 'title']), said = String(o.text ?? '').replace(/\s+/g, ' ').trim(), n = said.split(' ').length
    const wrong = notQuoted(said, o.at, source)
    if (wrong) problem('quote', `quote "${said.slice(0, 40)}": ${wrong}`)
    if (n > QUOTE_WORDS) problem('quote', `quote "${said.slice(0, 40)}": ${n} words, at most ${QUOTE_WORDS}. Take the sentence that says it`)
    const [open, close] = String(project.language).startsWith('ru') ? ['«', '»'] : ['“', '”']
    return new Block('quote', [[4, 12], [2, 3]], () => (record('quote', {text: said, at: String(o.at)}),
      `<figure class="panel quote ${said.length > 110 ? 'long' : ''}">${o.title ? `<h2>${rich(o.title)}</h2>` : ''}<blockquote>${open}${esc(said)}${close}</blockquote><figcaption>${rich(o.from ?? `\`${o.at}\``)}</figcaption></figure>`))
  }

  /** One remark, 6-12 x 1. */
  const note = (name, words_, t = 'accent', status) => new Block('note', [[6, 12], [1, 1]], () => under(status, () => `<div class="note t-${tone(t)}">${icon(name, 28)}${state(status, words_, t)}<p>${rich(words_)}</p></div>`))

  // ---- blocks for data

  const cell = (c) => Array.isArray(c) ? ((c = [sign(c[0], c[1]), ...c.slice(1)]), `${part(c[1], c[0], c[2] ?? 'accent') ?? ''}<div class="with">${chip(c[0], c[2] ?? 'accent', true)}<span>${rich(c[1])}</span></div>`) : rich(c)
  const rowsOf = (block, head, rows, least, most) => count(block, rows, least, most, 'rows').filter((r, i) => {
    if (Array.isArray(r) && r.length === head.length) return true
    problem('count', `${block}: row ${i + 1} has ${r?.length ?? 0} cells, the head has ${head.length}`)
    return false
  })
  /** A cell is a text or [icon, text, tone]; the first column always has icons. widths in percent. */
  const table = (head, rows, widths) => new Block('table', [[8, 12], [3, 6]], () => {
    const good = rowsOf('table', head, rows, 3, 8)
    if (good.some((r) => !Array.isArray(r[0]))) problem('icon', 'table: every cell of the first column needs an icon: [icon, text, tone]')
    if (!Array.isArray(widths) || widths.length !== head.length || Math.abs(widths.reduce((a, b) => a + b, 0) - 100) > .5) problem('count', `table: give ${head.length} widths that make 100`)
    return `<div class="sheet"><table data-rows="${good.length}"><colgroup>${(widths ?? []).map((w) => `<col style="width:${Number(w)}%">`).join('')}</colgroup><tr>${head.map((h) => `<th>${rich(h)}</th>`).join('')}</tr>${good.map((r) => `<tr>${r.map((c, i) => `<td>${cellOf(r[0], head[i], () => cell(c))}</td>`).join('')}</tr>`).join('')}</table></div>`
  })
  /** Who does what to what. marks: {name: [icon, tone, meaning]}; a cell is a mark's name or ''. */
  const matrix = (head, rows, marks, first = 34) => new Block('matrix', [[8, 12], [4, 6]], () => (sameIcon(marks), record('marks', {head: head.map(wordsIn), rows: (rows ?? []).filter(Array.isArray).map((r) => r.map((c, i) => i ? marks[c]?.[2] ?? '' : wordsIn(c)))}),
    `<div class="sheet matrix" data-visual><table><colgroup><col style="width:${Number(first)}%">${head.slice(1).map(() => '<col>').join('')}</colgroup><tr>${head.map((h) => `<th>${rich(h)}</th>`).join('')}</tr>${rowsOf('matrix', head, rows, 3, 8).map(([name, ...cells]) => `<tr><td>${cell(name)}</td>${cells.map((c) => {
      if (c && !marks[c]) problem('options', `matrix: there is no mark "${c}". Marks: ${Object.keys(marks).join(', ')}`)
      return `<td>${marks[c] ? chip(marks[c][0], marks[c][1], true).replace('aria-hidden="true"', () => `role="img" aria-label="${attr(marks[c][2])}"`) : ''}</td>`
    }).join('')}</tr>`).join('')}</table></div>`))
  /** Colour alone must not tell two marks apart. */
  const sameIcon = (marks) => {
    const icons = Object.values(marks).map((m) => m[0])
    for (const name of new Set(icons.filter((x, i) => icons.indexOf(x) !== i))) problem('access', `matrix: two marks have the icon ${name} and differ only in colour. Give each its own icon`)
  }
  /** The meaning of the marks of a matrix, 12x1. */
  const key = (marks) => new Block('key', [[12, 12], [1, 1]], () => `<div class="note t-none"><div class="key">${Object.values(marks).map(([name, t, meaning]) => `<span>${chip(name, t, true)}${rich(meaning)}</span>`).join('')}</div></div>`)

  const counted = (block, value) => {
    const name = /\{([a-z][\w-]*)\}/i.exec(String(value))?.[1]
    if (!name) problem('counted', `${block}: the number "${value}" is typed by hand. Add a command to facts in project.json and write {its name}`)
    return name ? Number(String(source.facts[name] ?? '').replace(/[^\d.]/g, '')) : 0
  }
  /** One number, 3-4 x 2. The number comes from a fact: '{files}'. */
  const stat = (name, number, label, t = 'accent') => new Block('stat', [[3, 4], [2, 2]], () => {
    counted('stat', number)
    name = sign(name, label)
    part(label, name, tone(t))
    return `<div class="panel stat t-${tone(t)}" data-visual>${chip(name, t)}<div><strong>${rich(number)}</strong><small>${rich(label)}</small></div></div>`
  })
  /** Bars drawn to scale: [[icon, label, '{fact}', tone, text at the end], ...] */
  const bars = (title, items) => new Block('bars', [[6, 12], [3, 6]], () => {
    const values = count('bars', items, 2, 7, 'bars').map((x) => counted('bars', x[2]))
    const most = Math.max(...values, 1)
    record('bars', {items: (items ?? []).map((x, i) => ({value: values[i], tone: x[3] ?? 'accent'})), total: (facts(String(title ?? '')).match(/\d[\d\s\u00a0\u202f.,]*/g) ?? []).map((n) => Number(n.replace(/\D/g, '')))})
    for (const x of items ?? []) part(x[1], sign(x[0], x[1]), x[3] ?? 'accent')
    return `<div class="panel" data-visual><h2>${rich(title)}</h2><div class="bars" style="flex:1">${items.map(([name, label, number, t = 'accent', end], i) =>
      `<div class="with">${chip(sign(name, label), t, true)}<span>${rich(label)}</span></div><i class="t-${tone(t)}" style="width:${values[i] / most * 100}%"></i><small>${rich(end ?? number)}</small>`).join('')}</div></div>`
  })

  // ---- blocks for order and connections

  const wires = new Set()
  const head = (t) => (wires.add(t), `marker-end="url(#to-${t})"`)
  const arrowHeads = () => `<svg aria-hidden="true" width="0" height="0" style="position:absolute"><defs>${[...wires].map((t) =>
    `<marker id="to-${t}" class="t-${t}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="9" markerHeight="9" markerUnits="userSpaceOnUse" orient="auto"><path d="M1 1L9 5L1 9z" fill="var(--tone)"/></marker>`).join('')}</defs></svg>`

  /** Which one to take, as questions from top to bottom, 12x6: [{ask, icon, tone, title, text, small}, ...], three or four.
      "yes" to a question leads to the choice beside it, "no" to the next question. The last one has no question: it is what is left. */
  const fork = (items) => new Block('fork', [[12, 12], [5, 6]], () => {
    const own = count('fork', items, 3, 4, 'choices').map((x) => take('choice', x, ['title', 'text'], ['ask', 'icon', 'tone', 'small']))
    own.forEach((o, i) => { if (!o.ask === (i < own.length - 1)) problem('options', i < own.length - 1 ? `fork: the choice "${o.title}" has no question. Only the last one stands without` : `fork: the last choice "${o.title}" is what is left, so it has no question`) })
    record('fork', {choices: own.map((o) => String(o.title))})
    return `<div class="fork t-none" data-visual style="--n:${own.length}">${own.map((o, i) => {
      const t = tone(o.tone ?? 'none'), name = sign(o.icon, o.title)
      part(o.title, name, t, o.text)
      return `<div class="q ${o.ask ? '' : 'rest'}">${icon(o.ask ? 'question' : 'arrow-bend-up-left', 28)}<p>${o.ask ? rich(o.ask) : esc(words.otherwise)}</p>${o.ask ? `<i>${esc(words.no)}</i>` : ''}</div><div class="go">${o.ask ? `<i>${esc(words.yes)}</i>` : ''}${icon('arrow-right', 28)}</div><div class="panel t-${t}">${chip(name, t, true)}<div><h2>${bare(name, o.title)}</h2>${p(o.text)}${o.small ? `<small>${rich(o.small)}</small>` : ''}</div></div>`
    }).join('')}</div>`
  })

  /** What happens one after another, 12x3: [{icon, tone, when, title, text}, ...] */
  const steps = (items) => new Block('steps', [[12, 12], [3, 3]], () => (record('steps', {steps: Array.isArray(items) ? items : []}), `<ol class="steps" data-visual>${count('steps', items, 3, 5, 'steps').map((given, i) => {
    const s = take('step', given, ['title', 'text'], ['icon', 'tone', 'when'])
    s.icon = sign(s.icon, s.title)
    part(s.title, s.icon, tone(s.tone ?? 'accent'), s.text)
    return `<li class="panel t-${tone(s.tone ?? 'accent')}"><header>${chip(s.icon, s.tone)}${s.when ? `<small>${rich(s.when)}</small>` : ''}<h2>${rich(s.title)}</h2></header><div class="in">${p(s.text)}</div>${i < items.length - 1 ? `<span class="next">${icon('arrow-right', 20)}</span>` : ''}</li>`
  }).join('')}</ol>`))

  /** The arrows in words, for people who listen to the page: Anna → Website: pay the cart. */
  const arrows = (edges, title) => attr((edges ?? []).map((e) => `${title(e.from) ?? e.from} → ${title(e.to) ?? e.to}${e.text ? `: ${facts(String(e.text)).replace(/[`*]/g, '')}` : ''}`).join('; '))

  /** Who talks to whom. Nodes stand on the page grid: {id, at: [column, row], size: [3, 1], icon, tone, title, text, main, file}, counted from 0.
      file: where the node is in the code. An arrow between two files is compared with the code.
      Leave a free column or row between connected nodes. edges: {from, to, text, tone, back, shift, down}.
      An arrow to another row and column leaves sideways; down: true makes it leave from the top or bottom instead. */
  const map = (nodes, edges) => new Block('map', [[6, 12], [2, 6]], (w, h) => {
    const box = {}
    const good = count('map', nodes, 2, 12, 'nodes').map((given) => {
      const n = take(`map node "${given?.title}"`, given, ['id', 'at', 'icon', 'title'], ['size', 'tone', 'text', 'main', 'file'])
      const [c, r] = n.at ?? [0, 0], [nw, nh] = n.size ?? [3, 1]
      if (![c, r, nw, nh].every(Number.isInteger) || c < 0 || r < 0 || c + nw > w || r + nh > h) problem('map', `map: "${n.title}" at ${c},${r} size ${nw}x${nh} does not fit into ${w}x${h} whole modules`)
      if (box[n.id]) problem('map', `map: two nodes have the id "${n.id}"`)
      box[n.id] = boxAt([c, r], [nw, nh])
      return n
    })
    const joined = new Set()
    const lines = count('map', edges, 1, 14, 'arrows').flatMap((given) => {
      const e = take('map arrow', given, ['from', 'to'], ['text', 'tone', 'back', 'shift', 'down'])
      const a = box[e.from], b = box[e.to], t = tone(e.tone ?? 'none')
      if (!a || !b) { problem('map', `map: an arrow goes to "${a ? e.to : e.from}", there is no such node`); return [] }
      joined.add(e.from).add(e.to)
      const [from, to] = [e.from, e.to].map((id) => good.find((n) => n.id === id)), at = (n) => n.file ?? claims.fileOf(String(n.title).replace(/`/g, ''))
      claims.call({from: from.title, to: to.title, fromFile: at(from), toFile: at(to), label: e.text, back: e.back})
      const way = route(a, b, e)
      if (!way) { problem('map', `map: "${e.from}" and "${e.to}" need the same row, the same column or separate columns${e.shift ? `, and shift: ${e.shift} must not move the arrow past the edge of a box` : ''}`); return [] }
      const {d, points, lx, ly, mode} = way
      return [{d, t, points, from: from.title, to: to.title, back: e.back, text: e.text, lx, ly, mode}]
    })
    record('map', {nodes: good.map((n) => ({title: n.title, tone: n.tone})), lines})
    for (const n of good) if (n.id && !joined.has(n.id)) problem('map', `map: no arrow touches "${n.title}"`)
    return `<div class="map" data-visual><svg class="e" role="img" aria-label="${arrows(edges, (id) => (nodes ?? []).find((n) => n.id === id)?.title)}" width="100%" height="100%">${lines.map((l) => `<path class="wire t-${l.t} ${l.back ? 'back' : ''}" d="${l.d}" ${head(l.t)}/>`).join('')}</svg>${good.map((n) => {
      const b = box[n.id], t = tone(n.tone ?? 'none')
      part(n.title, n.icon, t)
      return `<div class="node t-${t} ${n.main ? 'main' : ''}" style="left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px">${chip(n.icon, t)}<div><b>${bare(n.icon, n.title)}</b>${n.text ? `<small>${rich(n.text)}</small>` : ''}</div></div>`
    }).join('')}${lines.filter((l) => l.text).map((l) => `<div class="on" style="left:${l.lx}px;top:${l.ly}px;${l.mode === 'middle' ? 'transform:translateX(-50%)' : ''}">${onArrow(l.text)}</div>`).join('')}</div>`
  })

  /** Order of calls, time runs down. people: [[id, title, icon, tone, file]]; a call like '`save`: the order' is looked up in the file of the caller; calls: [[from, to, text, 'back' | 'event' | '', tone]]: back is the answer to an earlier call, event is a notification nobody waits for */
  const sequence = (people, calls) => new Block('sequence', [[8, 12], [5, 6]], (columns, rows) => {
    count('sequence', people, 2, 6, 'columns')
    record('sequence', {people: (people ?? []).map((x) => x[0]), calls: calls ?? []})
    count('sequence', calls, 3, rows === 6 ? 10 : 8, 'calls')
    const w = columns * COL - GAP, h = rows * ROW - GAP, cellW = (w + GAP) / people.length, step = Math.floor((h - 96) / calls.length / 4) * 4
    const x = Object.fromEntries(people.map(([id], i) => [id, i * cellW + (cellW - GAP) / 2]))
    let lines = people.map(([id]) => `<path class="life" d="M${x[id]} 72V${h}"/>`).join(''), labels = ''
    calls.forEach(([from, to, words_, back, t = 'none'], i) => {
      if (!(from in x) || !(to in x) || from === to) return problem('map', `sequence: call ${i + 1} goes from "${from}" to "${to}". Columns: ${Object.keys(x).join(', ')}`)
      const [a, b] = [from, to].map((id) => people.find((x) => x[0] === id))
      claims.call({from: a[1], to: b[1], fromFile: a[4], toFile: b[4], label: words_, back})
      if (!words_) problem('access', `sequence: call ${i + 1} has no words, so only its colour says what it is`)
      const y = 96 + 4 * Math.round((step * i + step / 2) / 4), dir = x[to] > x[from] ? 1 : -1
      lines += `<path class="wire t-${tone(t)} ${back ? 'back' : ''}" d="M${x[from]} ${y}H${x[to] - 5 * dir}" ${head(t)}/>`
      labels += `<div class="on" style="left:${Math.min(x[from], x[to]) + cellW / 2}px;top:${y - 4}px;transform:translate(-50%, -100%)">${onArrow(words_)}</div>`
    })
    return `<div class="seq" data-visual><svg class="e" role="img" aria-label="${arrows((calls ?? []).map(([from, to, text]) => ({from, to, text})), (id) => (people ?? []).find((x) => x[0] === id)?.[1])}" width="${w}" height="${h}">${lines}</svg>${people.map(([, title, name, t = 'none'], i) =>
      `<div class="who ${people.length > 3 ? 'many ' : ''}t-${tone(t)}" style="left:${i * cellW}px;width:${cellW - GAP}px">${icon(name, people.length > 3 ? 20 : 28)}<b>${bare(name, title)}</b></div>`).join('')}${labels}</div>`
  })

  // ---- the files of the module

  const rootOf = () => folders(source.scope.filter((f) => !TEST.test(f))).root
  /** Where a file stands, from the folder of the module. */
  const placeOf = (file) => { const root = rootOf(), f = String(file); return root && f.startsWith(root + '/') ? f.slice(root.length + 1) : f }
  /** The tree of the module, 12 x 6. notes: {folder: what it holds}, '' is the folder of the module itself. Files come by themselves. */
  const tree = (notes) => new Block('tree', [[12, 12], [6, 6]], () => {
    const {all, root} = folders(source.scope.filter((f) => !TEST.test(f)))
    for (const dir of Object.keys(all)) if ((dir || all[''].length) && String(notes?.[dir] ?? '').trim().split(/\s+/).length < 2) problem('tree', `tree: say in two to six words what the folder "${dir || root || '.'}" holds: notes: {'${dir}': '...'}`)
    for (const dir of Object.keys(notes ?? {})) if (!(dir in all)) problem('tree', `tree: there is no folder "${dir}" in the module. Folders: ${Object.keys(all).map((d) => `'${d}'`).join(', ')}`)
    return `<div class="panel tree t-none" data-visual>\u0005${JSON.stringify(Object.fromEntries(Object.entries(notes ?? {}).filter(([d]) => d in all).map(([d, t]) => [d, rich(t)])))}\u0005</div>`
  })
  /** Draws the trees when all pages are known: the files this document talks about are the ones it shows. */
  const growTrees = (found) => {
    const start = {}, named = new Set(), code = new Set()
    for (const p of pages) {
      for (const d of p.data ?? []) if (d.kind === 'start') Object.assign(start, d.files)
      for (const t of p.texts ?? []) for (const [, name] of t.text.matchAll(/`([\w$-]+)(?:\.\w+)?(?:#\w+)?`/g)) named.add(name)
      for (const d of p.data ?? []) if (d.kind === 'file') { code.add(d.file); named.add(path.basename(d.file).replace(/\.[^.]+$/, '')) }
    }
    for (const p of pages) p.html = p.html?.replace(/\u0005([\s\S]*?)\u0005/, (_, json) => {
      const notes = JSON.parse(json), {root, rows, lost, unnamed} = treeRows({files: source.scope.filter((f) => !TEST.test(f)), start, named, code})
      if (lost.length) p.problems.push({id: 'tree', text: `tree: ${lost.length} folders do not fit: ${lost.join(', ')}. Split the module into several documents`})
      if (unnamed.length) p.problems.push({id: 'tree', text: `tree: there is no room for ${unnamed.map(placeOf).join(', ')}, and the document shows its code or tells to read it first. Explain fewer files, or split the module into several documents`})
      const files = (r) => r.more ? ` · ${esc(String((r.shown ? words.moreFiles : words.allFiles) ?? '{n}').replace('{n}', r.more))}` : ''
      const draw = (r) => {
        const pad = `style="padding-left:${r.depth * 24}px"`
        if (r.kind === 'rest') return `<li class="rest" ${pad}><i></i><span>${esc(String(words.moreFiles ?? '{n}').replace('{n}', r.count))}</span></li>`
        if (r.kind === 'folder') return `<li class="folder" ${pad}>${icon('folder-open', 20)}<code>${esc(r.name || root.split('/').at(-1) || path.basename(repoName(project)))}/</code><span>${r.again ? '…' : (notes[r.dir] ?? '') + files(r)}</span></li>`
        return `<li class="file ${r.tone ? `start t-${r.tone}` : r.named ? 'named' : ''}" ${pad}>${icon('file-code', 20)}<code>${esc(r.name)}</code></li>`
      }
      const tests = found.tests.length ? folders(found.tests.map((t) => t.file)).root : ''
      const short = tests.length > 56 ? tests.split('/').slice(0, 3).join('/') + '/…/' + tests.split('/').at(-1) : tests
      const cols = columns(rows)
      if (tests) cols.at(-1).push(null)
      return `<header><code>${esc(root || path.basename(repoName(project)))}</code>${Object.keys(start).length ? `<span class="mark start">${esc(words.startHere ?? '')}</span>` : ''}<span class="mark named">${esc(words.namedHere ?? '')}</span></header><div class="${rows.length < 12 ? 'roomy' : ''}">${cols.map((c) => `<ul>${c.map((r) => r ? draw(r) : `<li class="folder tests">${icon('test-tube', 20)}<code>${esc(short)}/</code></li>`).join('')}</ul>`).join('')}</div>`
    })
  }

  /** Any other diagram: an SVG file from the work folder, drawn for the exact size of its block.
      If it shows classes, calls lists its arrows: [['OrderService', 'StripeClient'], ...]. They are compared with the code. */
  const drawing = (file, alt, options = {}) => new Block('drawing', [[6, 12], [3, 6]], () => {
    const {calls} = take('drawing', options, [], ['calls'])
    if (String(alt ?? '').trim().length < 20) problem('access', 'drawing: say in words what it shows, in a sentence')
    const svg = art(file), own = [...svg.matchAll(/<text\b[^>]*>([\s\S]*?)<\/text>/g)].map((m) => m[1].replace(/<[^>]+>/g, '').trim())
    own.map((t) => claims.isFile(t) ? `\`${t}\`` : t).forEach((t) => texts.push({raw: t, text: t}))
    const drawn = svg.match(/marker-end=/g)?.length ?? 0
    if (own.filter(claims.isFile).length > 1 && drawn && calls?.length !== drawn) problem('claim', `drawing: ${file} has ${drawn} arrows between classes. List them all in calls: [['From', 'To'], ...]`)
    for (const [a, b] of calls ?? []) {
      for (const n of [a, b]) if (!own.includes(n)) problem('claim', `drawing: calls names "${n}", the picture does not show it`)
      claims.call({from: a, to: b, fromFile: claims.fileOf(a) ?? a, toFile: claims.fileOf(b) ?? b})
    }
    return `<div class="drawing" data-visual role="img" aria-label="${attr(alt)}">${svg}</div>`
  })

  // ---- blocks for code and screens

  const Prism = require('prismjs')
  const load = require('prismjs/components/index.js')
  load.silent = true
  const kinds = {keyword: 'key', boolean: 'number', number: 'number', string: 'string', 'template-string': 'string', 'class-name': 'type', annotation: 'type', builtin: 'type', function: 'call', property: 'call', comment: 'comment'}
  const paint = (tokens, kind) => [].concat(tokens).map((t) => typeof t === 'string'
    ? (kind ? t.split('\n').map((l) => l && `<span class="k-${kind}">${esc(l)}</span>`).join('\n') : esc(t))
    : paint(t.content, kinds[t.type] ?? kind)).join('')
  const listing = ({caption, about, lang, rows, marks = {}, t, extra = ''}) => {
    load([lang])
    const seen = new Set()
    const painted = paint(Prism.tokenize(rows.map((r) => r.text).join('\n'), Prism.languages[lang] ?? {})).split('\n')
    return `<figure role="group" class="code t-${t}" data-visual>${about ? '<figcaption class="says"><div>' : '<figcaption>'}${icon('file-code', 20)}${about ? `<b>${caption}</b>` : `<span>${caption}</span>`}<span>${extra || esc(lang === 'text' ? '' : lang)}</span>${about ? `</div>${about}` : ''}</figcaption><pre>${painted.map((l, i) => {
      const {n, text: raw} = rows[i], mark = marks[n], first = mark && !seen.has(mark)
      seen.add(mark)
      const indent = raw.match(/^ */)[0].length
      return `<div class="${mark ? 'lit' : ''}" ${first ? `data-mark="${mark}"` : ''}><em>${n ?? ''}</em><i>${first ? `<span class="dot">${mark}</span>` : ''}</i><code style="--indent:${indent + 4}ch">${l || ' '}</code></div>`
    }).join('')}</pre></figure>`
  }
  /** Code of the project. The lines are read from the file, never typed: lines: ['31-36', '40'] with a mark where something is left out.
      marks: {line number in the file: number of the note}. Lines that fit: 4 in 2 rows, 8 in 3, 12 in 4, 16 in 5, 20 in 6. */
  const code = (options) => {
    const o = take('code', options, ['file', 'lines', 'marks'], ['tone', 'lang'])
    return new Block('code', [[6, 12], [2, 6]], () => {
      const all = source.read(String(o.file))
      if (!all) { problem('file', `there is no file ${o.file} in the project. Close: ${nearest(path.basename(String(o.file)), source.files.map((f) => path.basename(f)))}`); return '' }
      const rows = []
      let last = 0
      for (const part of [].concat(o.lines ?? [])) {
        const [a, b = a] = String(part).split('-').map(Number)
        if (!(a > last) || !(b >= a) || b > all.length) { problem('lines', `code: lines "${part}" of ${path.basename(o.file)} are wrong. The file has ${all.length} lines, parts go from top to bottom`); continue }
        if (rows.length) rows.push({text: '…', cut: true})
        for (let n = a; n <= b; n++) rows.push({n, text: all[n - 1].replace(/\t/g, '    ').trimEnd()})
        last = b
      }
      if (!rows.length) return ''
      const indent = Math.min(...rows.filter((r) => r.text.trim() && !r.cut).map((r) => r.text.match(/^ */)[0].length), 99)
      rows.forEach((r) => { r.text = r.cut ? ' '.repeat(2) + '…' : r.text.slice(indent) })
      for (const n of Object.keys(o.marks ?? {})) if (!rows.some((r) => r.n === Number(n))) problem('lines', `code: line ${n} has a note but is not on the page`)
      rows.forEach((r) => r.n && used.lines.add(String(r.n)))
      record('file', {file: String(o.file), lines: o.lines, marks: o.marks})
      const name = placeOf(o.file), ext = /^(Container|Docker)file$/.test(name.split('/').pop()) ? 'dockerfile' : name.split('.').pop().toLowerCase()
      const url = project.web ? `${project.web.replace(/\/$/, '')}/${source.commit}/${o.file}#L${rows[0]?.n}` : ''
      return listing({caption: url ? `<a href="${esc(url)}"><code>${esc(name)}</code></a>` : `<code>${esc(name)}</code>`, lang: o.lang ?? LANGUAGES[ext] ?? 'clike', rows, marks: o.marks, t: tone(o.tone ?? 'accent')})
    }, {})
  }
  /** What a recorded run or a recorded screen shows, as text. */
  const outputOf = (name) => { const run = source.proofs[name], seen = run ? null : screenOf(name); return run ? run.output : seen?.answer ? JSON.stringify(seen.answer.body) : '' }
  /** Code that is not in a file: a request, an answer, a command, a query. Commands say themselves whether they were run.
      On a page that was confirmed by running, the data is compared with the runs of the page, or with proof of its own.
      about: who sends it to whom and when, or where it is kept and what one row of it means.
      given: true is for what goes in, like the body of a request: it is not a result. */
  const example = (options) => {
    const o = take('example', options, ['title', 'lang', 'text'], ['about', 'proof', 'tone', 'given'])
    return new Block('example', [[4, 12], [2, 6]], () => {
      const body = String(o.text ?? '').replace(/^\n+|\s+$/g, '')
      source.checkExample(o.lang, body, problem)
      record('example', {title: String(o.title), lang: o.lang, text: body})
      let extra = ''
      if (['bash', 'sh', 'shell'].includes(o.lang)) {
        if (o.proof) {
          proof(o.proof, 'the command')
          const flat = (s) => s.replace(/\\\n/g, ' ').replace(/["'\s]+/g, ' ').trim()
          const run = source.proofs[o.proof]
          if (run && !flat(run.command).includes(flat(body))) problem('proof', `the run "${o.proof}" recorded another command: ${run.command}`)
        }
        extra = esc(o.proof ? words.run : words.unchecked)
      } else if (!o.given) {
        const runs = [].concat(o.proof ?? pageProof)
        if (o.proof) proof(o.proof, `the example "${o.title}"`)
        const outputs = runs.map(outputOf).filter(Boolean)
        if (runs.length) {
          const lost = unrecorded(body, o.lang, outputs), more = o.lang === 'json' ? silentlyCut(body, outputs) : []
          if (lost.length) problem('proof', `the example "${o.title}" shows ${lost.slice(0, 3).join(', ')}, but the run ${runs.map((n) => `"${n}"`).join(', ')} does not. Copy the values from the record, name the run they come from as proof of the example, or write given: true if it is what goes in and not a result`)
          else if (more.length) problem('proof', `the example "${o.title}" leaves out ${more.slice(0, 3).join(', ')} of the recorded answer and does not say so. Put … where something is left out`)
        }
      }
      return listing({caption: rich(o.title), about: o.about ? ((now = 'about'), p(o.about)) : '', lang: o.lang === 'sh' || o.lang === 'shell' ? 'bash' : o.lang, rows: body.split('\n').map((l, i) => ({n: i + 1, text: l})), t: tone(o.tone ?? 'accent'), extra})
    })
  }
  /** The notes of the code on the same page, one for every mark. Each one moves next to its line. [[title, text], ...] */
  const notes = (items, t = 'accent') => new Block('notes', [[4, 6], [3, 6]], () => `<ol class="notes t-${tone(t)}">${count('notes', items, 2, 5, 'notes').map(([title, words_, status], i) => under(status, () => `<li data-note="${i + 1}"><span class="dot">${i + 1}</span>${status ? `<div class="head"><h2>${rich(title)}</h2>${state(status, title)}</div>` : `<h2>${rich(title)}</h2>`}${p(words_)}</li>`)).join('')}</ol>`)

  const methods = {GET: 'accent', POST: 'good', PUT: 'warn', PATCH: 'warn', DELETE: 'bad'}
  /** The headline of an endpoint page, 12x1. */
  const endpoint = (method, route, words_) => new Block('endpoint', [[12, 12], [1, 1]], () => {
    if (!methods[method]) problem('options', `endpoint: there is no method "${method}"`)
    rich('`' + route + '`')
    return `<div data-visual class="endpoint t-${methods[method] ?? 'none'}"><span class="method">${esc(method)}</span><span><code>${esc(route)}</code></span><span>${rich(words_)}</span></div>`
  })

  /** A real screenshot. crop: [left, top, width, height] in % of the picture. dots: [[x, y], ...] in % of the block get numbers 1, 2, 3. */
  const shot = (file, alt, caption, options = {}) => {
    const {crop = [0, 0, 100, 100], dots = []} = take('shot', options, [], ['crop', 'dots'])
    return new Block('shot', [[4, 12], [3, 6]], () => {
      if (!fs.existsSync(path.join(work, String(file)))) problem('file', `no picture ${file}`)
      if (String(alt ?? '').trim().length < 20) problem('access', 'shot: say in words what it shows, in a sentence')
      return `<figure role="group" class="shot t-accent" data-visual><div><img src="../${esc(file)}" alt="${attr(alt)}" data-crop="${JSON.stringify(crop)}" style="object-view-box:inset(${crop[1]}% ${100 - crop[0] - crop[2]}% ${100 - crop[1] - crop[3]}% ${crop[0]}%)">${dots.map(([x, y], i) => `<span class="dot" style="left:${Number(x)}%;top:${Number(y)}%">${i + 1}</span>`).join('')}</div>${caption ? `<small>${rich(caption)}</small>` : ''}</figure>`
    })
  }

  // ---- what the user sees

  const screens = {}
  /** A record of the command screen. */
  const screenOf = (name) => screens[name] ??= readScreen(work, name)
  const screen = (name, what) => {
    const s = screenOf(name)
    if (!s) { problem('file', `${what}: there is no screens/${name}.png. Record it: ${skill.name}.mjs screen ${name} <url of the running app> --select '<the component>'`); return null }
    if (s.sketch && what !== 'sketch') problem('proof', `${what}: "${name}" is a sketch of a screen that is not built, so it shows nothing that exists.${skill.sketch ? ` Only the "after" of beforeAfter may show it, as sketch: '${name}'` : ' Record the running app'}`)
    if (!s.sketch && what === 'sketch') problem('proof', `beforeAfter: "${name}" was recorded from the running app, so it is no sketch. Give it as screen: '${name}'`)
    if (!s.recorded && !(name in (project.notRecorded ?? {}))) problem('proof', `${what}: the picture "${name}" was not recorded, so nobody can check it. Record it with ${skill.name}.mjs screen, or explain in notRecorded of project.json why that is impossible`)
    if (s.recorded && s.changed?.length && what === 'screenData') problem('proof', `${what}: "${name}" was recorded with changes that are not committed: ${s.changed[0]}. Record it on the code of the commit`)
    const mail = s.texts.map((t) => t.text).join(' ').match(/[\w.+-]+@(?!(?:[\w-]+\.)*(?:example\.(?:com|org|net)|[\w-]+\.(?:test|example))\b)[\w-]+(?:\.[\w-]+)+/)
    if (mail) problem('secret', `${what}: the picture "${name}" shows the address ${mail[0]}. Record it with made-up data`)
    record('screen', {text: s.texts.map((t) => t.text).join(' ')})
    return s
  }
  /** The place of a mark: a text of the screen, or [left, top, width, height] in % when it is not a text. */
  const spotOf = (s, wanted, at, what) => {
    if (at) {
      if (Array.isArray(at) && at.length === 4 && at.every((n) => n >= 0 && n <= 100)) return [at[0] * s.width / 100, at[1] * s.height / 100, at[2] * s.width / 100, at[3] * s.height / 100]
      problem('options', `${what}: at is [left, top, width, height] in % of the picture`)
      return null
    }
    const hit = findText(s, wanted)
    if (typeof hit === 'string') { problem('screen', `${what}: ${hit}${s.recorded ? '' : '. Give at: [left, top, width, height] in % of the picture'}`); return null }
    return hit.box
  }
  /** The frame with a picture in it, as large as it fits. Returns the way from the picture to the block. */
  const view = (s, alt, caption, w, h, what) => {
    const room = [w - 2 - 32, h - 2 - 47 - 32], k = Math.min(1.5, room[0] / s.width, room[1] / s.height)
    const pw = Math.round(s.width * k), ph = Math.round(s.height * k), x = Math.round((w - 2 - pw) / 2), y = 48 + Math.round((h - 50 - ph) / 2)
    if (k < .7) problem('screen', `${what}: the picture "${s.name}" is ${Math.round(s.width)}x${Math.round(s.height)} and would be shown at ${Math.round(k * 100)}%, too small to read. Record a smaller part with --select, at most ${Math.floor(room[0] / .7)}x${Math.floor(room[1] / .7)}`)
    if (String(alt ?? '').trim().length < 20) problem('access', `${what}: say in alt what the picture "${s.name}" shows, in a sentence`)
    return {
      place: ([l, t, pw_, ph_]) => [x + 1 + l * k, y + t * k, pw_ * k, ph_ * k], edge: x + 1 + pw,
      html: (inner = '', style = '') => `<figure role="group" class="view" data-visual style="width:${w}px;height:${h}px;${style}"><figcaption>${icon('browser', 20)}<span>${caption}</span></figcaption><div class="pic${s.sketch ? ' sketch' : ''}" style="left:${x}px;top:${y - 1}px;width:${pw}px;height:${ph}px"><img src="../${s.file}" alt="${attr(alt)}" data-crop="[0,0,100,100]">${s.sketch ? `<b>${esc(words.sketch ?? 'Sketch, not built')}</b>` : ''}</div>${inner}</figure>`,
    }
  }
  const frame = ([x, y, w, h], n) => `<i class="spot" data-link="${n}" style="left:${(x - 5).toFixed(1)}px;top:${(y - 4).toFixed(1)}px;width:${(w + 10).toFixed(1)}px;height:${(h + 8).toFixed(1)}px"></i>`

  /** One look of a component with numbers on it. marks: [text of the screen or [left, top, width, height] in %, number] */
  const look = (name, alt, caption, marks = [], sketch = false) => new Block('look', [[4, 6], [3, 6]], (c, r) => {
    const s = screen(name, sketch ? 'sketch' : 'beforeAfter')
    if (!s) return ''
    const W = c * COL - GAP, H = r * ROW - GAP, v = view(s, alt, esc(caption), W, H, 'beforeAfter')
    const texts = s.texts.map((t) => v.place(t.box))
    return v.html(marks.map(([wanted, n]) => {
      const box = spotOf(s, wanted, Array.isArray(wanted) && wanted, `beforeAfter, change ${n}`)
      if (!box) return ''
      const [x, y, w, h] = v.place(box), mid = y + h / 2
      // The number stands beside the text, where nothing else is.
      const free = [[x + w + 20, mid], [x - 20, mid], [x + w / 2, y - 20], [x + w / 2, y + h + 20]].find(([a, b]) => a > 14 && a < W - 14 && b > 62 && b < H - 14 && !texts.some(([l, t, tw, th]) => a + 13 > l && a - 13 < l + tw && b + 13 > t && b - 13 < t + th))
      if (!free) problem('screen', `beforeAfter, change ${n}: there is no free place for the number beside "${wanted}". Mark a neighbouring text, or give at`)
      const [a, b] = free ?? [x + w + 20, mid]
      return `${frame([x, y, w, h], n)}<span class="dot" style="left:${Math.round(a - 11)}px;top:${Math.round((b - 11) / 4) * 4}px">${n}</span>`
    }).join(''))
  })

  /** The screen on the left, the answer on the right, and an arrow from every field to the place where the user sees it. */
  const binding = (d) => new Block('binding', [[12, 12], [5, 5]], (c, r) => {
    record('binding', {method: d.method, route: d.route})
    const s = screen(d.screen, 'screenData')
    if (!s) return ''
    const W = c * COL - GAP, H = r * ROW - GAP, half = 640, start = W - half, links = count('screenData', d.links, 1, 6, 'links').map((l) => take('screenData link', l, ['field'], ['shows', 'at', 'how']))
    const got = s.answer
    if (got && (got.method !== d.method || !new RegExp(`${String(d.route).replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{[^}]*\}|:[A-Za-z_]\w*/g, '[^/]+')}/?$`).test(got.route))) problem('claim', `screenData: the page says ${d.method} ${d.route}, but "${d.screen}" was recorded with ${got.method} ${got.route}`)
    if (!got && !d.answer) problem('options', `screenData: "${d.screen}" was recorded without an answer. Record it again with --data '${d.method} ${d.route}', or give answer as text`)
    const how = links.map((l, i) => [i + 1, l]).filter(([, l]) => l.how), most = Math.floor((H - 74 - (how.length ? 16 + how.length * 48 : 0)) / 24)
    const text = d.answer ? String(d.answer).replace(/^\n+|\s+$/g, '') : got ? writeAnswer(got.body, links.map((l) => l.field), most, 54) : '{}'
    let body = got?.body
    source.checkExample('json', withoutGaps(text), problem)
    if (d.answer) {
      let typed = null
      try { typed = JSON.parse(withoutGaps(text).replace(/^\s*…\s*$/gm, '').replace(/,(\s*[}\]])/g, '$1')) } catch { /* checkExample has said it */ }
      if (body) for (const l of links) if (typed && JSON.stringify(valueAt(typed, l.field)) !== JSON.stringify(valueAt(body, l.field))) problem('example', `screenData: \`${l.field}\` is ${JSON.stringify(valueAt(typed, l.field))} on the page, the recorded answer has ${JSON.stringify(valueAt(body, l.field))}. Leave answer out and the recorded one is taken`)
      body ??= typed
    }
    const rows = text.split('\n').map((l, i) => ({n: i + 1, text: l})), lines = linesOf(text), marks = {}
    for (const row of rows) if (row.text.length > 54) problem('example', `screenData: line ${row.n} of the answer has ${row.text.length} characters, 54 fit beside the screen`)
    if (rows.length > most) problem('example', `screenData: the answer takes ${rows.length} lines, ${most} fit. Link fewer fields, or fields from the start of a list${how.length ? ', or explain fewer of them in how' : ''}`)
    const home = d.component ? [source, source.front].filter(Boolean).flatMap((x) => x.files.filter((f) => f === d.component || f.endsWith('/' + d.component)).map((f) => ({file: f, text: x.text(f) ?? ''}))) : []
    if (d.component && home.length !== 1) problem('file', `screenData: ${home.length ? `${home.length} files are called ${d.component}, give more of the path` : `there is no file ${d.component} in the project${source.front ? ' or its frontend' : '. If the screens are in another repository, set frontend in project.json'}`}`)
    if (!d.component && !got) problem('options', 'screenData: name the file of the component, or record the screen together with its answer (--data)')
    const v = view(s, d.alt, home[0] ? `${esc(words.onScreen)}: <code>${esc(path.basename(home[0].file))}</code>` : esc(words.onScreen), half, H, 'screenData')
    const texts = s.texts.map((t) => v.place(t.box)), taken = [], said = []
    const drawn = links.map((l, i) => {
      const n = i + 1, what = `screenData, \`${l.field}\``, value = valueAt(body, l.field), row = lines[l.field]
      if (value === undefined || row === undefined) { problem('example', `${what}: the answer has no such field. Fields: ${Object.keys(lines).filter(Boolean).slice(0, 20).join(', ')}`); return null }
      if (marks[row + 1]) { problem('options', `${what}: this line of the answer has an arrow already`); return null }
      marks[row + 1] = n
      const key = l.field.match(/[A-Za-z_$][\w$]*(?=[^A-Za-z_$]*$)/)?.[0] ?? l.field, camel = key.replace(/_([a-z])/g, (_, x) => x.toUpperCase())
      if (home.length === 1 && ![key, camel].some((k) => new RegExp(`(?<![\\w$])${k.replace(/\$/g, '\\$&')}(?![\\w$])`).test(home[0].text))) problem('claim', `${what}: ${home[0].file} never uses ${key}. Name the file that draws it`)
      let wanted = l.shows
      if (!wanted && !l.at) {
        const hit = s.texts.filter((t) => shows(t.text, value)).sort((a, b) => a.box[2] * a.box[3] - b.box[2] * b.box[3])[0]
        if (!hit) { problem('screen', `${what}: the screen does not show ${JSON.stringify(value)}. Say in shows which text comes from it, and in how what the component does with it`); return null }
        wanted = hit.text
      }
      if (!l.how && (l.at || !shows(wanted, value))) problem('screen', `${what} is ${JSON.stringify(value)}, the user sees ${l.at ? 'something that is not this text' : `"${wanted}"`}. Say in how what the component does with it`)
      const place = spotOf(s, wanted, l.at, what)
      if (!place) return null
      said.push(`${l.field} → ${wanted ?? l.how}`)
      return {n, box: v.place(place), wanted, what, from: 72 + 24 * row}
    }).filter(Boolean)
    // The spots on the right get the straight arrows, the ones behind them go around.
    for (const l of [...drawn].sort((p, q) => q.box[0] + q.box[2] - p.box[0] - p.box[2])) {
      l.way = lead(l.box, [...texts, ...drawn.filter((o) => o !== l).map(({box: [x, y, w, h]}) => [x - 6, y - 6, w + 12, h + 12])], taken, {right: v.edge, height: H})
      if (l.way) taken.push(l.way)
      else problem('screen', `${l.what}: no arrow gets to "${l.wanted}" without crossing other texts. Record a smaller part of the screen, or point at a place on its right with at`)
    }
    // Between the halves the arrows may cross, so each has its number at both ends.
    const good = drawn.filter((l) => l.way), ports = spread(good.map((l) => l.way.y), 24, 62, H - 14), port = half + 20
    good.forEach((l, i) => {
      const {way, from, n} = l, y = ports[i], bend = v.edge + 2
      const curve = `M${start} ${from}C${start - 44} ${from} ${port + 54} ${y} ${port + 10} ${y}`
      const line = `M${port - 10} ${y}C${port - 18} ${y} ${bend + 8} ${way.y} ${bend} ${way.y}${way.edge === undefined ? `H${way.from}` : `H${way.from + 6}Q${way.from} ${way.y} ${way.from} ${way.y + (way.edge < way.y ? -6 : 6)}V${way.edge}`}`
      l.wires = `<g class="link" data-link="${n}"><path class="wire t-accent" d="${curve}"/><path class="halo" d="${line}"/><path class="wire t-accent" d="${line}" ${head('accent')}/></g>`
      l.port = `<span class="dot t-accent port" data-link="${n}" style="left:${port - 10}px;top:${y - 10}px">${n}</span>`
    })
    const caption = `${esc(words.answer)}${d.status ?? got?.status ? ` ${esc(d.status ?? got.status)}` : ''}`
    return `<div class="linked">${v.html(good.map((l) => frame(l.box, l.n)).join(''))}<div class="data">${listing({caption, lang: 'json', rows, marks, t: 'accent'})}${how.length ? `<ol class="how">${how.map(([n, l]) => `<li><span class="dot t-accent">${n}</span><p>${rich(l.how)}</p></li>`).join('')}</ol>` : ''}</div><svg class="e" role="img" aria-label="${attr(said.join('; '))}" width="${W}" height="${H}">${good.map((l) => l.wires).join('')}</svg>${good.map((l) => l.port).join('')}</div>`
  })

  // ---- technologies

  const KINDS = ['tool', 'library', 'standard', 'approach']
  /** One technology with its logo and a link, 3-6 x 2-3 or 12 x 2. kind: tool, library, standard, approach.
      The name must be in logos of project.json. Only an approach takes an icon, or a name explained in noLogo.
      what: what it is. here: what this code does with it. seen: a piece of the code that shows it, see claims.mjs.
      version: as the build file writes it. added: true if the pull request brought it. */
  const tech = (options) => {
    const o = take('tech', options, ['name', 'kind', 'what', 'here', 'url', 'seen'], ['icon', 'version', 'added'])
    if (!KINDS.includes(o.kind)) problem('options', `tech "${o.name}": there is no kind "${o.kind}". Use: ${KINDS.join(', ')}`)
    if (!/^https:\/\/[^\s/]+\.[^\s/]+/.test(String(o.url))) problem('link', `tech "${o.name}": url must be the https:// address of its own site or of the standard`)
    else used.web.set(o.url, o.name)
    const branded = o.name in logos, excuse = project.noLogo?.[o.name]
    if (branded && o.icon) problem('logo', `tech "${o.name}" has a logo in project.json, remove its icon`)
    if (!branded && o.kind !== 'approach' && !excuse) problem('logo', `tech "${o.name}" has no logo. Add it to logos in project.json: its name in simple-icons, or an official file like logos/name.svg. If it has none at all, give the reason in noLogo and an icon`)
    if (branded && excuse) problem('logo', `project.json: noLogo["${o.name}"] is not needed, it has a logo`)
    if (o.version && !source.has(String(o.version))) problem('claim', `tech "${o.name}": the version ${o.version} is nowhere in the project`)
    claims.seen(o.seen, `tech "${o.name}"`)
    const short = String(o.here ?? '').trim().split(/\s+/).length
    if (short < 3) problem('text', `tech "${o.name}": say in here what this code does with it, in a sentence`)
    return new Block('tech', [[3, 12], [2, 3]], (w, h) => {
      const name = branded ? 'logo:' + o.name : o.icon
      return `<div class="panel tech ${h > 2 ? 'tall' : w > 6 ? 'line' : ''} t-none">${chip(name, 'none', h < 3 && w < 7)}<div class="in"><header><h2><a href="${attr(o.url)}">${esc(o.name)}</a></h2>${o.version ? `<small>${esc(o.version)}</small>` : ''}<span class="from ${o.added ? 'fresh' : ''}">${esc(o.added ? words.added : words[o.kind] ?? '')}</span></header>${p(o.what)}<p class="here">${rich(o.here ?? '')}</p></div></div>`
    })
  }

  // ---- assessment and questions

  const grades = {good: ['check-circle', 'good'], better: ['wrench', 'warn'], change: ['warning', 'bad']}
  const origin = (name) => `<span class="from">${icon(ORIGINS[name], 20)}${esc(words[name])}</span>`
  /** One finding, 4x3, six on a page. grade: good, better, change. from: run, read, doc, plan, idea.
      grade change needs evidence: a proof, or at: 'File.java#method', 'File.java:31', 'https://...' */
  const judge = (options) => {
    const o = take('judge', options, ['grade', 'title', 'text', 'todo', 'from'], ['proof', 'at'])
    if (!grades[o.grade]) problem('options', `judge: there is no grade "${o.grade}". Use: ${Object.keys(grades).join(', ')}`)
    if (!ORIGINS[o.from]) problem('origin', `judge: there is no origin "${o.from}". Use: ${Object.keys(ORIGINS).join(', ')}`)
    if (o.from === 'run') proof(o.proof, `"${o.title}"`)
    record('judged', {title: String(o.title), from: o.from, at: o.at, proof: o.proof})
    if (o.at) claims.evidence(o.at, `"${o.title}"`)
    else if (o.grade === 'change' && o.from !== 'run') problem('claim', `"${o.title}" says something should change but shows no evidence. Add at: 'File.java#method', 'File.java:31' or 'https://...', or prove it with a run`)
    const [name, t] = grades[o.grade] ?? grades.good
    // The verdict stands on the page, so whoever gets only the texts has to know it too.
    return new Block('judge', [[4, 4], [3, 3]], () => under(grades[o.grade] && o.grade !== 'good' ? `verdict: ${words[o.grade]}` : null, () =>
      `<div class="panel judge t-${t}"><header><span class="tag t-${t}">${icon(name, 20)}${esc(words[o.grade] ?? '')}</span>${origin(ORIGINS[o.from] ? o.from : 'read')}</header><h2>${rich(o.title)}</h2>${p(o.text)}<div class="do">${icon('arrow-right', 28)}<p>${rich(o.todo)}</p></div></div>`))
  }
  /** One question to the reader, 12x2, three on a page. answer: [short, why]. Numbers and the pages with answers appear by themselves. */
  const ask = (options) => {
    const o = take('ask', options, ['icon', 'question', 'hint', 'answer'])
    if (!Array.isArray(o.answer) || o.answer.length !== 2) problem('options', 'ask: answer is [short answer, why]')
    // A hint that is a link to a page says nothing new.
    const to = String(o.hint).match(/^\[[^\]]+\]\(#([\w-]+)\)$/)?.[1]
    return new Block('ask', [[12, 12], [2, 2]], () => {
      record('ask', {to, hint: to && String(o.hint).replace(/^\[([^\]]+)\].*$/, '$1')})
      const number = `${chapterNow ? chapterNow + '.' : ''}${questions.filter((q) => q.chapter === chapterNow).length + 1}`
      questions.push({chapter: chapterNow, number, question: String(o.question), icon: o.icon, answer: o.answer ?? ['', ''], html: quiet(() => withLogos(`<b>${rich(o.answer?.[0] ?? '')}</b><span>${rich(o.answer?.[1] ?? '')}</span>`))})
      return `<div class="panel ask t-accent">${chip(o.icon)}<strong>${number}</strong><p>${rich(o.question)}</p><div><small>${to ? quiet(() => rich(o.hint)) : rich(o.hint)}</small><small><a href="#answers${chapterNow || ''}">${esc(words.answer)} ${number}</a></small></div></div>`
    })
  }
  /** Two chapters on a page. */
  const answerPages = () => {
    const openers = pages.filter((x) => x.kind === 'opener' && questions.some((q) => q.chapter === x.chapter))
    if (full && questions.length) {
      page(words.answers, {id: 'answers', lead: words.leads?.answers, from: ['read'], example: questions.some((q) => q.example)}, ...questions.map((q) => [12, 2, tile({icon: q.icon, title: `${q.number}. ${q.answer[0]}`, text: q.answer[1], wide: true})]))
      Object.assign(pages.at(-1), {from: [], kind: 'answers', asked: questions.map((q) => [q.number, q.question])})
    }
    chapterNow = 0
    for (let i = 0; i < openers.length; i += 2) {
      const pair = openers.slice(i, i + 2)
      const title = words.answers + (openers.length > 2 ? `: ${pair.map((x) => x.chapter).join(', ')}` : '')
      page(title, {id: 'answers' + pair[0].chapter, lead: words.leads?.answers, from: ['read']}, ...pair.map((x) => [pair.length === 1 ? 12 : 6, 6, panel({icon: x.icon, title: x.title},
        list(questions.filter((q) => q.chapter === x.chapter).map((q) => [q.icon, {title: `${q.number} ${q.answer[0]}`, text: q.answer[1]}]), {even: true}))]))
      pages.at(-1).from = []
      pages.at(-1).kind = 'answers'
      pages.at(-1).asked = questions.filter((q) => pair.some((x) => x.chapter === q.chapter)).map((q) => [q.number, q.question])
      pages.at(-1).alias = pair.slice(1).map((x) => 'answers' + x.chapter)
    }
  }

  const blocks = {cover, chapter, page, reuse, tree, tile, list, panel, text, note, quote, fork, table, matrix, key, stat, bars, steps, map, sequence, drawing, code, example, notes, endpoint, shot, tech, judge, ask}
  return {
    blocks: {...blocks, ...[makePatterns, ...(skill.patterns ? [skill.patterns] : [])].reduce((all, make) => ({...all, ...make({blocks: {...blocks, ...all}, words, project, take, count, problem, pages, claims, used, record, sign, source, look, binding, screenOf})}), {})},
    work, pages, questions, used, icon, origin, withLogos, arrowHeads, answerPages, growTrees, startShort, claims, left: () => pending,
  }
}
