// Fills every field of every card up to its limit, in the least comfortable way: long words, as many items as are allowed.
// The pages must still have room. full_cards.mjs <work folder with good cards> <en|ru>
import fs from 'node:fs'
import path from 'node:path'
import '../../scripts/pdf/kt.mjs'
import {turn} from '../../scripts/pdf/cards.mjs'
import {inspect} from '../../scripts/pdf/kt.mjs'

const [work, language = 'en'] = process.argv.slice(2)
const WORDS = {en: 'every second payment waits until another request releases the same shopping cart again before something important happens there'.split(' '), ru: 'каждый следующий платёж ждёт пока предыдущий запрос освободит корзину покупателя чтобы деньги списались ровно один раз'.split(' ')}[language]
let turns = 0
const words = (max) => { let s = WORDS[turns++ % WORDS.length]; for (;;) { const next = WORDS[turns++ % WORDS.length]; if (s.length + next.length + 2 > max) break; s += ' ' + next } return s.replace(/^./u, (c) => c.toUpperCase()) }
/** What is chosen or copied from the code stays as it is, all prose gets as long as it may. */
const fill = (f, x, key) => {
  if (f.type === 'group') return x && Object.fromEntries(Object.entries(f.fields).map(([k, y]) => [k, fill(y, x[k], k)]))
  if (f.type === 'each') return Object.fromEntries(f.names.map((n) => [n, fill(f.of, x[n], n)]))
  if (f.type === 'many') return !x?.length && f.optional ? x : ['say', 'label'].includes(f.of.type) || f.of.type === 'group' && !Object.values(f.of.fields).some((y) => y.type === 'raw' && !y.optional || y.type === 'pick') && !['arrows', 'left', 'right', 'words', 'who', 'calls'].includes(key) ? Array.from({length: f.most}, (_, i) => fill(f.of, x[i] ?? x[0], key)) : x.map((y) => fill(f.of, y, key))
  // A name in code type must stay where a card asks for one.
  if (f.type === 'say' && x) return key === 'text' && /^`[^`]+`/.test(x) ? x.match(/^`[^`]+`/)[0] + ' ' + words(f.max - x.match(/^`[^`]+`/)[0].length - 2).toLowerCase() + '.' : words(f.max) + '.'
  // A question stays a question.
  if (f.type === 'label' && x && key === 'ask') return words(f.max - 1) + '?'
  if (f.type === 'label' && x && !['name', 'word', 'from', 'to', 'none', 'colorFrom'].includes(key)) return words(f.max)
  return x
}
const {list} = turn(work)
for (const c of list) if (c.state === 'good' && c.id !== 'start') {
  const full = fill(c.fields, c.value, c.id)
  if (c.value.none === undefined || !c.value.none) delete full.none
  if (c.id === 'repairs') full.rows.sort((a, b) => b.serious - a.serious)
  const save = (id) => fs.writeFileSync(path.join(work, 'cards', id + '.json'), JSON.stringify(full))
  save(c.id)
  if (c.id === 'step-1') for (const n of [5, 6]) save(`step-${n}`)
  if (c.id === 'idea-1') for (let n = 3; n <= list.find((x) => x.id === 'ideas').fields.fields.ideas.most; n++) save(`idea-${n}`)
}
const after = turn(work).list, wrong = after.filter((c) => c.state !== 'good')
for (const c of wrong) console.log(`card ${c.id}: ${c.problems.join('; ')}`)
const seen = new Set()
const {versions} = JSON.parse(fs.readFileSync(path.join(work, 'project.json'), 'utf8'))
for (const short of [false, ...(versions.includes('short') ? [true] : [])]) { const {pages, problems} = await inspect(work, 'check', {short}); if (!pages) seen.add(`no pages: ${problems.map((p) => p.text).join('; ')}`); for (const p of problems) if (['layout', 'size', 'count', 'map', 'block', 'options'].includes(p.id) || p.id === 'logic' && /cross/.test(p.text)) seen.add(`[${p.id}] ${p.text}`) }
for (const x of seen) console.log(x)
console.log(`${seen.size} problems of room`)
process.exit(seen.size || wrong.length ? 1 : 0)
