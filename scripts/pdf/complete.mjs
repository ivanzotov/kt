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

/** A short document aims at 20 pages. A change with a long run, a screen, its silent stops and its limits needs a few more. */
export const SHORT_MOST = 24, SHORT_AIM = 20
/** The short document: what it needs, as ready pages or kinds of blocks, and why. */
const SHORT = [
  [['map'], 'who talks to whom'], [['tree'], 'where the files are'], [['code'], 'the one function to know'],
  [['failure', 'complaints', 'whatIf'], 'what breaks and what to do'], [['sheet'], 'one page to keep at hand: the commands, the limits, what to do when something breaks'], [['ask'], 'three questions'],
]

/** Topics the strict check wants to see made by a ready page, or explained in ownDesign of project.json. */
export const EXPECTED = ['legend', 'glossary', 'stack', 'size', 'tree', 'firstFiles', 'assessment', 'questions', 'request', 'operations', 'whatIf', 'failure', 'complaints', 'walkthrough', 'priorities', 'sheet', 'myths']

// ---- the story: the run, the ideas, the code, what goes wrong, the local start, the changes

/** Roles that may be missing for a reason in noPage of project.json. */
const MAY_MISS = ['silent', 'limits', 'before', 'myths']

export function checkReasons({project, say}) {
  for (const k of Object.keys(project.noPage ?? {})) if (!MAY_MISS.includes(k)) say('settings', `project.json: noPage["${k}"]: only ${MAY_MISS.join(', ')} may be left out for a reason`)
  for (const k of ['silent', 'before']) if (project.noPage?.[k] && !project.base) say('settings', `project.json: noPage["${k}"] is not needed: only a document about a pull request, with base in project.json, must have this page`)
}

const WORDING = JSON.parse(fs.readFileSync(new URL('./wording.json', import.meta.url), 'utf8'))

/** What a document says itself: no code, no data and no questions. */
const textsOf = (pages) => pages.filter((p) => !['questions', 'cover'].includes(p.pattern)).flatMap((p) => p.texts ?? []).filter((t) => !['code', 'example', 'shot', 'ask'].includes(t.kind)).map((t) => String(t.text ?? t.raw))

/** The different spans of time a document names, in seconds: {10: 'ten seconds'}. A made-up number, listed in numbers of project.json, is no limit. */
export function timesOf(pages, project) {
  const {units, numbers, every} = WORDING.time[project.language?.slice(0, 2)] ?? WORDING.time.en
  const unit = Object.keys(units).join('|'), found = {}
  const valueOf = (table, word) => Object.entries(table).find(([re]) => new RegExp(`^(?:${re})$`, 'iu').test(word))?.[1]
  // "10s" is a span of time, "ones" is none.
  const amount = new RegExp(`(?<![\\p{L}\\d.,:])(\\d+(?:[.,]\\d+)?|(?:${Object.keys(numbers).join('|')})(?=[\\s\u00a0-]))[\\s\u00a0-]*(${unit})(?![\\p{L}\\d])`, 'giu')
  const once = new RegExp(`(?<!\\p{L})(?:${every})\\s+(${unit})(?![\\p{L}\\d])`, 'giu')
  for (const said of textsOf(pages)) {
    for (const [whole, n, word] of said.matchAll(amount)) if (!(n in (project.numbers ?? {}))) found[(valueOf(numbers, n) ?? Number(n.replace(',', '.'))) * valueOf(units, word)] ??= whole
    for (const [whole, word] of said.matchAll(once)) found[valueOf(units, word)] ??= whole
  }
  return found
}

/** Every limit a document names: the spans of time, how often something is repeated, and what stands after "at most". */
export function limitsOf(pages, project) {
  const language = project.language?.slice(0, 2), {units, numbers} = WORDING.time[language] ?? WORDING.time.en, {most, again, times} = WORDING.limits[language] ?? WORDING.limits.en
  const number = `(\\d+(?:[.,]\\d+)?|${Object.keys(numbers).join('|')})`, end = '(?![\\p{L}\\d])', gap = '[\\s\u00a0-]+', found = timesOf(pages, project)
  const valueOf = (n) => Object.entries(numbers).find(([re]) => new RegExp(`^(?:${re})$`, 'iu').test(n))?.[1] ?? Number(n.replace(',', '.'))
  // "at most 20 orders", but not "at most one order", which is a rule, and not "at most 10 seconds", which is a time.
  const upTo = new RegExp(`(?<!\\p{L})(?:${most})${gap}${number}(?:[\\s\u00a0-]*(\\p{L}+))?`, 'giu'), time = new RegExp(`^(?:${Object.keys(units).join('|')})$`, 'iu'), often = new RegExp(`^(?:${times})$`, 'iu')
  // "5 retries", "repeats the call 5 times". "The card is charged 2 times" is a result and no limit.
  const tries = [new RegExp(`(?<![\\p{L}\\d.,:])${number}${gap}(?:${again})${end}`, 'giu'), new RegExp(`(?<!\\p{L})(?:${again})(?!\\p{L})[^.!?\\d]{0,40}?(?<!\\p{L})${number}${gap}(?:${times})${end}`, 'giu')]
  for (const said of textsOf(pages)) {
    for (const re of tries) for (const [whole, n] of said.matchAll(re)) if (!(n in (project.numbers ?? {})) && valueOf(n) !== 1) found[`repeat ${valueOf(n)}`] ??= whole
    for (const [whole, n, word = ''] of said.matchAll(upTo)) {
      if (n in (project.numbers ?? {}) || valueOf(n) === 1 || time.test(word)) continue
      const repeat = often.test(word) || new RegExp(`^(?:${again})$`, 'iu').test(word)
      found[repeat ? `repeat ${valueOf(n)}` : `most ${valueOf(n)} ${word.toLowerCase().slice(0, 4)}`] ??= whole
    }
  }
  return found
}

/** Has the step data of its own, and a place in the code: a piece of it, an endpoint, a file, a function or a class? */
const DATA = ['example', 'shot', 'binding']
const dataOf = (p) => p.pattern === 'beforeAfter' ? 2 : (p.kinds ?? []).filter((k) => DATA.includes(k)).length
function placed(p, source) {
  if (p.kinds?.some((k) => ['endpoint', 'code', 'binding'].includes(k))) return true
  const names = new Set((p.texts ?? []).flatMap((t) => [...String(t.text).matchAll(/`([^`]+)`/g)]).flatMap(([, x]) => [x, ...(x.match(/[A-Za-z_$][\w$]*/g) ?? [])]))
  const files = new Set(source.files.flatMap((f) => [path.basename(f), path.basename(f).replace(/\.[^.]+$/, ''), f]))
  return [...names].some((n) => {
    if (files.has(n)) return true
    if (!/^[A-Za-z_$][\w$]*$/.test(n)) return false
    const name = `(?<![\\w$])${n.replace(/\$/g, '\\$&')}`
    const made = new RegExp(`${name}\\s*(?:<[^>()]*>)?\\(|(?:class|interface|struct|enum|record|trait|object|module|type|def|func|fn)\\s+${name}(?![\\w$])|${name}\\s*[:=]\\s*(?:async\\s*)?(?:function|\\()`)
    return source.files.some((f) => made.test(source.text(f) ?? ''))
  })
}

/** The one real run: step by step, every step with its data and its place in the code. For a pull request with both results. */
export function checkRun({pages, project, source, say}) {
  const steps = pages.filter((p) => p.role === 'run')
  if (!steps.length) return
  if (steps.length < 2) say('story', 'the run has one page. Tell it step by step, from what comes in to what comes out: three to six pages are usual, two are the least')
  for (const p of steps) {
    if (!dataOf(p)) say('story', `"${p.title}" is a step of the run and shows no data. Add an example(...) with what comes in or out at this step, or take the role "run" away if the page is an overview`)
    // The steps of a technology happen in it, not in the files of the lab.
    if (!project.subject && !placed(p, source)) say('story', `"${p.title}" is a step of the run and does not say where in the code it happens. Name the file, the class or the function in code type`)
  }
  if (!project.base) return
  for (const side of SIDES) {
    if (side === 'before' && project.noPage?.before) continue
    if (!steps.some((p) => p.result?.includes(side))) say('story', `no step of the run shows the result ${side} the change. A document about a pull request sends the same input to the code before and after it. Mark the page that shows it: {role: 'run', result: '${side}'}, or result: ['before', 'after'] for both on one page${side === 'before' ? '. If there was nothing before, give the reason in noPage of project.json: {"before": "..."}' : ''}`)
  }
  for (const p of steps) if (p.result?.length > 1 && dataOf(p) < 2) say('story', `"${p.title}" has the results before and after the change, but only one piece of data. Show both`)
}

/** What a step of the run of a pull request shows. */
export const SIDES = ['before', 'after']

function checkStory({pages, project, source, say}) {
  const count = (role) => pages.filter((p) => p.role === role).length, excused = project.noPage ?? {}
  const need = (role, more = '') => { if (!count(role)) say('story', `no page has the role "${role}": ${ROLES[role]}${more}`) }
  const exit = (role) => `. If it is not needed, give the reason in noPage of project.json: {"${role}": "..."}`
  need('run')
  checkRun({pages, project, source, say})
  if (count('idea') < 2 || count('idea') > 5) say('story', `${count('idea')} pages have the role "idea", two to five are needed: ${ROLES.idea}`)
  if (project.base && !excused.silent) need('silent', `. A document about a pull request needs this page${exit('silent')}`)
  const limits = Object.values(limitsOf(pages, project))
  // In a document about a technology the full version and the cheat sheet have them.
  if (!project.subject && limits.length > 2 && !excused.limits) need('limits', `. The texts name ${limits.length} different ones: ${limits.slice(0, 5).map((t) => `"${t}"`).join(', ')}${exit('limits')}`)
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

// ---- what helps to remember

/** Does the document teach, and not only tell? Pages written by hand are measured by the same rules. */
export function checkTeaching({pages, say, advise, short}) {
  if (short) return
  const byId = Object.fromEntries(pages.map((p) => [p.id, p])), name = (p) => `page ${p.number} (${String(p.title).slice(0, 40)})`
  const likes = pages.filter((p) => p.pattern === 'analogy')
  if (likes.length > 1) say('teaching', `${likes.length} pages compare the system with something else: ${likes.map((p) => `"${p.title}"`).join(', ')}. Keep the one that explains most, two pictures in one head get mixed up`)
  // To try an answer before reading makes the reading stick.
  for (const o of pages.filter((p) => p.kind === 'opener')) {
    const own = pages.filter((p) => p.chapter === o.chapter && p !== o && p.id && !p.kinds?.includes('ask'))
    if (!o.asks) say('teaching', `${name(o)}: the chapter asks nothing before it starts. Add ask: ['a question the reader tries first', 'the id of the page of this chapter that answers it']`)
    else if (!own.some((p) => p.id === o.asks)) say('teaching', `${name(o)}: the page "${o.asks}" that answers the question is not in this chapter. Pages of the chapter: ${own.map((p) => p.id).join(', ') || 'none with an id'}`)
  }
  for (const p of pages.filter((x) => x.chapter > 0 && x.kinds?.length && x.kinds.every((k) => k === 'ask'))) {
    const to = (p.data ?? []).filter((d) => d.kind === 'ask').map((d) => d.to)
    const named = to.filter(Boolean)
    for (const d of (p.data ?? []).filter((x) => x.kind === 'ask')) if (d.to && d.hint && d.hint === byId[d.to]?.title) say('teaching', `${name(p)}: the link beside a question is the title of the page with the answer, so it gives the answer away. Write only where to look`)
    if (new Set(named).size < named.length) say('teaching', `${name(p)}: two questions send the reader to the same page. Ask about another page`)
    if (named.length < to.length) { advise?.(`${name(p)}: a question says in words where to look. Name the page instead, hint: '[Where to look](#its id)', then the reader gets there with one click`); continue }
    // What is asked again later is remembered.
    if (p.chapter > 2 && !to.some((id) => byId[id] && byId[id].chapter < p.chapter)) say('teaching', `${name(p)}: all questions are about chapter ${p.chapter} itself. Let one of them ask about a page of chapters 1 to ${p.chapter - 1}: what is asked again later is remembered`)
  }
}

// ---- the short version

export function checkShort({kit, project, source, say, template}) {
  const {pages} = kit, model = fs.readFileSync(path.join(template, 'short.mjs'), 'utf8')
  // The contents and the answers come by themselves. The cheat sheet repeats what the pages say, so it does not count.
  const total = pages.filter((p) => p.pattern !== 'sheet').length + 2
  if (total < 10 || total > SHORT_MOST) say('short', `the short document has ${total} pages, 10 to ${SHORT_MOST} are allowed, and 20 are enough for most. ${total > SHORT_MOST ? 'Leave out what a newcomer can live without on the first day' : 'The main path or the main failure is probably missing'}`)
  if (pages[1]?.pattern !== 'essentials') say('short', 'the page after the cover must be essentials(...): everything in six sentences')
  if (pages.at(-1)?.pattern !== 'questions' || pages.filter((p) => p.pattern === 'questions').length !== 1) say('short', 'the last page must be questions(...), once: three questions about the main thing')
  // The files of a lab need no tree.
  for (const [kinds, why] of SHORT) if (!(project.subject && kinds[0] === 'tree') && !pages.some((p) => kinds.includes(p.pattern) || kinds.includes(p.role) || (!['failure', 'meet'].includes(p.pattern) && p.kinds?.some((k) => kinds.includes(k))))) say('short', `the short document has no ${kinds.join(' or ')}: ${why}`)
  checkStory({pages, project, source, say})
  checkOrder({pages, say})
  // Both versions tell one story. A page written twice would sooner or later say two things.
  if ((project.versions ?? ['full', 'short']).includes('full')) for (const p of pages) if (p.role && !p.reused) say('story', `"${p.title}" has the role "${p.role}" and is written in short.mjs, so the full version does not have it. Move it to pages.mjs with an id and take it over: reuse('${p.id ?? '<id>'}')`)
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
    if (own.length < 3) say('chapters', `${name} has only ${own.length} pages after its opener`)
    if (count(own.at(-1), 'ask') !== 3) say('chapters', `${name} must end with a page of three questions`)
    if (own.slice(0, -2).some((p) => count(p, 'judge') === 6)) say('chapters', `${name}: the assessment stands right before the questions`)
    if (count(own.at(-2), 'judge') === 6 && !/t-warn|t-bad/.test(own.at(-2).html.replace(/<span class="from">[\s\S]*?<\/span>/g, ''))) say('chapters', `${name}: the assessment only praises. Name what could be better`)
  }
  // One honest assessment says more than six that repeat each other.
  if (!pages.some((p) => p.kinds?.filter((k) => k === 'judge').length === 6)) say('chapters', 'no chapter has an assessment: six judge blocks right before the questions, at least once')
  checkStory({pages, project, source, say})
  const has = (kind) => pages.some((p) => p.kinds?.includes(kind))
  for (const [kind, why] of [['map', 'who talks to whom'], ['sequence', 'the order of calls'], ['steps', 'a failure in time'], ...(found?.tables.length ? [['matrix', 'who does what to what']] : []), ['stat', 'the size of the module']]) if (!has(kind)) say('chapters', `there is no ${kind} in the whole document: ${why}`)
  const codePages = pages.filter((p) => p.kinds?.includes('code')).length
  if (codePages < 5) say('chapters', `${codePages} pages explain code, at least five are needed`)

  // The usual topics use the ready pages, or say why not.
  for (const name of EXPECTED) {
    const ready = pages.some((p) => p.pattern === name), own = name in (project.ownDesign ?? {})
    // Nobody can call a module without endpoints, and without tables there is nothing to read or change.
    if (name === 'request' && !found?.endpoints.length || name === 'operations' && !found?.tables.length) continue
    if (name === 'myths' && project.noPage?.myths) continue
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
  const least = Math.round(Math.min(68, limitOf(project), files.length <= 15 ? 28 : 28 + (files.length - 15) * 1.3))
  if (pages.length < least) say('coverage', `${pages.length} pages are too few for ${files.length} files, at least ${least} are expected`)
}

/** How long the full version may get. A reader finishes 100 pages. More only if the user has asked for it: then the first card says so. */
const MOST_PAGES = 100
export const limitOf = (project) => project.maxPages === 'all' ? Infinity : project.maxPages ?? MOST_PAGES
/** The full version ends where a reader still gets to the end. */
export function checkLong({kit, project, say}) {
  const limit = limitOf(project), {length} = kit.pages
  if (length > limit) say('length', `the full version has ${length} pages, the limit is ${limit}. ${project.subject ? 'Take pages out of the plans of the topics, the cards topic-1, topic-2 and so on, or leave out the rarest topic' : 'Join pages, and leave out what the reader finds in the code without help'}. Only if the user has asked for more: "pages" in cards/start.json, without cards maxPages in project.json, a number or "all"`)
}
