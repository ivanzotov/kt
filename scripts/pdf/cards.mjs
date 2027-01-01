// The document as answers to questions. A card is a small JSON file: one thought, what the reader needs to know about it.
// The skill says which card comes next, checks it at once and draws its page: the blocks, sizes, icons and the order are decided here.
// Nothing is locked. A page that somebody changed in pages.mjs stays as it is, and pages of one's own may stand between the others.
import fs from 'node:fs'
import path from 'node:path'
import {readSource} from './facts.mjs'
import {ICONS, nearest} from './kit.mjs'
import {iconsFor} from './signs.mjs'
import {skill} from './skill.mjs'
import {survey} from './survey.mjs'
import {SEGMENT, sumOf, withWords} from './voice.mjs'

const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'))

// ---- what a field holds

/** A sentence or two. It ends with a period, the skill adds a missing one. */
export const say = (max, what, more = {}) => ({type: 'say', max, what, ...more})
/** A heading or a label, without a period. */
export const label = (max, what, more = {}) => ({type: 'label', max, what, ...more})
/** Data or a command: taken letter by letter. lines and wide: what fits on the page. */
export const raw = (what, more = {}) => ({type: 'raw', what, ...more})
export const pick = (options, what, more = {}) => ({type: 'pick', options, what, ...more})
export const yes = (what) => ({type: 'yes', what, optional: true})
export const many = (least, most, of, what = '', more = {}) => ({type: 'many', least, most, of, what, ...more})
export const group = (fields, what = '', more = {}) => ({type: 'group', fields, what, ...more})
/** {name: text} for names the skill has found by itself, such as the folders of the module. */
export const each = (names, of, what) => ({type: 'each', names, of, what})

/** How long a text is for the reader: without the signs of code type and links. */
export const seenLength = (s) => String(s).replace(/\]\([^)]*\)/g, '').replace(/[`*[]/g, '').length
const empty = (x) => x === undefined || x === null || x === '' || Array.isArray(x) && !x.length

/** Checks a card against its fields and tidies it: spaces, a missing period, a period too many. Returns {value, problems}. */
export function fit(field, value, at = '') {
  const problems = [], wrong = (text) => { problems.push(`${at || 'the card'}: ${text}`) }
  const inner = (f, x, where) => { const done = fit(f, x, where); problems.push(...done.problems); return done.value }
  if (empty(value)) { if (!field.optional) wrong(`is empty. ${field.what}`); return {value, problems} }
  if (field.type === 'group') {
    if (typeof value !== 'object' || Array.isArray(value)) { wrong(`must be {${Object.keys(field.fields).join(', ')}}`); return {value, problems} }
    const out = {}
    for (const k of Object.keys(value)) if (!(k in field.fields)) wrong(`there is no field "${k}". Fields: ${Object.keys(field.fields).join(', ')}`)
    for (const [k, f] of Object.entries(field.fields)) { const x = inner(f, value[k], at ? `${at}.${k}` : k); if (x !== undefined) out[k] = x }
    return {value: out, problems}
  }
  if (field.type === 'each') {
    if (typeof value !== 'object' || Array.isArray(value)) { wrong('must be {name: text}'); return {value, problems} }
    // Another card may have named a file since, so a name too many is dropped.
    return {value: Object.fromEntries(field.names.map((k) => [k, inner(field.of, value[k], `${at}["${k}"]`)])), problems}
  }
  if (field.type === 'many') {
    if (!Array.isArray(value)) { wrong('must be a list'); return {value, problems} }
    if (value.length < field.least || value.length > field.most) wrong(`${value.length} items, ${field.least === field.most ? field.least : `${field.least} to ${field.most}`} are needed`)
    return {value: value.map((x, i) => inner(field.of, x, `${at}[${i + 1}]`)), problems}
  }
  if (field.type === 'yes') { if (typeof value !== 'boolean') wrong('must be true or false'); return {value, problems} }
  if (typeof value === 'number') value = String(value)
  if (typeof value !== 'string') { wrong('must be a text'); return {value, problems} }
  if (field.type === 'pick') { if (!field.options.includes(value)) wrong(`"${value}" is not possible. Use: ${field.options.join(', ')}`); return {value, problems} }
  if (field.type === 'raw') {
    const text = value.replace(/^\n+|\s+$/g, ''), rows = text.split('\n')
    if (field.lines && rows.length > field.lines) wrong(`${rows.length} lines, at most ${field.lines} fit. Leave out what the reader does not need and write … in its place`)
    const long = field.wide && rows.find((r) => r.length > field.wide)
    if (long) wrong(`a line of ${long.length} characters, at most ${field.wide} fit: "${long.slice(0, 40)}". Break it or shorten it with …`)
    return {value: text, problems}
  }
  let text = value.replace(/\s+/g, ' ').trim()
  if (field.type === 'label') text = text.replace(/(?<![.…])\.$/, '')
  else if (!/[.!?…:]["»”’)]*$/.test(text)) text += '.'
  if (field.max && seenLength(text) > field.max) wrong(`${seenLength(text)} characters, at most ${field.max} fit. Say less, or say it in another field: "${text.slice(0, 50)}"`)
  if (field.least && seenLength(text) < field.least) wrong(`${seenLength(text)} characters say too little. ${field.what}`)
  return {value: text, problems}
}

const blankOf = (f) => f.type === 'group' ? Object.fromEntries(Object.entries(f.fields).map(([k, x]) => [k, blankOf(x)]))
  : f.type === 'many' ? Array.from({length: Math.max(1, f.least)}, () => blankOf(f.of)) : f.type === 'each' ? Object.fromEntries(f.names.map((n) => [n, ''])) : f.type === 'yes' ? false : ''
/** Left as the skill made it? A list with empty items only counts as empty. */
const untouched = (x) => empty(x) || x === false || (typeof x === 'object' && Object.values(x).every(untouched))
/** A part of a card that may be left out and has only empty fields is no answer. */
const prune = (f, x) => {
  if (f.type === 'group' && x && typeof x === 'object' && !Array.isArray(x)) return f.optional && untouched(x) ? undefined : Object.fromEntries(Object.entries(x).map(([k, y]) => [k, f.fields[k] ? prune(f.fields[k], y) : y]))
  if (f.type === 'many' && Array.isArray(x)) return f.optional && untouched(x) ? undefined : x.filter((y) => !untouched(y)).map((y) => prune(f.of, y))
  return x
}

/** The fields in words, one line each. */
function told(f, name = '', depth = 0) {
  const pad = '  '.repeat(depth), may = f.optional ? ' (may stay empty)' : ''
  if (f.type === 'group') return [...(name ? [`${pad}${name}${may}: ${f.what || 'an object'}`] : []), ...Object.entries(f.fields).flatMap(([k, x]) => told(x, k, depth + (name ? 1 : 0)))]
  if (f.type === 'many') return [`${pad}${name}${may}: a list of ${f.least === f.most ? f.least : `${f.least} to ${f.most}`}. ${f.what}`, ...(f.of.type === 'group' ? Object.entries(f.of.fields).flatMap(([k, x]) => told(x, k, depth + 1)) : told(f.of, 'each', depth + 1))]
  const size = {say: `at most ${f.max} characters`, label: `at most ${f.max} characters`, raw: [f.lines && `at most ${f.lines} lines`, f.wide && `${f.wide} characters wide`].filter(Boolean).join(', '), pick: (f.options ?? []).join(' | '), yes: 'true or false', each: 'a text for every name'}[f.type]
  return [`${pad}${name}${may}: ${f.what}${size ? ` [${size}]` : ''}`]
}

// ---- the cards of a folder

const folderOf = (work) => path.join(work, 'cards')
/** Does this folder work with cards? Not when somebody has written pages.mjs without them. */
export const hasCards = (work) => {
  if (!skill.cards || !fs.existsSync(folderOf(work))) return false
  const pages = ['pages.mjs', 'short.mjs'].map((f) => [path.join(work, f), path.join(skill.template, f)]).filter(([f]) => fs.existsSync(f))
  return pages.every(([f, model]) => { const text = fs.readFileSync(f, 'utf8'); return text === fs.readFileSync(model, 'utf8') || /^\/\/ \[[\w-]+\]/m.test(text) })
}
const fileOf = (work, id) => path.join(folderOf(work), id + '.json')

/** Reads every card there is. {id: value}; a card that is no JSON is reported. */
function readCards(work) {
  const cards = {}, broken = {}
  for (const f of fs.readdirSync(folderOf(work)).filter((x) => x.endsWith('.json'))) try { cards[f.slice(0, -5)] = readJson(path.join(folderOf(work), f)) } catch (e) { broken[f.slice(0, -5)] = e.message }
  return {cards, broken}
}

/** All cards in their order, each {id, form, state: 'empty' | 'wrong' | 'good', value, problems}. A plan card decides how many of a kind follow. */
/** Sentences of the example that were left in a card. */
function borrowed(value, example) {
  const all = (x) => typeof x === 'string' ? (x.trim().split(/\s+/).length > 4 ? [x.trim()] : []) : x && typeof x === 'object' ? Object.entries(x).flatMap(([k, y]) => k === 'command' ? [] : all(y)) : []
  const taken = new Set(all(example ?? {}))
  return all(value).filter((x) => taken.has(x)).slice(0, 3).map((x) => `"${x.slice(0, 50)}" is the text of the example from another project. Write what is true here`)
}
export function cardsOf(work, ctx) {
  const {cards, broken} = readCards(work), good = {}, list = []
  for (const {id, form, n} of skill.cards({...ctx, work, cards})) {
    // open: a card before this one is not ready, so a page it speaks of may still come.
    const own = {...ctx, work, cards, good, n, id, open: list.some((c) => c.state !== 'good')}
    const fields = group({...(form.plain ? {} : {lead: LEAD}), ...(typeof form.fields === 'function' ? form.fields(own) : form.fields)})
    if (broken[id]) { list.push({id, form, n, fields, own, state: 'wrong', problems: [`the card is not JSON: ${broken[id]}`]}); continue }
    if (!(id in cards) || untouched(cards[id])) { list.push({id, form, n, fields, own, state: 'empty', problems: []}); if (form.stop) break; continue }
    const {value, problems} = fit(fields, prune(fields, cards[id]))
    problems.push(...borrowed(cards[id], form.mayRepeat ? {} : form.example))
    // A card that gives a reason instead of a page needs no lead.
    if (!form.plain && !value.lead && !value.none) problems.push(`lead: is empty. ${LEAD.what}`)
    if (!problems.length) problems.push(...[].concat(form.check?.(value, own) ?? []).filter(Boolean))
    list.push({id, form, n, fields, own, value, problems, state: problems.length ? 'wrong' : 'good'})
    if (problems.length) { if (form.stop) break; continue }
    good[id] = value
    // The tidied card is the source of the page, so that a new wording is found in both.
    const text = JSON.stringify(value, null, 2) + '\n'
    if (fs.readFileSync(fileOf(work, id), 'utf8') !== text) fs.writeFileSync(fileOf(work, id), text)
  }
  return list
}

/** Writes the empty card, ready to be filled in, unless somebody has started it. */
export function layOut(work, card) {
  fs.mkdirSync(folderOf(work), {recursive: true})
  const file = fileOf(work, card.id)
  if (!fs.existsSync(file)) fs.writeFileSync(file, JSON.stringify(card.form.start?.(card.own) ?? blankOf(card.fields), null, 2) + '\n')
  return file
}

/** The first sentences of a page. A page that is opened alone, or after a break, has to say where the reader is. */
export const LEAD = say(300, 'two or three sentences under the title that say where the reader is: who acts here (a person, a screen, a service), what they want, when it happens, where it comes from and where it goes. Then how it follows from the page before. Not a summary of the page', {least: 90, optional: true})
/** The same card once without and once with the surroundings. */
const PLACED = {bad: 'The cart is checked and a lock is taken.', good: 'The buyer has pressed "Pay" on the page of the cart, and the browser of the buyer has sent the number of the cart to the payment service. Before the service takes any money it makes sure that no second request pays for the same cart.'}
/** The one thing every card has in common: nobody can look up what the document has not said yet. */
const MET = 'The reader knows only what earlier pages have said. A name, an abbreviation or a special word that none of them explains gets a few words right where it stands: "Kong, the gateway in front of the API, checks the token". Use the room of a field for that and for the reason, not for more facts. And nobody sees what you see: say who sends a request and to whom, what a name is the name of, which table of which database a row stands in, which screen a button is on. "The request is checked" leaves all of that open. "The page of the cart sends the number of the cart to the payment service, which checks it" does not. A longer text that can be understood is better than a short one that cannot.'
/** What one card asks for, in words. */
export function askOf(card) {
  const {form, own, fields} = card, lines = (x) => [].concat(typeof x === 'function' ? x(own) : x ?? []).filter(Boolean)
  return [...lines(form.ask), ...(own.cards?.start ? ['', MET] : []), ...(form.plain ? [] : ['', `The field lead. Too little: "${PLACED.bad}" As it should be: "${PLACED.good}"`]), '', 'Fields:', ...told(fields).map((l) => '  ' + l), ...(form.example ? ['', 'An example from another project. Take the way it is written, not what it says:', ...JSON.stringify(form.example, null, 1).split('\n').map((l) => '  ' + l)] : [])]
}

// ---- pages from cards

/** Values as they stand in a file of pages. Texts are written as in the card, so that a reader's new wording is put into both. */
export const js = (x) => x instanceof Code ? x.text : Array.isArray(x) ? `[${x.map(js).join(', ')}]` : x && typeof x === 'object' ? `{${Object.entries(x).filter(([, v]) => v !== undefined).map(([k, v]) => `${/^[a-z_]\w*$/i.test(k) ? k : JSON.stringify(k)}: ${js(v)}`).join(', ')}}` : JSON.stringify(x)
class Code { constructor(text) { this.text = text } }
/** block('tile', {title: ...}) is the text tile({title: ...}) */
export const block = (name, ...args) => new Code(`${name}(${args.map(js).join(', ')})`)
export const put = (name, title, options, ...rest) => `${name}(${js(title)}, ${js(options)}${rest.map((r) => `,\n  ${js(r)}`).join('')})`

/** Titles whose icon no word decides. Filled while the pages are drawn, asked for by the card "icons". */
let open = new Map(), drawn = new Set()
/** Icons for titles that stand together, never the same twice. A title that no word decides has the icon somebody chose in the card "icons", until then null.
    texts: what stands under the titles, shown beside the question. It decides nothing: a text is about many things, its title about one. find: another way to read the titles. */
export function iconsOf(titles, project, {taken = [], texts = [], find, quiet} = {}) {
  const parts = project.parts ?? {}, name = (t) => String(t).replace(/`/g, ''), own = titles.map((t) => parts[name(t)]?.icon ?? (project.logos?.[name(t)] && `logo:${name(t)}`))
  const never = new Set([...taken, ...Object.values(parts).map((x) => x.icon)].filter(Boolean))
  const may = titles.map((t, i) => own[i] ? [] : project.signs?.[t] ? [project.signs[t]] : (find ?? ((x) => iconsFor(x, project.language, project.icons, true)))(t).filter((x) => !never.has(x)))
  // Every title gets the best icon that leaves one for the others.
  const has = {}, give = (i, tried) => may[i].some((x) => { if (tried.has(x)) return false; tried.add(x); if (has[x] === undefined || give(has[x], tried)) { has[x] = i; return true } return false })
  titles.forEach((_, i) => own[i] || may[i].some((x) => has[x] === undefined && (has[x] = i, true)) || give(i, new Set()))
  const icons = titles.map((_, i) => own[i] ?? Object.keys(has).find((x) => has[x] === i) ?? null)
  if (!quiet) titles.forEach((t, i) => { drawn.add(t); if (!own[i] && (!icons[i] || project.signs?.[t])) open.set(t, {beside: [...new Set([...(open.get(t)?.beside ?? []), ...never, ...icons.filter((x, k) => x && k !== i)])], group: titles.filter((x) => x !== t), text: open.get(t)?.text || (texts[i] ?? '')}) })
  return icons
}
/** The last card: an icon for every title that no word decides. It comes when all others are good, and only if there are such titles. */
function iconCard(work, ctx) {
  const {cards, broken} = readCards(work), given = cards.icons?.icons ?? {}, extra = Object.keys(given).filter((t) => !open.has(t) && drawn.has(t) && given[t])
  if (!open.size && !extra.length) return null
  const names = Object.keys(ICONS).filter((n) => !n.startsWith('number-circle')), all = {...Object.fromEntries(names.map((n) => [n, ICONS[n]])), ...ctx.project.icons}
  const form = {plain: true, ask: ['Some titles name things that the skill has no icon for. Choose one for each, by its meaning. The same title gets the same icon on every page.', 'The icon shows the thing the title names. Titles in one line of "beside" stand together and need different icons. A title you cannot find an icon for says too little: change the title in its card.', '',
    ...Object.entries(all).reduce((rows, [n, m]) => { const text = `${n}: ${m}`; if (rows.at(-1).length + text.length > 180) rows.push(text); else rows[rows.length - 1] += (rows.at(-1) ? '; ' : '') + text; return rows }, ['']), '', 'Titles:', ...[...open].map(([t, x]) => `  ${t}${x.text ? ` = ${String(x.text).slice(0, 90)}` : ''}${x.group.length ? ` | beside: ${x.group.slice(0, 5).join('; ')}` : ''}${x.beside.length ? ` | taken: ${x.beside.join(', ')}` : ''}`)]}
  const fields = group({icons: each([...open.keys(), ...extra], raw('the name of an icon from the list'), 'for every title the name of one icon. A title that has an icon already may be added to change it')}), base = {id: 'icons', form, fields, own: {...ctx, work}}
  if (broken.icons) return {...base, state: 'wrong', problems: [`the card is not JSON: ${broken.icons}`]}
  if (!cards.icons || untouched(cards.icons)) return {...base, state: 'empty', problems: []}
  const {value, problems} = fit(fields, cards.icons)
  for (const [t, icon] of Object.entries(value.icons ?? {})) if (icon) {
    if (!(icon in all)) problems.push(`icons["${t}"]: there is no icon "${icon}". Close: ${nearest(icon, Object.keys(all))}`)
    else if (open.get(t)?.beside.includes(icon)) problems.push(`icons["${t}"]: "${icon}" stands beside it already, or belongs to a part of the module. Take another one`)
  }
  return {...base, value, problems, state: problems.length ? 'wrong' : 'good'}
}

/** Puts new pages into a file and keeps what somebody has written there: a changed page, and everything between two pages. */
export function merge(old, segments, head, foot) {
  const had = {}, order = []
  let last = '', end = 0
  for (const m of old.matchAll(SEGMENT)) {
    if (last) had[last].after = old.slice(end, m.index).trim()
    had[m[1]] = {body: m[2], own: sumOf(m[2]) !== m[3], after: ''}
    order.push(m[1]); last = m[1]; end = m.index + m[0].length
  }
  if (last) had[last].after = old.slice(end).trim().replace(/\n?\}$/, '').trim()
  const kept = [], out = segments.map(({id, src}) => {
    const mine = had[id], own = mine?.own && mine.body !== src
    if (own) kept.push(id)
    const body = own ? mine.body : src
    return `// [${id}]${own ? ' written by hand' : ''}\n${body}\n// [/${id} ${own ? '0' : sumOf(body)}]${mine?.after ? `\n\n${mine.after}` : ''}`
  })
  const lost = order.filter((id) => !segments.some((s) => s.id === id) && had[id].after).map((id) => had[id].after)
  return {text: [head, ...out, ...lost, foot].join('\n\n') + '\n', kept}
}

const HEAD = (file, blocks) => `// Made from the cards. ${file === 'short.mjs' ? 'The short version. ' : ''}Change a card and the page follows.
// Or change the page here: from then on it is yours and its card is not used for it. Pages of your own may stand between the marks.
export default ({${blocks.join(', ')}}) => {`

/** Writes project.json, pages.mjs and short.mjs from the cards that are good. Returns where every page comes from. */
export function writePages(work, ctx, list) {
  const files = skill.drawCards({...ctx, work, cards: list, good: Object.fromEntries(list.filter((c) => c.state === 'good').map((c) => [c.id, c.value]))})
  const kept = []
  for (const [file, segments] of Object.entries(files)) {
    const at = path.join(work, file), old = fs.existsSync(at) ? fs.readFileSync(at, 'utf8') : ''
    const text = segments.map((s) => s.src).join('\n')
    const used = skill.cardBlocks.filter((b) => new RegExp(`(?<![\\w.])${b}\\(`).test(text + old.replace(/^\/\/.*$/gm, '')))
    const done = merge(old, segments, HEAD(file, used), '}')
    kept.push(...done.kept)
    if (done.text !== old) fs.writeFileSync(at, done.text)
  }
  return kept
}

/** Changes the settings that follow from the cards, and leaves all others alone. */
export function setProject(work, change) {
  const file = path.join(work, 'project.json'), old = fs.readFileSync(file, 'utf8'), project = JSON.parse(old)
  change(project)
  const text = JSON.stringify(project, null, 2) + '\n'
  if (JSON.stringify(JSON.parse(old)) !== JSON.stringify(project)) fs.writeFileSync(file, text)
  return project
}

// ---- one turn: read the cards, draw what is ready, say what comes next

/** What the cards may ask about: the settings, the code and what a script finds in it. */
export function contextOf(work) {
  const project = withWords(readJson(path.join(work, 'project.json'))), source = readSource({work, project, problem() {}})
  return {project, words: project.words, source, found: survey(source)}
}

/** Draws everything that is ready. Returns {ctx, list, kept}: the cards in their order and the pages somebody has written by hand. */
export function turn(work) {
  open = new Map(); drawn = new Set()
  let ctx = contextOf(work), list = cardsOf(work, ctx), kept = []
  const good = () => Object.fromEntries(list.filter((c) => c.state === 'good').map((c) => [c.id, c.value]))
  if (list[0]?.state !== 'good') return {ctx, list, kept}
  // The first card decides which code the others ask about, and later cards add settings of their own.
  for (let i = 0; i < 3; i++) {
    const before = fs.readFileSync(path.join(work, 'project.json'), 'utf8')
    skill.settleCards({...ctx, work, good: good()})
    if (fs.readFileSync(path.join(work, 'project.json'), 'utf8') === before) break
    ctx = contextOf(work); list = cardsOf(work, ctx)
  }
  const draw = () => { if (list.some((c) => c.state === 'good' && c.id !== list[0].id)) kept = writePages(work, ctx, list) }
  draw()
  if (list.every((c) => c.state === 'good')) {
    let card = iconCard(work, ctx)
    // The choices are drawn and looked at once more: two of them may stand on one page.
    if (card?.state === 'good' && JSON.stringify(ctx.project.signs) !== JSON.stringify(card.value.icons)) {
      setProject(work, (p) => { p.signs = card.value.icons })
      ctx = contextOf(work); skill.settleCards({...ctx, work, good: good()}); ctx = contextOf(work); open = new Map(); draw()
      card = iconCard(work, ctx)
    }
    if (card) list.push(card)
  }
  return {ctx, list, kept}
}

/** Where in a card stands the text that a message quotes? */
const placeOf = (value, quote, at = '') => typeof value === 'string' ? (value.replace(/\s+/g, ' ') === quote || quote.length > 15 && value.replace(/\s+/g, ' ').includes(quote) ? at : '')
  : value && typeof value === 'object' ? Object.entries(value).reduce((hit, [k, v]) => hit || placeOf(v, quote, Array.isArray(value) ? `${at}[${Number(k) + 1}]` : at ? `${at}.${k}` : k), '') : ''
/** Adds to a problem the card that makes the page, and its field. pages: what the check has seen. */
export function blame(problem, pages, list) {
  const n = Number(problem.text.match(/^page (\d+)\b/)?.[1]), page = pages?.[n - 1]
  if (!page) return problem
  const id = page.kind === 'opener' ? `chapter-${page.chapter}` : /^answers/.test(page.id ?? '') ? undefined : skill.cardOf(page), card = list.find((c) => c.id === id)
  if (!card) return problem
  const quote = [...problem.text.matchAll(/"([^"]{4,})"/g)].map((m) => placeOf(card.value, m[1].replace(/…$/, ''))).find(Boolean)
  return {...problem, card: id, text: `${problem.text}\n      -> cards/${id}.json${quote ? `, ${quote}` : ''}`}
}
/** Kinds of problems that say nothing about one card while others are missing. */
export const LATER = ['icon', 'chapters', 'story', 'ready', 'tree', 'coverage', 'short', 'art', 'unfinished', 'terms', 'follow', 'facts', 'read', 'newcomer', 'settings', 'order', 'stack', 'theme', 'screen', 'link', 'repo', 'teaching']
