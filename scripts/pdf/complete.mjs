// What a knowledge transfer must have to be complete. Only kt uses this file.
import fs from 'node:fs'
import path from 'node:path'
import {strip} from './rules.mjs'
import {checkSurvey} from './survey.mjs'

/** What a page is for in the story, see Structure in references/document.md. Any blocks can fill it. */
export const ROLES = {
  run: 'one step of the one real run, with its data and its place in the code',
  idea: 'one idea without which the behaviour looks strange: how it works, why, what breaks without it',
  silent: 'every place where the work can stop and the user is not told: where it is in the code, what the data looks like then, where the cause can be seen',
  limits: 'every timeout, retry and limit in one place',
  local: 'how to start it on your own computer',
  change: 'frequent changes: what to edit, what else is affected, which test proves it',
}

/** The short document: what it needs, as ready pages or kinds of blocks, and why. */
const SHORT = [
  [['map'], 'who talks to whom'], [['tree'], 'where the files are'], [['code'], 'the one function to know'],
  [['failure', 'complaints', 'whatIf'], 'what breaks and what to do'], [['ask'], 'three questions'],
]

/** Topics the strict check wants to see made by a ready page, or explained in ownDesign of project.json. */
export const EXPECTED = ['legend', 'glossary', 'stack', 'size', 'tree', 'firstFiles', 'assessment', 'questions', 'request', 'operations', 'whatIf', 'failure', 'complaints', 'walkthrough', 'priorities']

// ---- the story: the run, the ideas, the code, what goes wrong, the local start, the changes

/** Roles that may be missing for a reason in noPage of project.json. */
const MAY_MISS = ['silent', 'limits']

export function checkReasons({project, say}) {
  for (const k of Object.keys(project.noPage ?? {})) if (!MAY_MISS.includes(k)) say('settings', `project.json: noPage["${k}"]: only ${MAY_MISS.join(' and ')} may be left out for a reason`)
  if (project.noPage?.silent && !project.base) say('settings', 'project.json: noPage["silent"] is not needed: only a document about a pull request, with base in project.json, must have this page')
}

const WORDING = JSON.parse(fs.readFileSync(new URL('./wording.json', import.meta.url), 'utf8'))

/** The different spans of time a document names, in seconds: {10: 'ten seconds'}. A made-up number, listed in numbers of project.json, is no limit. */
export function timesOf(pages, project) {
  const {units, numbers, every} = WORDING.time[project.language?.slice(0, 2)] ?? WORDING.time.en
  const unit = Object.keys(units).join('|'), found = {}
  const valueOf = (table, word) => Object.entries(table).find(([re]) => new RegExp(`^(?:${re})$`, 'iu').test(word))?.[1]
  const amount = new RegExp(`(?<![\\p{L}\\d.,:])(\\d+(?:[.,]\\d+)?|${Object.keys(numbers).join('|')})[\\s\u00a0-]*(${unit})(?![\\p{L}\\d])`, 'giu')
  const once = new RegExp(`(?<!\\p{L})(?:${every})\\s+(${unit})(?![\\p{L}\\d])`, 'giu')
  for (const {raw, text, kind} of pages.filter((p) => !['questions', 'cover'].includes(p.pattern)).flatMap((p) => p.texts ?? [])) {
    if (['code', 'example', 'shot', 'ask'].includes(kind)) continue
    const said = String(text ?? raw)
    for (const [whole, n, word] of said.matchAll(amount)) if (!(n in (project.numbers ?? {}))) found[(valueOf(numbers, n) ?? Number(n.replace(',', '.'))) * valueOf(units, word)] ??= whole
    for (const [whole, word] of said.matchAll(once)) found[valueOf(units, word)] ??= whole
  }
  return found
}

function checkStory({pages, project, say}) {
  const count = (role) => pages.filter((p) => p.role === role).length, excused = project.noPage ?? {}
  const need = (role, more = '') => { if (!count(role)) say('story', `no page has the role "${role}": ${ROLES[role]}${more}`) }
  const exit = (role) => `. If it is not needed, give the reason in noPage of project.json: {"${role}": "..."}`
  need('run')
  if (count('idea') < 2 || count('idea') > 5) say('story', `${count('idea')} pages have the role "idea", two to five are needed: ${ROLES.idea}`)
  if (project.base && !excused.silent) need('silent', `. A document about a pull request needs this page${exit('silent')}`)
  const times = Object.values(timesOf(pages, project))
  if (times.length > 2 && !excused.limits) need('limits', `. The texts name ${times.length} different ones: ${times.slice(0, 5).map((t) => `"${t}"`).join(', ')}${exit('limits')}`)
  need('local')
  need('change')
}

/** The place of a page in the short version. A page without a place may stand anywhere. */
const ORDER = ['who talks to whom', 'the run', 'an idea', 'the code', 'what goes wrong', 'the local start', 'the changes']
function checkOrder({pages, say}) {
  const map = pages.find((p) => !p.role && p.kinds?.includes('map'))
  const place = (p) => ({run: 1, idea: 2, silent: 4, limits: 4, local: 5, change: 6})[p.role] ?? (p === map ? 0 : ['failure', 'complaints', 'whatIf'].includes(p.pattern) ? 4 : p.pattern === 'tree' || p.kinds?.includes('code') ? 3 : undefined)
  const told = pages.map((page) => ({page, at: place(page)})).filter((x) => x.at !== undefined)
  // Either some pages stand too early or others too late. Name the fewer ones.
  const least = (list) => list.length ? list.reduce((a, b) => b.at < a.at ? b : a) : undefined
  const early = told.flatMap((x, i) => { const y = least(told.slice(i + 1).filter((y) => y.at < x.at)); return y ? [[x, y]] : [] })
  const late = told.flatMap((x, i) => { const y = told.slice(0, i).find((y) => y.at > x.at); return y ? [[y, x]] : [] })
  for (const [first, second] of early.length <= late.length ? early : late) say('story', `"${first.page.title}" (${ORDER[first.at]}) stands before "${second.page.title}" (${ORDER[second.at]}). Swap them: ${ORDER[second.at]} comes first, then ${ORDER[first.at]}`)
}

// ---- the short version

export function checkShort({kit, project, say, template}) {
  const {pages} = kit, model = fs.readFileSync(path.join(template, 'short.mjs'), 'utf8')
  // The contents and the answers come by themselves.
  const total = pages.length + 2
  if (total < 10 || total > 20) say('short', `the short document has ${total} pages, 10 to 20 are allowed. ${total > 20 ? 'Leave out what a newcomer can live without on the first day' : 'The main path or the main failure is probably missing'}`)
  if (pages[1]?.pattern !== 'essentials') say('short', 'the page after the cover must be essentials(...): the whole module in six sentences')
  if (pages.at(-1)?.pattern !== 'questions' || pages.filter((p) => p.pattern === 'questions').length !== 1) say('short', 'the last page must be questions(...), once: three questions about the main thing')
  for (const [kinds, why] of SHORT) if (!pages.some((p) => kinds.includes(p.pattern) || kinds.includes(p.role) || (!['failure', 'meet'].includes(p.pattern) && p.kinds?.some((k) => kinds.includes(k))))) say('short', `the short document has no ${kinds.join(' or ')}: ${why}`)
  checkStory({pages, project, say})
  checkOrder({pages, say})
  const judged = pages.filter((p) => p.pattern === 'assessment').length
  if (judged > 1) say('short', `${judged} assessments are too many for a short document. Take the one list of priorities instead`)
  const titles = pages.map((p) => p.title)
  for (const t of new Set(titles.filter((x, i) => titles.indexOf(x) !== i))) say('short', `two pages have the title "${t}"`)
  const texts = new Set([...model.matchAll(/'((?:[^'\\]|\\.){24,})'/g)].map((m) => m[1]))
  const left = pages.flatMap((p) => p.texts.map((t) => t.raw)).filter((raw) => texts.has(raw))
  if (left.length) say('unfinished', `the text of the sample is still in short.mjs, ${left.length} times: "${left[0].slice(0, 50)}"`)
  const samples = fs.readdirSync(path.join(template, 'art')).map((f) => fs.readFileSync(path.join(template, 'art', f), 'utf8'))
  if (kit.used.arts.some((a) => fs.existsSync(path.join(kit.work, a.file)) && samples.includes(fs.readFileSync(path.join(kit.work, a.file), 'utf8')))) say('unfinished', 'an illustration of the sample is still in use')
}

// ---- nothing is forgotten

export function checkComplete({kit, project, work, source, say, template, found}) {
  const {pages, used} = kit
  const chapters = pages.filter((p) => p.kind === 'opener').map((o) => ({opener: o, pages: pages.filter((p) => p.chapter === o.chapter && p !== o)}))
  if (chapters.length !== 7) say('chapters', `the document has ${chapters.length} chapters, seven are needed: purpose and size, user scenarios, black box, internals, rules and failures, reading the code, practice`)
  for (const {opener, pages: own} of chapters) {
    const name = `chapter ${opener.chapter}`, count = (p, kind) => p?.kinds.filter((k) => k === kind).length ?? 0
    if (own.length < 4) say('chapters', `${name} has only ${own.length} pages after its opener`)
    if (count(own.at(-1), 'ask') !== 3) say('chapters', `${name} must end with a page of three questions`)
    if (opener.chapter < 7 && count(own.at(-2), 'judge') !== 6) say('chapters', `${name}: the page before the questions must be the assessment, six judge blocks`)
    if (count(own.at(-2), 'judge') === 6 && !/t-warn|t-bad/.test(own.at(-2).html.replace(/<span class="from">[\s\S]*?<\/span>/g, ''))) say('chapters', `${name}: the assessment only praises. Name what could be better`)
  }
  checkStory({pages, project, say})
  const has = (kind) => pages.some((p) => p.kinds?.includes(kind))
  for (const [kind, why] of [['map', 'who talks to whom'], ['sequence', 'the order of calls'], ['steps', 'a failure in time'], ['matrix', 'who does what to what'], ['stat', 'the size of the module']]) if (!has(kind)) say('chapters', `there is no ${kind} in the whole document: ${why}`)
  const codePages = pages.filter((p) => p.kinds?.includes('code')).length
  if (codePages < 5) say('chapters', `${codePages} pages explain code, at least five are needed`)

  // The usual topics use the ready pages, or say why not.
  for (const name of EXPECTED) {
    const ready = pages.some((p) => p.pattern === name), own = name in (project.ownDesign ?? {})
    if (!ready && !own) say('ready', `no page is made with ${name}(...). Use it, or explain in ownDesign of project.json why this document needs another page or none`)
    if (ready && own) say('ready', `project.json: ownDesign["${name}"] is not needed, ${name}(...) is in use`)
  }

  const titles = pages.map((p) => p.title)
  for (const t of new Set(titles.filter((x, i) => titles.indexOf(x) !== i))) say('chapters', `two pages have the title "${t}"`)
  const arts = used.arts.map((a) => fs.existsSync(path.join(work, a.file)) ? fs.readFileSync(path.join(work, a.file), 'utf8') : a.file)
  if (new Set(arts).size < arts.length) say('art', 'the cover and every chapter need an illustration of their own')
  const samples = fs.readdirSync(path.join(template, 'art')).map((f) => fs.readFileSync(path.join(template, 'art', f), 'utf8'))
  if (arts.some((a) => samples.includes(a))) say('unfinished', 'an illustration of the sample is still in use')

  const texts = new Set([...fs.readFileSync(path.join(template, 'pages.mjs'), 'utf8').matchAll(/'((?:[^'\\]|\\.){24,})'/g)].map((m) => m[1]))
  const left = pages.flatMap((p) => p.texts.map((t) => t.raw)).filter((raw) => texts.has(raw))
  if (left.length) say('unfinished', `the text of the sample is still there, ${left.length} times: ${[...new Set(left)].slice(0, 12).map((x) => `"${x.slice(0, 50)}"`).join(', ')}. Is a sentence yours and the same by chance? Say it more exactly`)

  // Every file of the module is named somewhere.
  const files = source.scope.filter((f) => !(f in (project.leaveOut ?? {})))
  if (source.scope.length > 100) say('coverage', `the module has ${source.scope.length} files. Over 100, split it into several documents`)
  const everything = pages.map((p) => strip(p.html)).join(' ')
  const lost = files.filter((f) => !new RegExp(`(?<![\\w])${path.basename(f).replace(/\.[^.]+$/, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\w])`).test(everything))
  for (const f of lost) say('coverage', `the document never mentions ${f}. Name it, or explain in leaveOut of project.json why not`)
  // Nor an endpoint or a table that a script can find.
  if (found) checkSurvey({found, shown: everything, project, say})
  const least = Math.round(Math.min(68, files.length <= 15 ? 28 : 28 + (files.length - 15) * 1.3))
  if (pages.length < least) say('coverage', `${pages.length} pages are too few for ${files.length} files, at least ${least} are expected`)
}
