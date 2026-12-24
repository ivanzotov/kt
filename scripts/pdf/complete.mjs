// What a knowledge transfer must have to be complete. Only kt uses this file.
import fs from 'node:fs'
import path from 'node:path'
import {strip} from './rules.mjs'
import {checkSurvey} from './survey.mjs'

/** The short document: what it needs, as ready pages or kinds of blocks, and why. */
const SHORT = [
  [['map'], 'who talks to whom'], [['tree'], 'where the files are'], [['sequence', 'steps'], 'the main path in order'], [['code'], 'the one function to know'],
  [['failure', 'complaints', 'whatIf'], 'what breaks and what to do'], [['ask'], 'three questions'],
]

/** Topics the strict check wants to see made by a ready page, or explained in ownDesign of project.json. */
export const EXPECTED = ['legend', 'glossary', 'stack', 'size', 'tree', 'firstFiles', 'assessment', 'questions', 'request', 'operations', 'whatIf', 'failure', 'complaints', 'walkthrough', 'priorities']

// ---- the short version

export function checkShort({kit, project, say, template}) {
  const {pages} = kit, model = fs.readFileSync(path.join(template, 'short.mjs'), 'utf8')
  // The contents and the answers come by themselves.
  const total = pages.length + 2
  if (total < 10 || total > 20) say('short', `the short document has ${total} pages, 10 to 20 are allowed. ${total > 20 ? 'Leave out what a newcomer can live without on the first day' : 'The main path or the main failure is probably missing'}`)
  if (pages[1]?.pattern !== 'essentials') say('short', 'the page after the cover must be essentials(...): the whole module in six sentences')
  if (pages.at(-1)?.pattern !== 'questions' || pages.filter((p) => p.pattern === 'questions').length !== 1) say('short', 'the last page must be questions(...), once: three questions about the main thing')
  for (const [kinds, why] of SHORT) if (!pages.some((p) => kinds.includes(p.pattern) || (!['failure', 'meet'].includes(p.pattern) && p.kinds?.some((k) => kinds.includes(k))))) say('short', `the short document has no ${kinds.join(' or ')}: ${why}`)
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
  if (left.length) say('unfinished', `the text of the sample is still there, ${left.length} times: "${left[0].slice(0, 50)}"`)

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
