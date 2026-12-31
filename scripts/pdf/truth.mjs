// Is every sentence true? A script cannot know, so a reader who has not written the document compares every text with the code.
// The command facts writes the list for the reader and keeps the answers in facts.json: for one text and one commit.
import {createHash} from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import {inspect} from './engine.mjs'
import {repoFolder} from './facts.mjs'
import {skill} from './skill.mjs'

const FILE = 'facts.json', LIST = 'out/facts-list.json'
const readJson = (file, otherwise) => { try { return JSON.parse(fs.readFileSync(file, 'utf8')) } catch { return otherwise } }
const mark = (s) => createHash('sha1').update(s).digest('hex').slice(0, 12)
/** Code, and what the layout says by itself. */
const SHOWN = ['code', 'example', 'shot', 'endpoint']
const words = (s) => s.replace(/`[^`]*`/g, ' ').split(/\s+/).filter((w) => /\p{L}{2}/u.test(w)).length

/** What a page says, in its order: {text, key} is a claim to compare, {text} alone is there to understand the others. */
export function claimsOf(page) {
  const answers = page.id?.startsWith('answers'), lines = []
  for (const t of page.texts ?? []) {
    if (SHOWN.includes(t.kind) || t.arrow) continue
    const text = t.text.trim(), {row, column} = t.cell ?? {}, bare = answers ? text.replace(/^\d+(\.\d+)? /, '') : text
    // One word names a thing and claims nothing, unless it is a number, a name from the code or a cell that says it about the row.
    const claims = !t.fixed && (row ? bare !== row : words(bare) > 1 || /\d/.test(bare))
    // "Yes" in another row is another claim. A sentence is the same wherever it stands.
    const key = claims && mark(words(bare) < 4 && row ? `${row} | ${column} | ${bare}` : bare)
    lines.push({text, kind: t.kind, status: t.status, ...(t.cell && {row, column}), ...(key && {key})})
  }
  for (const d of page.data ?? []) {
    const names = Object.fromEntries((d.people ?? []).map((x) => [x[0], x[1]]))
    const arrows = d.kind === 'map' ? d.lines.map((l) => [l.from, l.to, l.text, l.back]) : d.kind === 'sequence' ? d.calls.map(([from, to, text, back]) => [names[from] ?? from, names[to] ?? to, text, back]) : []
    for (const [from, to, text, back] of arrows) { const all = `${from} → ${to}${text ? `: ${text}` : ''}${back ? ` (${back === 'event' ? 'an event' : 'an answer'})` : ''}`; lines.push({text: all, kind: 'arrow', key: mark(all)}) }
    if (d.kind === 'marks') for (const [name, ...cells] of d.rows) { const all = `${name}: ${cells.map((c, i) => `${d.head[i + 1]} ${c || 'nothing'}`).join(', ')}`; lines.push({text: all, kind: 'matrix', key: mark(all)}) }
  }
  // The page is drawn before its title.
  return [...lines.filter((l) => l.kind === 'title'), ...lines.filter((l) => l.kind !== 'title')]
}

/** The answers of the reader about one commit. */
const answersOf = (work, commit) => { const had = readJson(path.join(work, FILE), {}); return had.commit === commit ? had.texts : {} }
/** What stands between the pages and the truth: {open, wrong, unsure}, each a list of {page, text, answer}. */
export function untrue({work, pages, commit}) {
  const had = answersOf(work, commit), left = {open: [], wrong: [], unsure: []}, seen = new Set()
  for (const p of pages) for (const c of claimsOf(p)) {
    if (!c.key || seen.has(c.key)) continue
    seen.add(c.key)
    const answer = had[c.key]
    if (answer !== 'ok') left[answer?.wrong ? 'wrong' : answer?.unsure ? 'unsure' : 'open'].push({page: p, text: c.text, key: c.key, answer})
  }
  return left
}

const TASK = ({repo, commit}) => `# Compare the texts with the code

You have not written this document, and you do not trust it. Somebody who has never seen the code will believe every sentence of it.

The code is in \`${repo}\`, commit \`${commit}\`. Read the files there. Change nothing, and do not open the folder of this document except for this file, its \`proofs\` and its \`screens\`.

For every text with a number, find the place in the code that proves it, and answer:

- \`"ok"\`: you have seen the code that makes it true. All of it: who does it, when, in which order, how often, for how long, what happens otherwise.
- \`{"wrong": "what is true instead", "at": "File.java:31"}\`: the code says something else, or it is true only sometimes. \`at\` is a line, a function (\`File.java#method\`) or a web address that shows it.
- \`{"unsure": "what is missing to decide"}\`: the code cannot tell. That is no answer for something you did not look up.

How to read:

- Open the code for every text. A method with a fitting name is no proof: read what it does, and who calls it.
- Look hard at "always", "never", "only", "every", "before", "after", at numbers with a unit, at what happens on a failure, and at reasons ("because", "so that"). That is where mistakes hide.
- A heading or a label is read with the text under it. It is wrong only if both together leave a false picture, not because it is short.
- For the main guarantee and the main advice (the first page after the cover, the ideas, the changes) find the nearest case where the reader must act differently. Try the same failure just before the decisive step and just after it, such as a request that was never sent and one whose answer was lost. If the text fails in one of them, it is wrong, and the missing condition is what is true instead. An exception on a later page does not repair it.
- A command or a test proves only what it does. Look at what it replaces and where its failure starts. If it reaches the same result by another path than the page describes, the page is wrong until it says so.
- A place to look for a cause must exist where the reader works. If the page sends them to an outside service that the local start replaces, it has to say so, once on the page is enough.
- A page about a run is compared with its record in \`proofs\` or \`screens\` too. A record shows what happened once, not that it always does.
- A plan, an opinion or the reason of a decision is "ok" when the page names where it comes from (its source or its mark) and that place says so. Without one it is "unsure".
- The source "idea" marks a suggestion of the author, and the reader sees that mark. Its advice is "ok" when the code does not speak against it and following it does no harm. What it says about the code still needs its proof.
- A sentence about the document itself, such as "not tried, only read", is "ok" when nothing on the page or in its records speaks against it.
- What the document introduces as made up needs no proof. What the program does with it does.
- Texts without a number were compared before, or only help to understand the others. If one of them is wrong, say it in the answer to its neighbour.

Write the answers as one JSON file: \`{"1": "ok", "2": {"wrong": "...", "at": "..."}, "3": {"unsure": "..."}}\`.
`

/** Writes every page that has a text to compare, whole, with numbers for these texts. */
export function writeFacts({work, pages, commit, repo}) {
  const had = answersOf(work, commit), list = [], seen = new Set(), out = []
  for (const p of pages) {
    const lines = claimsOf(p), body = []
    let fresh = 0, group = ''
    for (const l of lines) {
      const old = had[l.key], number = l.key && !seen.has(l.key) && old !== 'ok' ? (seen.add(l.key), fresh++, list.push({key: l.key, text: l.text, page: p.number})) : 0
      const place = l.kind + (l.row ? l.row : '')
      if (place !== group) { group = place; body.push('', l.row ? `[row "${l.row}"]` : `[${l.kind || 'text'}]`) }
      const say = `${l.column ? `${l.column}: ` : ''}${l.text}${l.status && l.status !== p.status ? ` (marked: ${l.status})` : ''}`
      body.push(number ? `${number}. ${say}` : `- ${say}`)
      if (number && old) body.push(`   (before: ${JSON.stringify(old)})`)
    }
    if (!fresh) continue
    const data = p.data ?? []
    out.push(`\n## Page ${p.number}\n`,
      `Source: ${(p.from ?? []).join(', ') || 'none'}${p.proof?.length ? ` (records: ${p.proof.join(', ')})` : ''}${p.status ? `. Marked: ${p.status}` : ''}${p.example ? '. Follows the made-up example' : ''}`,
      ...(p.asked ?? []).map(([n, q]) => `Question ${n}: ${q}`),
      ...data.filter((d) => d.kind === 'file').map((d) => `Shows the code ${d.file}, lines ${[].concat(d.lines ?? []).join(', ')}${Object.keys(d.marks ?? {}).length ? `. Note at line: ${Object.entries(d.marks).map(([line, n]) => `${n} at ${line}`).join(', ')}` : ''}`),
      ...data.filter((d) => d.kind === 'judged').map((d) => `"${d.title}" comes from: ${d.from}${d.at ? `, ${d.at}` : ''}${d.proof ? `, record ${d.proof}` : ''}`),
      ...data.filter((d) => d.kind === 'example').map((d) => `\nExample "${d.title}":\n\n\`\`\`${d.lang}\n${d.text}\n\`\`\``), ...body)
  }
  const file = path.join(work, 'out/facts.md')
  fs.mkdirSync(path.dirname(file), {recursive: true})
  fs.writeFileSync(file, TASK({repo, commit}) + out.join('\n') + '\n')
  fs.writeFileSync(path.join(work, LIST), JSON.stringify({commit, list}))
  return {file, count: list.length}
}

/** Is there such a place? A line of a file, a function in it, or a web address. Returns what is wrong with it. */
export function noPlace(at, source) {
  if (typeof at !== 'string' || !at.trim()) return 'names no place. Add at: "File.java:31"'
  if (/^https:\/\/\S+$/.test(at)) return ''
  const [, file, method, line] = at.trim().match(/^([^#:]+)(?:#([\w$]+)|:(\d+)(?:-\d+)?)$/) ?? []
  if (!file) return `names "${at}", which is neither a line (File.java:31) nor a function (File.java#method)`
  const homes = [source, source.front].filter(Boolean).flatMap((s) => s.files.filter((f) => f === file || f.endsWith('/' + file)).map((f) => s.text(f) ?? ''))
  if (!homes.length) return `names ${file}, there is no such file`
  if (line && !homes.some((t) => t.split('\n')[line - 1]?.trim())) return `names line ${line} of ${file}, which is empty or does not exist`
  if (method && !homes.some((t) => new RegExp(`(?<![\\w$])${method.replace(/\$/g, '\\$&')}(?![\\w$])`).test(t))) return `names ${method}, and ${file} has no such name`
  return ''
}

/** answers: {"1": "ok", "2": {"wrong", "at"}, "3": {"unsure"}}. What has no answer stays on the list. */
export function takeFacts({work, answers, source, by = 'reader'}) {
  const {commit, list = []} = readJson(path.join(work, LIST), {})
  if (!list.length) return {problems: [`there is no list. Make it first: ${skill.name}.mjs facts`]}
  if (commit !== source.commit) return {problems: [`the list was made for another commit. Make it again: ${skill.name}.mjs facts`]}
  const problems = [], good = {}
  for (const n of Object.keys(answers)) if (!list[n - 1]) problems.push(`there is no text ${n}, the list has ${list.length}`)
  for (const [i, {key}] of list.entries()) {
    const a = answers[i + 1]
    if (a === undefined) continue
    if (a === 'ok') good[key] = 'ok'
    else if (typeof a?.wrong === 'string' && a.wrong.trim()) { const why = noPlace(a.at, source); if (why) problems.push(`the answer ${i + 1} ${why}`); else good[key] = {wrong: a.wrong, at: a.at} }
    else if (typeof a?.unsure === 'string' && a.unsure.trim()) good[key] = {unsure: a.unsure}
    else problems.push(`the answer ${i + 1} is ${JSON.stringify(a)}. Use "ok", {"wrong": "what is true", "at": "File.java:31"} or {"unsure": "why"}`)
  }
  // One bad answer must not cost the good ones, so they are kept.
  const had = readJson(path.join(work, FILE), {}), same = had.commit === commit
  const byAuthor = new Set(same ? had.byAuthor ?? [] : [])
  for (const key of Object.keys(good)) by === 'author' ? byAuthor.add(key) : byAuthor.delete(key)
  fs.writeFileSync(path.join(work, FILE), JSON.stringify({commit, by: byAuthor.size ? 'author' : 'reader', ...(byAuthor.size && {byAuthor: [...byAuthor]}), texts: {...(same ? had.texts : {}), ...good}}, null, 1))
  const said = list.map((x, i) => ({...x, n: i + 1, answer: good[x.key]}))
  return {problems, taken: Object.keys(good).length, missing: said.filter((x) => answers[x.n] === undefined).length, wrong: said.filter((x) => x.answer?.wrong), unsure: said.filter((x) => x.answer?.unsure)}
}
/** How many of the texts on these pages only the author has compared. */
export const byAuthor = ({work, pages, commit}) => { const had = readJson(path.join(work, FILE), {}), own = new Set(had.commit === commit ? had.byAuthor ?? [] : []); return new Set(pages.flatMap(claimsOf).filter((c) => own.has(c.key)).map((c) => c.key)).size }

/** The pages of every version, a page that the short one takes over only once. */
export async function allPages(work) {
  const {versions = ['full', 'short']} = JSON.parse(fs.readFileSync(path.join(work, 'project.json'), 'utf8')), pages = []
  let first
  for (const v of versions) {
    const seen = await inspect(work, 'check', {browser: false, short: v === 'short', keep: true})
    if (!seen.pages) throw new Error(seen.problems.map((p) => p.text).join('\n'))
    first ??= seen
    pages.push(...seen.pages.filter((p) => !p.reused))
  }
  return {pages, source: first.source, project: first.project}
}

/** The command: facts [folder], or facts --answers <file.json> [--by author] [folder] */
export async function facts(rest, {option}) {
  const given = option('--answers'), by = option('--by') ?? 'reader', work = path.resolve(rest[0] ?? '.')
  if (!['reader', 'author'].includes(by)) throw new Error('--by is reader or author')
  const {pages, source, project} = await allPages(work)
  if (given) {
    const done = takeFacts({work, answers: JSON.parse(fs.readFileSync(given, 'utf8')), source, by})
    done.problems.forEach((x) => console.log(x))
    if (done.taken === undefined) return 1
    for (const x of done.wrong) console.log(`WRONG, page ${x.page}: "${x.text.slice(0, 100)}"\n  ${x.answer.wrong}\n  ${x.answer.at}`)
    for (const x of done.unsure) console.log(`UNSURE, page ${x.page}: "${x.text.slice(0, 100)}"\n  ${x.answer.unsure}`)
    console.log(`${done.taken} answers taken: ${done.wrong.length} wrong, ${done.unsure.length} unsure${done.missing ? `, ${done.missing} texts have no answer yet` : ''}`)
    if (done.wrong.length + done.unsure.length) console.log(`Open every place before you change a text: the reader can be mistaken too. For what is unsure, name the source, give it a mark (status: 'open') or take it out. Then run ${skill.name}.mjs facts again: it lists these texts and the ones you changed`)
    return done.problems.length || done.wrong.length || done.unsure.length || done.missing ? 1 : 0
  }
  const {file, count} = writeFacts({work, pages, commit: source.commit, repo: repoFolder(work, project)})
  console.log(count ? `${count} texts are in ${file}, page by page, with the task for the reader.\nGive this file to a fresh agent that has not written the document and can read the code. Several may share a long list, each with its own numbers.\nThen: ${skill.name}.mjs facts --answers <file.json> [folder]. If you cannot start another agent, answer yourself and add --by author` : 'Every text has been compared with the code of this commit')
  return 0
}

/** Runs with the strict check: nothing is built on texts that nobody has compared, or that are not true. */
export function checkFacts({pages, source, work, say, mode, short}) {
  if (mode !== 'build') return
  const {open, wrong, unsure} = untrue({work, pages, commit: source.commit}), again = `${skill.name}.mjs facts`
  if (open.length) say('facts', `${open.length} texts were not compared with the code. Run: ${again}`)
  // The full version has said it already.
  const own = (list) => short ? list.filter((x) => !x.page.reused) : list
  for (const x of own(wrong)) say('facts', `page ${x.page.number}: "${x.text.slice(0, 60)}" is not true: ${x.answer.wrong} (${x.answer.at}). Correct it. If the reader is mistaken, let it be compared again: ${again}`)
  for (const x of own(unsure)) say('facts', `page ${x.page.number}: nobody can tell whether "${x.text.slice(0, 60)}" is true: ${x.answer.unsure}. Name where it comes from, mark it as not clear or take it out, then run: ${again}`)
}
