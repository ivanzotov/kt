// The document read in its order: is every word explained before it is used, and does every page say who does what, from where and to where?
// A script knows only the words of the glossary. A reader who sees page after page also stops at a name, an abbreviation or a thing nobody introduced.
import fs from 'node:fs'
import path from 'node:path'
import {inspect} from './engine.mjs'
import {pageMarks} from './newcomer.mjs'
import {mentioning} from './rules.mjs'
import {skill} from './skill.mjs'

const FILE = 'follow.json', PROOFS = 5
const readJson = (file) => { try { return JSON.parse(fs.readFileSync(file, 'utf8')) } catch { return undefined } }
const versionsOf = (project) => project.versions ?? ['full', 'short']
/** Pages that are read one after another. The contents, the index and the answers are looked up. */
const told = (pages) => pages.filter((p) => !['contents', 'index', 'answers', 'cover'].includes(p.kind) && !p.id?.startsWith('answers'))
const linesOf = (p) => [...new Set([...(p.texts ?? [])].sort((a, b) => (b.kind === 'title') - (a.kind === 'title')).filter((t) => !['code', 'shot'].includes(t.kind)).map((t) => String(t.raw ?? t.text).replace(/\]\(#[^)]*\)/g, ']').replace(/\s+/g, ' ').trim()).filter(Boolean))]
const has = (p, word) => linesOf(p).some((l) => mentioning(word).test(l.replace(/`/g, '')))

const TASK = (who, count) => `# Read a document in its order

You are ${who}. You are a developer with some years of work behind you, but you have never seen this system, its business or the less common tools it uses. Read the pages below from the first to the last. **Open nothing else**: no code, no other files, no web pages.

Stop at every page and ask: does this page use a word, a name or a thing that neither this page nor an earlier one has explained? Look for

- names of products, services and libraries whose purpose is not said ("Kong checks the token": what is Kong?);
- abbreviations and terms of a special field;
- names of the project itself: a role, a state, a table, a class that appears as if the reader knew it;
- things that are spoken of as known: "the runs that are already going", "the second check", when nobody has told of them.

Then ask of the same page whether you can picture what happens on it. Try to say in one sentence **who** starts it, **what** they send or do, **to whom**, **when**, and where the result ends up. Look for

- a request, a message or an event without a sender or a receiver ("the request is checked": whose request, sent from where, checked by what?);
- a name without its owner ("the name is taken": the name of what?);
- data without a place ("a row of \`payments\`": a table of which database, what does one row stand for?);
- a button, a screen or a text in quotes without the page it belongs to;
- a page that begins in the middle: you cannot tell how it follows from the page before.

Name such a place too: \`word\` is the words on the page that leave it open, \`why\` is the question you cannot answer. Do not guess the answer and do not take it from the title alone.

An explanation that comes on a later page is too late. A few words in the same sentence are enough: "Kong, the gateway in front of the API, checks the token". What every developer knows needs none: HTTP, JSON, a database, a test, Git. A name in code type that only says where something stands in the code needs none either, if the sentence says what happens there. Name each word once, at the first page where it stops you. Do not be polite, and do not explain a word to yourself from what you happen to know: the next reader may not know it.

Answer with one JSON file that has every page from 1 to ${count} by its number in this list:

\`\`\`json
{
  "1": "ok",
  "2": [{"word": "Kong", "why": "it is not said what it is or what it does here"}, {"word": "the request is checked", "why": "who has sent this request, and which service checks it?"}],
  "explained": [{"word": "Cart", "page": 3}]
}
\`\`\`

\`word\` is written as on the page. \`explained\` names ${PROOFS} words that were new to you and the page of this list that explains each of them: it shows that the pages were read.
`

/** follow [folder] [--answers <file> --version full|short] [--skip '<reason>'] */
export async function follow(rest, {option}) {
  const given = option('--answers'), skip = option('--skip'), wanted = option('--version'), work = path.resolve(rest[0] ?? '.'), project = readJson(path.join(work, 'project.json')), versions = versionsOf(project ?? {}), me = `${skill.name}.mjs follow`
  if (!project) throw new Error(`${work} has no project.json`)
  if (wanted && !versions.includes(wanted)) throw new Error(`--version is ${versions.join(' or ')}`)
  if (given && !wanted && versions.length > 1) throw new Error('say which version was read: --version full or --version short')
  if (skip !== undefined) {
    if (String(skip).trim().length < 12) throw new Error('--skip needs a reason in words')
    fs.writeFileSync(path.join(work, FILE), JSON.stringify({skipped: skip.trim()}, null, 2) + '\n')
    console.log('Left out. The hand-over says that nobody has read the document in its order')
    return 0
  }
  const seen = async (v) => { const r = await inspect(work, 'check', {browser: false, short: v === 'short', keep: true}); if (!r.pages) throw new Error(r.problems.map((p) => p.text).join('\n')); return r.pages }
  if (given) {
    const v = wanted ?? versions[0], list = readJson(path.join(work, `out/follow-${v}.json`)), answers = readJson(given)
    if (!list) throw new Error(`there is no list yet. Run: ${me}`)
    if (!answers) throw new Error(`${given} is no JSON`)
    const wrong = wrongIn(answers, list)
    if (wrong.length) { wrong.forEach((x) => console.log(x)); return 1 }
    const found = list.pages.flatMap((p, i) => answers[i + 1] === 'ok' ? [] : answers[i + 1].map((x) => ({word: x.word.trim(), page: p.id, title: p.title, why: String(x.why ?? '').trim()})))
    fs.writeFileSync(path.join(work, FILE), JSON.stringify({...readJson(path.join(work, FILE)), skipped: undefined, [v]: {pages: Object.fromEntries(list.pages.map((p) => [p.id, p.mark])), found}}, null, 2) + '\n')
    console.log(found.length ? `${found.length} places stopped the reader of the ${v} version. ${skill.name}.mjs next names them` : `Nothing stopped the reader of the ${v} version`)
    return 0
  }
  fs.mkdirSync(path.join(work, 'out'), {recursive: true})
  for (const v of wanted ? [wanted] : versions) {
    const pages = told(await seen(v)), marks = pageMarks(pages), file = path.join(work, `out/follow-${v}.md`)
    fs.writeFileSync(file, TASK('a new developer in the team', pages.length) + pages.map((p, i) => `\n## Page ${i + 1}\n\n${linesOf(p).map((l) => `- ${l}`).join('\n')}${(p.data ?? []).some((d) => ['file', 'example'].includes(d.kind)) ? '\n- (Code or data stands beside these texts)' : ''}\n`).join(''))
    fs.writeFileSync(path.join(work, `out/follow-${v}.json`), JSON.stringify({pages: pages.map((p) => ({id: p.id, title: p.title, mark: marks[p.id], text: linesOf(p).join('\n')}))}))
    console.log(`${file}: ${pages.length} pages. Give it to a fresh agent, and nothing else. Then: ${me} --answers <its JSON> --version ${v} [folder]`)
  }
  return 0
}

/** What is wrong with the answers themselves. */
export function wrongIn(answers, {pages}) {
  const out = [], missing = pages.map((_, i) => i + 1).filter((n) => answers[n] === undefined)
  if (missing.length) out.push(`no answer for the pages ${missing.slice(0, 12).join(', ')}. Every page needs "ok" or a list`)
  pages.forEach((p, i) => {
    const a = answers[i + 1]
    if (a === undefined || a === 'ok') return
    if (!Array.isArray(a) || !a.length || a.some((x) => typeof x?.word !== 'string' || !x.word.trim())) { out.push(`page ${i + 1}: "ok" or [{"word": "...", "why": "..."}]`); return }
    for (const x of a) if (!mentioning(x.word).test(p.text.replace(/`/g, ''))) out.push(`page ${i + 1}: "${x.word}" does not stand there. Write it as on the page`)
  })
  const own = Array.isArray(answers.explained) ? answers.explained : [], need = Math.min(PROOFS, pages.length)
  const right = new Set(own.filter((x) => typeof x?.word === 'string' && x.word.trim() && pages[x.page - 1] && mentioning(x.word).test(pages[x.page - 1].text.replace(/`/g, ''))).map((x) => x.word.toLowerCase()))
  if (right.size < need) out.push(`explained: ${right.size} words stand on the page that is named, ${need} are needed. Without them nobody knows whether the pages were read`)
  return out
}

/** Words that still wait for an explanation or a reason. */
export function openWords({pages, read}) {
  const own = told(pages), now = pageMarks(own), at = (id) => own.findIndex((p) => p.id === id)
  return (read.found ?? []).flatMap((x) => {
    const page = own[at(x.page)], name = `"${x.word}" on the page "${x.title}" (${x.page}) was not explained${x.why ? `: ${x.why}` : ''}`
    // The page is gone, or it says it without the word.
    if (!page || !has(page, x.word)) return []
    if (x.known !== undefined) return String(x.known).trim().length < 12 ? [`${name}. "known" needs a reason in words: why does every developer know it?`] : []
    if (!x.fixed) return [name]
    return [].concat(x.fixed).flatMap((id) => {
      if (at(id) < 0) return [`${name}. "fixed" names "${id}", there is no such page`]
      if (at(id) > at(x.page)) return [`${name}. "fixed" names "${id}", which comes later. The reader needs the explanation on this page or on an earlier one`]
      if (!has(own[at(id)], x.word)) return [`${name}. "fixed" names "${id}", and the word does not stand there`]
      return read.pages[id] === now[id] ? [`${name}. "fixed" names "${id}", but this page is the same as when it was read`] : []
    })
  })
}

/** Runs with the strict check, for each version by itself: the short one leaves out pages that explain something. */
export function checkFollow({pages, work, say, mode, short}) {
  if (mode !== 'build') return
  const v = short ? 'short' : 'full', all = readJson(path.join(work, FILE)), read = all?.[v], me = `${skill.name}.mjs follow`
  // A document that was tried out before this step existed stays finished.
  if (!read && fs.existsSync(path.join(work, 'newcomer.json'))) return
  if (all?.skipped) return
  if (!read) { say('follow', `nobody has read the ${v} version in its order. Run: ${me}`); return }
  const own = told(pages), fresh = own.filter((p) => !(p.id in read.pages))
  if (fresh.length > own.length / 4) { say('follow', `${fresh.length} of ${own.length} pages of the ${v} version are new since it was read in its order. Run again: ${me} --version ${v}`); return }
  const open = openWords({pages, read})
  for (const text of open) say('follow', `${v}: ${text}`)
  if (open.length) say('follow', `For each word: explain it in a few words where it stands or on an earlier page, or say it in plain words. If the reader could not tell who does what, or where something is kept, answer that question in the lead, in the line about the data or in the text itself. If the word still stands on its page, write "fixed": "<id of the page that explains it>" beside it in ${FILE}, or "known": "why every developer knows it". That there was no room is no reason: take away something else`)
}

/** What the hand-over says about it. */
export const followed = (work) => { const all = readJson(path.join(work, FILE)); return !all ? [] : all.skipped ? [`- Nobody has read the document in its order: ${all.skipped}`] : Object.entries(all).map(([v, x]) => `- A reader went through the ${v} version page by page and stopped at ${x.found.length} places. All of them are decided${x.found.some((w) => w.known) ? `; left without an explanation: ${x.found.filter((w) => w.known).map((w) => `${w.word} (${w.known})`).join(', ')}` : ''}`) }
