// The blocks a page is built from. A page is a list of [columns, rows, block] that fills the 12 x 6 grid.
import fs from 'node:fs'
import {createRequire} from 'node:module'

const require = createRequire(import.meta.url)
export const project = JSON.parse(fs.readFileSync('project.json', 'utf8'))
const {words, logos} = project
export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

// ---- icons, logos, text

const files = {}
/** icon('envelope') is a Phosphor icon, icon('logo:Stripe') a brand from project.json. */
export const icon = (name, size = 24, weight = 'regular') => {
  if (name.startsWith('logo:')) {
    const brand = require('simple-icons')['si' + logos[name.slice(5)].replace(/^./, (c) => c.toUpperCase())]
    return `<svg class="i" width="${size}" height="${size}" viewBox="0 0 24 24"><path fill="#${brand.hex}" d="${brand.path}"/></svg>`
  }
  const file = `node_modules/@phosphor-icons/core/assets/${weight}/${name}${weight === 'regular' ? '' : '-' + weight}.svg`
  if (!files[file]) {
    if (!fs.existsSync(file)) throw new Error(`There is no icon "${name}". Look in node_modules/@phosphor-icons/core/assets/regular`)
    files[file] = fs.readFileSync(file, 'utf8').replace(/<\/?svg[^>]*>/g, '')
  }
  return `<svg class="i" width="${size}" height="${size}" viewBox="0 0 256 256" fill="currentColor">${files[file]}</svg>`
}
export const chip = (name, tone = 'accent', small = false) => `<div class="chip ${small ? 's' : ''} t-${tone}">${icon(name, small ? 24 : 32)}</div>`

const names = Object.keys(logos)
const brands = names.length ? new RegExp(`(?<![\\w./@-])(${names.join('|')})(?![\\w/-])`, 'g') : null
/** `code`, **bold**, [text](https://...), [text](#id of a page), [text](#ch4). Brands get their logo once per page. */
export const rich = (s) => String(s).split(/(`[^`]+`)/).map((part) => part[0] === '`' && part.length > 2
  ? `<code>${esc(part.slice(1, -1))}</code>`
  : (brands ? esc(part).replace(brands, '\u0001$1\u0002') : esc(part))
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>')).join('')
/** A title next to an icon that already is a logo. */
const bare = (name, title) => name.startsWith('logo:') ? esc(title) : rich(title)
export const withLogos = (html) => {
  const seen = new Set()
  return html.replace(/\u0001(.*?)\u0002/g, (_, name) => seen.has(name) ? name : (seen.add(name), `<span class="brand">${icon('logo:' + name, 20)}${name}</span>`))
}
const p = (s) => (s ? `<p>${rich(s)}</p>` : '')

// ---- pages

export const pages = []
let chapterNow = 0
const add = (page) => pages.push({chapter: chapterNow, ...page})

export const cover = ({title, text, small, art, logo}) => add({
  kind: 'cover', title, html: `<div class="words">${logo ? `<img class="logo" src="../${logo}" alt="">` : ''}<h1>${rich(title)}</h1>${p(text)}<small>${rich(small)}</small></div><div class="art">${fs.readFileSync(art, 'utf8')}</div>`})

/** goals: [[icon, text], ...] */
export const chapter = (number, title, {icon: sign, text, goals, art}) => {
  chapterNow = number
  add({kind: 'opener', id: 'ch' + number, title, icon: sign, html: `<div class="words"><h1>${rich(title)}</h1>${p(text)}<h2>${words.goals}</h2>${list(goals)}</div><div class="art">${fs.readFileSync(art, 'utf8')}</div>`})
}
/** The pages after the last chapter: answers and other reference pages. */
export const appendix = () => { chapterNow = 0 }

/** page('Title that states the thought', {kind, sub, from: ['run'], id}, [8, 6, block], [4, 3, block], ...) */
export const page = (title, options, ...blocks) => add({
  ...options, title, modules: blocks.reduce((sum, [w, h]) => sum + w * h, 0),
  html: `<h1>${rich(title)}</h1>${options.sub ? `<div class="sub">${rich(options.sub)}</div>` : ''}<div class="body">${blocks.map(([w, h, html]) =>
    `<div class="block" data-size="${w}x${h}" style="grid-area:span ${h}/span ${w}">${html}</div>`).join('')}</div>`})

// ---- blocks for ideas and lists

/** 4x3 (icon above) or 6x2 and wider (icon beside). */
export const tile = ({icon: name, tone = 'accent', title, text, small, wide, tint}) =>
  `<div class="panel tile ${wide ? 'wide' : ''} ${tint ? 'tint' : ''} t-${tone}">${chip(name, tone)}<div class="in"><h2>${rich(title)}</h2>${p(text)}${small ? `<small>${rich(small)}</small>` : ''}</div></div>`

/** items: [[icon, text, tone], ...] or [[icon, {title, text, right}, tone], ...]. even: rows of equal height that fill the panel. */
export const list = (items, {tone = 'accent', even} = {}) => `<ul class="list ${even ? 'even' : ''}">${items.map(([name, item, own]) => {
  const it = typeof item === 'string' ? {text: item} : item
  return `<li class="t-${own ?? tone}">${even ? chip(name, own ?? tone, true) : icon(name, 28)}<div>${it.title ? `<b>${rich(it.title)}</b>` : ''}${p(it.text)}</div>${it.right ? `<small>${rich(it.right)}</small>` : ''}</li>`
}).join('')}</ul>`

/** A panel with a heading and anything inside. Two side by side compare: before and after, safe and not safe. */
export const panel = ({icon: name, tone = 'accent', title, tint}, inner) =>
  `<div class="panel ${tint ? 'tint' : ''} t-${tone}">${title ? `<header>${name ? chip(name, tone) : ''}<h2>${rich(title)}</h2></header>` : ''}${inner}</div>`

/** One remark, 12x1. */
export const note = (name, text, tone = 'accent') => `<div class="note t-${tone}">${icon(name, 28)}<p>${rich(text)}</p></div>`

// ---- blocks for data

const cell = (c) => Array.isArray(c) ? `<div class="with">${chip(c[0], c[2] ?? 'accent', true)}<span>${rich(c[1])}</span></div>` : rich(c)
/** A cell is a text or [icon, text, tone]. widths in percent. */
export const table = (head, rows, widths) =>
  `<div class="sheet"><table data-rows="${rows.length}"><colgroup>${widths.map((w) => `<col style="width:${w}%">`).join('')}</colgroup><tr>${head.map((h) => `<th>${rich(h)}</th>`).join('')}</tr>${rows.map((r) => `<tr>${r.map((c) => `<td>${cell(c)}</td>`).join('')}</tr>`).join('')}</table></div>`

/** Who does what to what. marks: {name: [icon, tone, meaning]}; a cell is a mark's name or ''. */
export const matrix = (head, rows, marks, first = 34) =>
  `<div class="sheet matrix" data-visual><table><colgroup><col style="width:${first}%">${head.slice(1).map(() => '<col>').join('')}</colgroup><tr>${head.map((h) => `<th>${rich(h)}</th>`).join('')}</tr>${rows.map(([name, ...cells]) => `<tr><td>${cell(name)}</td>${cells.map((c) => `<td>${c ? chip(marks[c][0], marks[c][1], true) : ''}</td>`).join('')}</tr>`).join('')}</table></div>`
/** The meaning of the marks of a matrix, 12x1. */
export const key = (marks) => `<div class="note t-none"><div class="key">${Object.values(marks).map(([name, tone, meaning]) => `<span>${chip(name, tone, true)}${rich(meaning)}</span>`).join('')}</div></div>`

/** One number, 3x2 or 4x2. */
export const stat = (name, number, text, tone = 'accent') => `<div class="panel stat t-${tone}" data-visual>${chip(name, tone)}<div><strong>${rich(number)}</strong><small>${rich(text)}</small></div></div>`

/** Bars drawn to scale: [[icon, label, number, tone, note], ...] */
export const bars = (title, items) => {
  const most = Math.max(...items.map((x) => x[2]))
  return `<div class="panel" data-visual><h2>${rich(title)}</h2><div class="bars" style="flex:1">${items.map(([name, label, number, tone = 'accent', text]) =>
    `<div class="with">${chip(name, tone, true)}<span>${rich(label)}</span></div><i class="t-${tone}" style="width:${number / most * 100}%"></i><small>${rich(text ?? number)}</small>`).join('')}</div></div>`
}

// ---- blocks for order and connections

const wires = new Set()
const head = (tone) => (wires.add(tone), `marker-end="url(#to-${tone})"`)
export const arrowHeads = () => `<svg width="0" height="0" style="position:absolute"><defs>${[...wires].map((t) =>
  `<marker id="to-${t}" class="t-${t}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="9" markerHeight="9" markerUnits="userSpaceOnUse" orient="auto"><path d="M1 1L9 5L1 9z" fill="var(--tone)"/></marker>`).join('')}</defs></svg>`

/** What happens one after another: 3 to 5 steps, 12x3. [{icon, tone, when, title, text}, ...] */
export const steps = (items) => `<ol class="steps" data-visual>${items.map((s, i) =>
  `<li class="panel t-${s.tone ?? 'accent'}"><header>${chip(s.icon, s.tone)}<small>${rich(s.when ?? '')}</small></header><div class="in"><h2>${rich(s.title)}</h2>${p(s.text)}</div>${i < items.length - 1 ? `<span class="next">${icon('arrow-right', 20)}</span>` : ''}</li>`).join('')}</ol>`

const X = (col) => col * 118
const Y = (row) => row * 96
/** Who talks to whom. Nodes stand on the same grid: {id, at: [column, row], size: [3, 1], icon, tone, title, text, main}, counted from 0.
    Leave at least one free column or row between connected nodes. edges: {from, to, text, tone, back, shift}. */
export const map = (nodes, edges) => {
  const box = Object.fromEntries(nodes.map((n) => {
    const [w, h] = n.size ?? [3, 1]
    return [n.id, {x: X(n.at[0]), y: Y(n.at[1]), w: w * 118 - 24, h: h * 96 - 24}]
  }))
  const lines = edges.map((e) => {
    const a = box[e.from], b = box[e.to], s = e.shift ?? 0, tone = e.tone ?? 'none'
    if (!a || !b) throw new Error(`map: no node "${a ? e.to : e.from}"`)
    const [ax, ay, bx, by] = [a.x + a.w / 2, a.y + a.h / 2, b.x + b.w / 2, b.y + b.h / 2]
    let d, lx, ly, mode = 'middle'
    const beside = a.x + a.w <= b.x || b.x + b.w <= a.x
    const right = bx > ax, down = by > ay
    if (Math.abs(ay - by) < 1) {
      const x1 = right ? a.x + a.w : a.x, x2 = right ? b.x - 6 : b.x + b.w + 6
      d = `M${x1} ${ay + s}H${x2}`; lx = (x1 + x2) / 2; ly = ay + s - 28
    } else if (Math.abs(ax - bx) < 1) {
      const y1 = down ? a.y + a.h : a.y, y2 = down ? b.y - 6 : b.y + b.h + 6
      d = `M${ax + s} ${y1}V${y2}`; lx = ax + s + 8; ly = (y1 + y2) / 2 - 12; mode = 'start'
    } else if (beside) {
      const x1 = right ? a.x + a.w : a.x, y2 = down ? b.y - 6 : b.y + b.h + 6, r = down ? 8 : -8, q = right ? 8 : -8
      d = `M${x1} ${ay}H${bx + s - q}q${q} 0 ${q} ${r}V${y2}`; lx = (x1 + bx + s) / 2; ly = ay - 28
    } else throw new Error(`map: ${e.from} and ${e.to} need the same row, the same column or separate columns`)
    return {d, tone, back: e.back, text: e.text, lx, ly, mode}
  })
  return `<div class="map" data-visual><svg class="e" width="100%" height="100%">${lines.map((l) => `<path class="wire t-${l.tone} ${l.back ? 'back' : ''}" d="${l.d}" ${head(l.tone)}/>`).join('')}</svg>${nodes.map((n) => {
    const b = box[n.id], tone = n.tone ?? 'none'
    return `<div class="node t-${tone} ${n.main ? 'main' : ''}" style="left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px">${chip(n.icon, tone)}<div><b>${bare(n.icon, n.title)}</b><small>${rich(n.text ?? '')}</small></div></div>`
  }).join('')}${lines.filter((l) => l.text).map((l) => `<div class="on" style="left:${l.lx}px;top:${l.ly}px;${l.mode === 'middle' ? 'transform:translateX(-50%)' : ''}">${rich(l.text)}</div>`).join('')}</div>`
}

/** Order of calls, time runs down. people: [[id, title, icon, tone]]; calls: [[from, to, text, 'back' | '', tone]]. columns, rows: the size of the block. */
export const sequence = (columns, rows, people, calls) => {
  const w = columns * 118 - 24, h = rows * 96 - 24, cellW = (w + 24) / people.length, step = Math.floor((h - 72 - 24) / calls.length / 4) * 4
  const x = Object.fromEntries(people.map(([id], i) => [id, i * cellW + (cellW - 24) / 2]))
  let lines = people.map(([id]) => `<path class="life" d="M${x[id]} 72V${h}"/>`).join(''), texts = ''
  calls.forEach(([from, to, text, back, tone = 'none'], i) => {
    const y = 72 + 24 + 4 * Math.round((step * i + step / 2) / 4), dir = x[to] > x[from] ? 1 : -1
    lines += `<path class="wire t-${tone} ${back ? 'back' : ''}" d="M${x[from]} ${y}H${x[to] - 5 * dir}" ${head(tone)}/>`
    texts += `<div class="on" style="left:${Math.min(x[from], x[to]) + cellW / 2}px;top:${y - 28}px;transform:translateX(-50%)">${rich(text)}</div>`
  })
  return `<div class="seq" data-visual><svg class="e" width="${w}" height="${h}">${lines}</svg>${people.map(([, title, name, tone = 'none'], i) =>
    `<div class="who t-${tone}" style="left:${i * cellW}px;width:${cellW - 24}px">${icon(name, 28)}<b>${bare(name, title)}</b></div>`).join('')}${texts}</div>`
}

// ---- blocks for code and screens

const Prism = require('prismjs')
const load = require('prismjs/components/index.js')
load.silent = true
const kinds = {keyword: 'key', boolean: 'number', number: 'number', string: 'string', 'template-string': 'string', 'class-name': 'type', annotation: 'type', builtin: 'type', function: 'call', property: 'call', comment: 'comment'}
const paint = (tokens, kind) => [].concat(tokens).map((t) => typeof t === 'string'
  ? (kind ? t.split('\n').map((l) => l && `<span class="k-${kind}">${esc(l)}</span>`).join('\n') : esc(t))
  : paint(t.content, kinds[t.type] ?? kind)).join('')
export const codes = []
/** marks: {line number: note number}. from: number of the first line in the file. A line with only a comment and "…" marks a cut. Lines that fit: 4 in 2 rows, 8 in 3, 12 in 4, 16 in 5, 20 in 6. */
export const code = ({file, lang, text, marks = {}, from = 1, tone = 'accent', link = true}) => {
  load([lang])
  const source = text.replace(/^\n+|\s+$/g, '')
  codes.push({file, text: source})
  const seen = new Set()
  const where = link && project.code ? `<a href="${project.code}/${file}#L${from}"><code>${esc(file)}</code></a>` : `<code>${esc(file)}</code>`
  return `<figure class="code t-${tone}" data-visual><figcaption>${icon('file-code', 20)}<span>${where}</span><span>${esc(lang)}</span></figcaption><pre>${paint(Prism.tokenize(source, Prism.languages[lang])).split('\n').map((l, i) => {
    const n = from + i, mark = marks[n], first = mark && !seen.has(mark)
    seen.add(mark)
    return `<div class="${mark ? 'lit' : ''}" ${first ? `data-mark="${mark}"` : ''}><em>${n}</em><i>${first ? `<span class="dot">${mark}</span>` : ''}</i><code>${l || ' '}</code></div>`
  }).join('')}</pre></figure>`
}
/** The notes of the code block on the same page. Each one moves next to its line. [[title, text], ...] */
export const notes = (items, tone = 'accent') => `<ol class="notes t-${tone}">${items.map(([title, text], i) => `<li data-note="${i + 1}"><span class="dot">${i + 1}</span><h2>${rich(title)}</h2>${p(text)}</li>`).join('')}</ol>`

const methods = {GET: 'accent', POST: 'good', PUT: 'warn', PATCH: 'warn', DELETE: 'bad'}
/** The headline of an endpoint page, 12x1. */
export const endpoint = (method, path, text) => `<div class="endpoint t-${methods[method] ?? 'none'}"><span class="method">${method}</span><span><code>${esc(path)}</code></span><span>${rich(text)}</span></div>`

/** A real screenshot. crop: [left, top, width, height] in % of the picture. dots: [[x, y], ...] in % of the block get numbers 1, 2, 3. */
export const shot = (file, alt, caption, {crop = [0, 0, 100, 100], dots = []} = {}) =>
  `<figure class="shot t-accent" data-visual><div><img src="../${file}" alt="${esc(alt)}" data-crop="${JSON.stringify(crop)}" style="object-view-box:inset(${crop[1]}% ${100 - crop[0] - crop[2]}% ${100 - crop[1] - crop[3]}% ${crop[0]}%)">${dots.map(([x, y], i) => `<span class="dot" style="left:${x}%;top:${y}%">${i + 1}</span>`).join('')}</div>${caption ? `<small>${rich(caption)}</small>` : ''}</figure>`

// ---- assessment and questions

const grades = {good: ['check-circle', 'good'], better: ['wrench', 'warn'], change: ['warning', 'bad']}
const origins = {run: 'flask', read: 'code', doc: 'file-text', plan: 'flag', idea: 'lightbulb'}
export const origin = (name) => `<span class="from">${icon(origins[name], 20)}${words[name]}</span>`
/** One finding, 4x3. Six on a page: good, could be better, should change. from: run, read, doc, plan, idea */
export const judge = (grade, title, text, todo, from) => {
  const [name, tone] = grades[grade]
  return `<div class="panel judge t-${tone}"><header><span class="tag t-${tone}">${icon(name, 20)}${words[grade]}</span>${origin(from)}</header><h2>${rich(title)}</h2>${p(text)}<div class="do">${icon('arrow-right', 28)}${p(todo)}</div></div>`
}
/** One question to the reader, 12x2, three on a page. */
export const ask = (number, name, question, hint, answers) =>
  `<div class="panel ask t-accent">${chip(name)}<strong>${number}</strong><p>${rich(question)}</p><div><small>${rich(hint)}</small><small>${rich(answers)}</small></div></div>`
