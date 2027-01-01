// Fills every field of every card up to its limit, in the least comfortable way: long words, as many items as are allowed.
// The pages must still have room. full_cards.mjs <work folder with good cards> <en|ru>
import fs from 'node:fs'
import path from 'node:path'
import '../../scripts/pdf/kt.mjs'
import {turn} from '../../scripts/pdf/cards.mjs'
import {OWN_SIGNS} from '../../scripts/pdf/forms.mjs'
import {ICONS} from '../../scripts/pdf/kit.mjs'
import {inspect} from '../../scripts/pdf/kt.mjs'

const [work, language = 'en'] = process.argv.slice(2)
const WORDS = {en: 'every second payment waits until another request releases the same shopping cart again before something important happens there'.split(' '), ru: 'каждый следующий платёж ждёт пока предыдущий запрос освободит корзину покупателя чтобы деньги списались ровно один раз без повторного списания'.split(' ')}[language]
let turns = 0
const words = (max) => { let s = WORDS[turns++ % WORDS.length]; for (;;) { const next = WORDS[turns++ % WORDS.length]; if (s.length + next.length + 2 > max) break; s += ' ' + next } return s.replace(/^./u, (c) => c.toUpperCase()) }
/** Names that no other card refers to: the title of a topic, a choice, the first column of a table. */
let free = false, exact = false
/** What is chosen or copied from the code stays as it is, all prose gets as long as it may. */
/** With four items some texts have less room than with three. The card says so in its check. */
const FOUR = {steps: ['text', 90], notes: ['text', 72], rows: ['price', 58]}
const fill = (f, x, key) => {
  if (f.type === 'many' && x?.length && (exact ? x.length : f.most) === 4 && f.of.type === 'group' && FOUR[key] && f.of.fields[FOUR[key][0]]?.max > FOUR[key][1]) { const [name, max] = FOUR[key]; f = {...f, of: {...f.of, fields: {...f.of.fields, [name]: {...f.of.fields[name], max}}}} }
  if (f.type === 'group') return x && Object.fromEntries(Object.entries(f.fields).map(([k, y]) => [k, fill(y, x[k], k)]))
  if (f.type === 'each') return Object.fromEntries(f.names.map((n) => [n, fill(f.of, x[n], n)]))
  if (f.type === 'many' && exact) return x?.map((y) => fill(f.of, y, key))
  if (f.type === 'many') return !x?.length && f.optional ? x : ['say', 'label'].includes(f.of.type) || f.of.type === 'group' && !Object.values(f.of.fields).some((y) => y.type === 'raw' && !y.optional || y.type === 'pick') && !['arrows', 'left', 'right', 'words', 'who', 'calls'].includes(key) ? Array.from({length: f.most}, (_, i) => fill(f.of, x[i] ?? x[0], key)) : x.map((y) => fill(f.of, y, key))
  // A name in code type must stay where a card asks for one.
  if (f.type === 'say' && x) return key === 'text' && /^`[^`]+`/.test(x) ? x.match(/^`[^`]+`/)[0] + ' ' + words(f.max - x.match(/^`[^`]+`/)[0].length - 2).toLowerCase() + '.' : words(f.max) + '.'
  // A question stays a question.
  if (f.type === 'label' && x && key === 'ask') return words(f.max - 1) + '?'
  if (f.type === 'label' && x && key === 'name' && free) return words(f.max)
  if (f.type === 'label' && x && !['name', 'word', 'from', 'to', 'none', 'colorFrom'].includes(key)) return words(f.max)
  return x
}
// ---- the pages of the topics: every kind with as many and as few items as its card allows, with short and with long data

const cardFile = (id) => path.join(work, 'cards', id + '.json'), card = (id) => JSON.parse(fs.readFileSync(cardFile(id), 'utf8')), keep = (id, x) => fs.writeFileSync(cardFile(id), JSON.stringify(x))
/** The pages with a number of items of their own. The others get as many as they may. */
const variants = new Set(), models = {}
function addVariants() {
  const all = card('topics').topics.flatMap((_, t) => card(`topic-${t + 1}`).pages.map((p, i) => ({kind: p.kind, page: p, card: card(`t${t + 1}-${i + 1}`)}))), model = Object.fromEntries(all.map((x) => [x.kind, x]))
  const some = (list, n) => Array.from({length: n}, (_, i) => list[i] ?? list[0]), data = (lines) => ({title: 'x', about: 'Who sends it to whom, and what one row of it means.', lang: 'text', text: Array.from({length: lines}, (_, i) => `${i + 1} `.padEnd(46, 'data in a line ')).join('\n')})
  const talk = (sides, calls) => { const who = Array.from({length: sides}, (_, i) => `Participant no.${i + 1}`)
    return {who: who.map((name) => ({name, file: ''})), calls: Array.from({length: calls}, (_, i) => { const a = who[(i >> 1) % (sides - 1)], b = who[(i >> 1) % (sides - 1) + 1], [from, to] = i % 2 ? [b, a] : [a, b]; return {from, to, call: '', text: 'x', kind: i % 2 ? 'answer' : i === calls - 1 ? 'event' : 'call'} })} }
  const code = (lines, notes) => ({code: {file: 'search.mjs', lines}, notes: some(model.code.card.notes, notes.length).map((x, i) => ({...x, line: String(notes[i])}))}), rows = (n) => ({rows: some(model.table.card.rows, n)})
  const choices = (n, ask) => ({rows: some(model.choose.card.rows, n).map(({ask: _, ...r}, i) => ({...r, ...(ask && i < n - 1 && {ask: 'x'})}))})
  const wanted = [
    ...[[2, 2], [2, 3], [3, 2]].map(([a, b]) => ['read', (c) => ({text: some(c.text, a), points: some(c.points, b)})]),
    ...[3, 4, 6].map((n) => ['parts', (c) => ({items: some(c.items, n)})]), ['parts', (c) => ({items: some(c.items, 3).map(({small, ...x}) => x)})],
    ...[[2, 4], [3, 9], [4, 8]].map((n) => ['order', () => talk(...n)]),
    ...[[3, 1], [3, 6], [4, 4], [4, 6]].map(([n, lines]) => ['howto', (c) => ({steps: some(c.steps, n), show: data(lines)})]),
    ...[[1, 1, 2], [2, 2, 2], [6, 1, 2], [2, 6, 3], [6, 6, 2], [6, 6, 3]].map(([a, b, n]) => ['try', (c) => ({in: data(a), out: data(b), does: some(c.does, n), note: a > 2 && b > 2 ? '' : c.note})]),
    ['table', () => rows(3)], ['choose', () => choices(3, true)], ['choose', () => choices(3)], ['choose', () => choices(4)],
    ['code', () => code('8-16', [8, 12])], ['code', () => code('2-8, 16-23', [2, 6, 17, 21])],
    ...[3, 4].map((n) => ['failure', (c) => ({steps: some(c.steps, n)})]),
    ['mistake', () => ({wrong: data(1).text, right: {file: 'links.mjs', lines: '15'}})], ['mistake', () => ({wrong: data(8).text, right: {file: 'copies.mjs', lines: '9-15'}})],
  ]
  // Pages that look alike do not stand side by side, and a topic has sixteen pages at most.
  const panels = ['read', 'try', 'choose']
  const plans = card('topics').topics.map((_, t) => card(`topic-${t + 1}`))
  while (wanted.length) {
    const t = plans.findIndex((p) => p.pages.length < 16)
    if (t < 0) throw new Error('more kinds of filling than pages of the topics')
    const {pages} = plans[t], i = Math.max(0, wanted.findIndex(([kind]) => panels.includes(kind) !== panels.includes(pages.at(-1).kind) && kind !== pages.at(-1).kind)), [[kind, change]] = wanted.splice(i, 1), old = model[kind], id = `t${t + 1}-${pages.length + 1}`
    pages.push(old.page); variants.add(id)
    keep(id, {...old.card, ...change(old.card)})
  }
  plans.forEach((p, t) => keep(`topic-${t + 1}`, p))
  for (const [kind, x] of Object.entries(model)) models[kind] = x.card
}
if (fs.existsSync(cardFile('topics'))) {
  // Every kind in every size takes more pages than a document usually has.
  fs.writeFileSync(cardFile('start'), JSON.stringify({...JSON.parse(fs.readFileSync(cardFile('start'), 'utf8')), pages: 'all'}))
  addVariants()
}

// A card may refuse such a number of items or such short data. Then it has done its work, and the good card of the sample takes the place.
for (const c of turn(work).list) if (variants.has(c.id) && c.state !== 'good') {
  console.log(`refused by the card itself: ${c.id} (${c.form.kind}): ${c.problems.join('; ').slice(0, 160)}`)
  keep(c.id, models[c.form.kind]); variants.delete(c.id)
}
const {list} = turn(work)
for (const c of list) if (c.state === 'good' && c.id !== 'start') {
  free = c.id === 'topics' || /^t\d+-/.test(c.id) && !c.value.who; exact = c.id === 'topics' || variants.has(c.id) || !!c.value.does && /^t\d/.test(c.id)
  const full = fill(c.fields, c.value, c.id)
  if (c.value.none === undefined || !c.value.none) delete full.none
  if (c.id === 'map') for (const a of full.arrows) if (full.right.some((x) => [a.from, a.to].includes(x.name))) a.text = a.text.slice(0, 13).trim()
  if (c.id === 'repairs') full.rows.sort((a, b) => b.serious - a.serious)
  const save = (id) => fs.writeFileSync(path.join(work, 'cards', id + '.json'), JSON.stringify(full))
  save(c.id)
  if (c.id === 'step-1') for (const n of [5, 6]) save(`step-${n}`)
  if (c.id === 'idea-1') for (let n = 3; n <= list.find((x) => x.id === 'ideas').fields.fields.ideas.most; n++) save(`idea-${n}`)
}
// The new titles have no icon yet. Titles that stand together need different ones, and the card says which are taken.
const names = Object.keys(ICONS).filter((n) => !n.startsWith('number-circle') && !OWN_SIGNS.includes(n)), icons = {}
for (let round = 0; round < 40; round++) {
  const asked = turn(work).list.find((c) => c.id === 'icons')
  if (!asked || asked.state === 'good') break
  const titles = asked.fields.fields.icons.names
  titles.forEach((t, i) => {
    if (icons[t] && !asked.problems.some((p) => p.startsWith(`icons["${t}"]`))) return
    const taken = asked.form.ask.find((l) => l.startsWith(`  ${t} `) || l === `  ${t}`)?.split(' | taken: ')[1]?.split(', ') ?? [], free = names.filter((n) => !taken.includes(n))
    icons[t] = free[(i * 5 + round * 3) % free.length]
  })
  fs.writeFileSync(path.join(work, 'cards/icons.json'), JSON.stringify({icons: Object.fromEntries(titles.map((t) => [t, icons[t]]))}))
}
// With so few words the same title can stand twice on a page, and no icon is right for it then.
const after = turn(work).list, wrong = after.filter((c) => c.state !== 'good' && c.id !== 'icons')
for (const c of wrong) console.log(`card ${c.id}: ${c.problems.join('; ')}`)
const seen = new Set()
const {versions} = JSON.parse(fs.readFileSync(path.join(work, 'project.json'), 'utf8'))
for (const short of [false, ...(versions.includes('short') ? [true] : [])]) { const {pages, problems} = await inspect(work, 'check', {short}); if (!pages) seen.add(`no pages: ${problems.map((p) => p.text).join('; ')}`); for (const p of problems) if (['layout', 'size', 'count', 'map', 'block', 'options'].includes(p.id) || p.id === 'logic' && /cross/.test(p.text)) seen.add(`[${p.id}] ${pages?.[Number(p.text.match(/^page (\d+)/)?.[1]) - 1]?.id ?? ''} ${p.text}`) }
for (const x of seen) console.log(x)
console.log(`${seen.size} problems of room`)
process.exit(seen.size || wrong.length ? 1 : 0)
