// The voice of the document: neutral, about the module, with a made-up person only on pages marked as an example.
import {createHash} from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import {skill} from './skill.mjs'

const WORDS = JSON.parse(fs.readFileSync(new URL('./words.json', import.meta.url), 'utf8'))
/** The fixed words of a language, with those of the skill. Nothing for a language that words.json does not have. */
export const wordsOf = (language) => WORDS[language] && {...WORDS[language], ...skill.words?.[language], states: {...WORDS[language].states, ...skill.words?.[language]?.states}}
/** The fixed words of the language of the document. project.json gives them only for a language that words.json does not have. */
export const withWords = (project) => ({...project, own: project.words ?? {}, words: merged(wordsOf(String(project.language ?? '').slice(0, 2)) ?? {}, skill.moreWords?.(project), project.words)})
function merged(words, more = {}, own = {}) { const out = {...words, ...more}; for (const k of ['titles', 'heads']) if (more[k]) out[k] = {...words[k], ...more[k]}; return {...out, ...own} }

const NAMES = 'Анна Мария Ольга Елена Наталья Екатерина Юлия Ирина Татьяна Светлана Иван Пётр Дмитрий Алексей Сергей Андрей Михаил Павел Николай Александр Александра Максим Кирилл Денис Виктор Олег Игорь Артём Антон Даша Маша Саша Петя Вася Anna Alice Bob John Mary Maria Jane Peter Emma Olivia Liam Noah James David Sarah Emily Michael Robert Linda Susan Tom Kate Lucy Jack Carol Dave Olga Ivan'.split(' ')
const stem = (w) => /\p{Script=Cyrillic}/u.test(w) ? (w.length > 3 ? w.slice(0, -1) : w) + '\\p{L}{0,3}' : w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + "(?:'s|’s)?"
const search = (name) => new RegExp(`(?<![\\p{L}\\d_-])${name.trim().split(/\s+/).map(stem).join('\\s+')}(?![\\p{L}\\d_-])`, 'u')

/** A made-up person or thing is introduced first and then appears only on pages that say "example". */
export function checkExample({pages, project, say, plain}) {
  const given = Object.keys(project.example ?? {}), style = project.style ?? {}
  const open = (t) => t.text.replace(/`[^`]*`/g, ' ').replace(/\]\([^)]*\)/g, ' ')
  const meet = pages.find((p) => p.pattern === 'meet')
  const stranger = NAMES.filter((n) => !given.some((g) => g.split(/\s+/).includes(n)))
  for (const p of pages) {
    const at = `page ${p.number} (${plain(p.title).slice(0, 40)})`, texts = p.texts ?? []
    if (p.id?.startsWith('answers')) continue
    for (const t of texts) {
      const who = stranger.find((n) => search(n).test(open(t)))
      if (who) say('example', `${at}: "${who}" is a made-up person nobody introduced: "${t.raw.slice(0, 60)}". Write about the user in general, or add the name to example in project.json and introduce it with meet(...)`)
    }
    const seen = (p.data ?? []).filter((x) => x.kind === 'screen').map((x) => x.text)
    const used = given.filter((n) => texts.some((t) => search(n).test(open(t))) || seen.some((t) => search(n).test(t)))
    const title = texts.find((t) => t.kind === 'title' || ['cover', 'opener'].includes(p.kind))
    const early = title && given.find((n) => search(n).test(open(title)))
    if (early && !(title.raw in style)) say('example', `${at}: the title names "${early}". The reader meets it in the contents, before anybody has explained it. Say what the module or the user does`)
    if (used.length && !p.example) say('example', `${at}: "${used[0]}" appears on a page about the module in general. Write "the user", "the customer", or add example: true to the options of the page if it really follows the example`)
    if (used.length && (!meet || p.number < meet.number)) say('example', `${at}: "${used[0]}" appears before ${meet ? `page ${meet.number}, which introduces it` : 'anybody introduced it. Add a page meet(...)'}`)
    // A value inside a request or an answer is enough to follow the example.
    const inData = (p.data ?? []).some((x) => x.kind === 'example' && given.some((n) => search(n).test(x.text ?? '')))
    if (p.example && !used.length && !inData && p !== meet) say('example', `${at}: it is marked as an example, but shows nothing of the example. Remove example: true`)
  }
  if (meet) for (const n of given) if (!meet.texts.some((t) => search(n).test(open(t)))) say('example', `project.json: example has "${n}", and the page meet(...) does not introduce it`)
}

// ---- reading by a second pair of eyes

const mark = (s) => createHash('sha1').update(s).digest('hex').slice(0, 12)
const SKIP = ['code', 'example', 'shot', 'endpoint']
/** The texts a person reads, once each, in the order of the pages. */
export const textsOf = (pages) => {
  const seen = new Set(), list = []
  for (const p of pages) for (const t of p.texts ?? []) {
    // The first words of an answer carry its number, the explanation is a text like any other.
    if (p.id?.startsWith('answers') && /^\d/.test(t.raw) || t.fixed || SKIP.includes(t.kind) || seen.has(t.raw) || t.raw.replace(/`[^`]*`|\{[\w-]+\}/g, '').split(/\s+/).filter((w) => /\p{L}{2}/u.test(w)).length < 2) continue
    seen.add(t.raw); list.push({raw: t.raw, kind: t.kind, page: p.number, title: p.title, status: p.status, own: t.status})
  }
  return list
}
const listOf = (work) => { try { return JSON.parse(fs.readFileSync(path.join(work, 'read.json'), 'utf8')) } catch { return [] } }
export const unread = (work, pages) => { const had = new Set(listOf(work)); return textsOf(pages).filter((t) => !had.has(mark(t.raw))) }

/** Writes the texts nobody has read yet as a plain list. */
export function writeList({work, pages}) {
  const left = unread(work, pages), file = path.join(work, 'out/read.md')
  let page = 0
  fs.writeFileSync(file, left.map((t, i) => `${t.page === page ? '' : `\n## Page ${page = t.page}. ${t.title}\n\n${t.status ? `(the page is marked: ${t.status})\n\n` : ''}`}${i + 1}. ${t.own && !t.status ? `(${t.own}) ` : ''}${t.raw}`).join('\n').trim() + '\n')
  fs.writeFileSync(path.join(work, 'out/read-list.json'), JSON.stringify(left.map((t) => t.raw)))
  return {file, count: left.length}
}

/** The marks of the drawn pages: [id] before a page, [/id and a sum of its text] behind it. Another sum means that somebody changed the page by hand. */
export const SEGMENT = /^\/\/ \[([\w-]+)\][^\n]*\n([\s\S]*?)\n\/\/ \[\/\1 (\w+)\]$/gm
export const sumOf = (s) => createHash('sha1').update(s).digest('hex').slice(0, 10)
/** Gives new sums to the pages that had the right one before a change of words. */
export function sameHand(before, after) {
  const clean = new Set([...before.matchAll(SEGMENT)].filter((m) => sumOf(m[2]) === m[3]).map((m) => m[1]))
  return after.replace(SEGMENT, (all, id, text, sum) => clean.has(id) ? all.slice(0, -(sum.length + 1)) + sumOf(text) + ']' : all)
}

/** answers: {"1": "ok", "2": "the new wording", ...}. Puts the new wordings into the pages and remembers what was read. */
export function takeAnswers({work, answers}) {
  const texts = JSON.parse(fs.readFileSync(path.join(work, 'out/read-list.json'), 'utf8')), wrong = []
  // The mark before a text belongs to the list, a reader may copy it with the text.
  answers = Object.fromEntries(Object.entries(answers).map(([n, a]) => [n, typeof a === 'string' && !texts[n - 1]?.startsWith('(') ? a.replace(/^\((solved|problem|intended|open|verdict: [^)]*)\)\s+/, '') : a]))
  const missing = texts.map((_, i) => String(i + 1)).filter((n) => typeof answers[n] !== 'string' || !answers[n].trim())
  if (missing.length) return {problems: [`no answer for ${missing.length} texts: ${missing.slice(0, 12).join(', ')}. Answer "ok" or give the new wording`]}
  // "?" is an answer too: the reader cannot tell whether this is a problem or meant. The text stays unread until the page says it.
  const unclear = texts.filter((_, i) => answers[i + 1].trim() === '?')
  const fresh = texts.map((raw, i) => [raw, answers[i + 1].trim()]).filter(([raw, a]) => a !== 'ok' && a !== '?' && a !== raw)
  if (texts.length >= 40 && !fresh.length && Object.keys(answers.worst ?? {}).length < 5) return {problems: ['not one of so many texts was improved. Name the five weakest in "worst": {"12": "why it may stay", ...}, or give them a new wording']}
  // A page made from a card has the text twice: in the page and in the card.
  const files = fs.readdirSync(work, {recursive: true}).filter((f) => /^[^\\/]+\.mjs$|^cards[\\/][^\\/]+\.json$/.test(f)), body = Object.fromEntries(files.map((f) => [f, fs.readFileSync(path.join(work, f), 'utf8')]))
  const quoted = (s, q) => q + s.replace(/\\/g, '\\\\').split(q).join('\\' + q).replace(/\n/g, '\\n') + q
  const done = new Set(texts.filter((raw) => !unclear.includes(raw) && !fresh.some(([r]) => r === raw)))
  for (const [raw, better] of fresh) {
    let hit = false
    for (const f of files) for (const q of ["'", '"', '`']) if (body[f].includes(quoted(raw, q))) { body[f] = body[f].split(quoted(raw, q)).join(quoted(better, q)); hit = true }
    if (hit) done.add(better); else wrong.push(`change this one by hand: "${raw.slice(0, 60)}" -> "${better.slice(0, 80)}"`)
  }
  // A page that nobody changed by hand stays the page of its card: its mark follows the new wording.
  for (const f of files) fs.writeFileSync(path.join(work, f), f.endsWith('.mjs') ? sameHand(fs.readFileSync(path.join(work, f), 'utf8'), body[f]) : body[f])
  fs.writeFileSync(path.join(work, 'read.json'), JSON.stringify([...new Set([...listOf(work), ...[...done].map(mark)])]))
  for (const raw of unclear) wrong.push(`the reader cannot tell whether this is a problem or meant: "${raw.slice(0, 80)}". Give the page or the item a status, then let it be read again`)
  return {problems: wrong, read: texts.length, changed: fresh.length - wrong.length + unclear.length}
}
