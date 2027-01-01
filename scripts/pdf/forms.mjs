// The cards of a knowledge transfer about code: what each one asks, how much fits, and which page it becomes.
// The limits are those of the page: a card filled to the last character still fits, and a test keeps it so.
import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import {CHAPTER_SCENES, CODE_SCENES, OBJECTS, draw, drawTopicArt} from './art.mjs'
import {block, each, group, iconsOf, label, many, pick, put, raw, say, seenLength, setProject, yes} from './cards.mjs'
import {libraries} from './claims.mjs'
import {QUOTE_WORDS, git, notQuoted, repoFolder} from './facts.mjs'
import {iconsFor, iconsForGoal} from './signs.mjs'
import {ICONS, boxAt, nearest, route} from './kit.mjs'
import {crossings} from './logic.mjs'
import {brokenRows} from './patterns.mjs'
import {skill} from './skill.mjs'
import {SHORT_AIM} from './complete.mjs'
import {TEST} from './survey.mjs'
import {noPlace} from './truth.mjs'

/** The blocks that the drawn pages use. */
export const BLOCKS = ['assessment', 'bars', 'beforeAfter', 'chapter', 'code', 'complaints', 'cover', 'analogy', 'endpoint', 'essentials', 'example', 'failure', 'firstFiles', 'fork', 'glossary', 'legend', 'list', 'map', 'myths', 'note', 'notes', 'operations', 'page', 'panel', 'priorities', 'questions', 'quote', 'request', 'reuse', 'screenData', 'sequence', 'sheet', 'shot', 'size', 'stack', 'stat', 'steps', 'table', 'text', 'tile', 'tree', 'walkthrough', 'whatIf']

/** Fixed words of the drawn pages. They stand beside the words of the engine, so nobody has to read or compare them again. */
export const WORDS = {
  en: {decidedAt: 'It is written here', whereToLook: 'Where to look for answer', codeDoes: 'What the code does', wasSo: 'Before the change', isSo: 'After the change', comesIn: 'What comes in', comesOut: 'What comes out', atThisStep: 'What happens for the user', whySo: 'Why it is done this way', withoutIt: 'What breaks without it',
    limitHeads: ['Limit', 'Value', 'What happens then', 'Where it is set'], silentHeads: ['Where the work stops', 'Place in the code', 'What the data looks like', 'Where the cause is seen'],
    changeHeads: ['Change', 'What to edit', 'What else is affected', 'What proves it'], outsideHeads: ['Entry', 'When it is used', 'What comes back'], stateHeads: ['What is kept', 'What one entry means', 'Who changes it'],
    restHeads: ['File', 'What it does'], restTitle: 'What the other files do', startsIn: 'Start both commands in the main folder of the project.', youSee: 'What you should see', replaced: 'What is not real there', actionHead: 'Action',
    gradeGood: 'It can stay as it is', gradeBetter: 'It works, but costs time or care', gradeChange: 'It can do harm and should be repaired',
    originRun: 'Somebody ran it and kept the record', originRead: 'It stands in the code of this commit', originDoc: 'A document or a comment says it', originIdea: 'The author of this document proposes it',
    statFiles: 'source files', statLines: 'lines of code', statTests: 'test files', statFolders: 'folders', statParts: 'main parts', largest: 'Lines of code, the largest files first',
    chapters: ['Purpose and size', 'One real run', 'What others see of it', 'The ideas inside', 'Rules and failures', 'Reading the code', 'Practice']},
  ru: {decidedAt: 'Это описано здесь', whereToLook: 'Где искать ответ', codeDoes: 'Что делает код', wasSo: 'До изменения', isSo: 'После изменения', comesIn: 'Что приходит', comesOut: 'Что получается', atThisStep: 'Что происходит у пользователя', whySo: 'Почему сделано так', withoutIt: 'Что сломается без этого',
    limitHeads: ['Ограничение', 'Значение', 'Что происходит потом', 'Где задано'], silentHeads: ['Где работа останавливается', 'Место в коде', 'Как выглядят данные', 'Где видна причина'],
    changeHeads: ['Изменение', 'Что править', 'Что ещё затронуто', 'Чем проверить'], outsideHeads: ['Вход', 'Когда используется', 'Что возвращается'], stateHeads: ['Что хранится', 'Что значит одна запись', 'Кто её меняет'],
    restHeads: ['Файл', 'Что он делает'], restTitle: 'Что делают остальные файлы', startsIn: 'Обе команды запускайте в главной папке проекта.', youSee: 'Что вы увидите', replaced: 'Что там ненастоящее', actionHead: 'Действие',
    gradeGood: 'Можно оставить как есть', gradeBetter: 'Работает, но требует времени или внимания', gradeChange: 'Может навредить, нужно исправить',
    originRun: 'Это запустили и сохранили запись', originRead: 'Это видно в коде этого коммита', originDoc: 'Об этом говорит документ или комментарий', originIdea: 'Это предлагает автор документа',
    statFiles: 'файлов с кодом', statLines: 'строк кода', statTests: 'файлов с тестами', statFolders: 'папок', statParts: 'главных частей', largest: 'Строки кода в самых больших файлах',
    chapters: ['Назначение и размер', 'Один настоящий запуск', 'Что видно снаружи', 'Идеи внутри', 'Правила и сбои', 'Чтение кода', 'Практика']},
}

// ---- fields that many cards have

export const TITLE = (what) => label(56, `The main thought of the page as a sentence, like "The order is saved only after the payment". ${what}`, {least: 14})
export const STATUS = group({is: pick(['problem', 'open', 'intended', 'solved'], 'problem: it is so today and should be repaired. open: nobody has said whether it is meant. intended: a comment or a document says so. solved: it was so before'), at: raw('for intended: where it is said, like "docs/decisions.md:12" or "File.java:31"', {optional: true})}, 'Is it a mistake or a decision?')
/** Words of somebody else, copied letter by letter. */
export const QUOTE = (what) => raw(`${what}, copied letter by letter, at most ${QUOTE_WORDS} words. Only if they say why`, {optional: true, lines: 4, wide: 240})
/** A card with a reason in its own words (why) or in the words of a source (quote, at the place `at`). */
export const checkQuote = (c, at, source, name) => [!c.why && !c.quote && 'why is empty. Give the reason in your words, or the words of the source in quote',
  c.quote && !at && `quote needs ${name}: the place where these words stand`, c.quote && at && !noPlace(at, source) && notQuoted(c.quote, at, source) && `quote: ${notQuoted(c.quote, at, source)}`,
  c.quote && c.quote.trim().split(/\s+/).length > QUOTE_WORDS && `quote: ${c.quote.trim().split(/\s+/).length} words, at most ${QUOTE_WORDS}. Take the sentence that says it`]
export const statusOf = (s) => s && (s.is === 'intended' ? ['intended', s.at] : s.is)
export const CODE = (least, most) => group({file: raw('the path of the file in the project'), lines: raw(`the lines to show, like "31-46" or "31-36, 40-44". ${least} to ${most} in all with one more for every gap, whole statements`)}, 'A piece of the real code. The skill reads the lines itself')
const linesOf = (s) => String(s).split(',').map((x) => x.trim()).filter(Boolean)

export const checkStatus = (s, source, where) => s?.is === 'intended' && (!s.at ? `${where}: "intended" needs at: the place where somebody has decided it. If there is none, the answer is "open"` : (noPlace(s.at, source) && `${where} ${noPlace(s.at, source)}`))
/** A piece of code: does the file exist, are the lines there, do they fit? */
export function checkCode(c, source, least, most, where = 'code') {
  const file = source.files.find((f) => f === c.file) ?? source.files.filter((f) => f.endsWith('/' + c.file))[0]
  if (!file) return `${where}.file: there is no file "${c.file}". Files: ${source.files.filter((f) => !TEST.test(f)).slice(0, 14).join(', ')}`
  const total = source.read(file)?.length ?? 0, parts = linesOf(c.lines).map((p) => p.split('-').map(Number))
  if (!parts.length || parts.some(([a, b = a]) => !(a > 0) || !(b >= a) || b > total)) return `${where}.lines: "${c.lines}" is wrong, the file has ${total} lines`
  const n = parts.reduce((sum, [a, b = a]) => sum + b - a + 1, 0) + parts.length - 1
  // A long line goes on in the next row and needs its room.
  const long = parts.reduce((sum, [a, b = a]) => sum + source.read(file).slice(a - 1, b).reduce((k, l) => k + brokenRows(l), 0), 0)
  c.file = file
  if (n < least) return `${where}.lines: ${n} lines, at least ${least} are needed. Take the lines around them, or a second place in this file that belongs to it: "31-36, 52-58"`
  return n + long > most ? `${where}.lines: ${n} lines${long ? ` and ${long} more because long ones are broken` : ''}, at most ${most} fit. Take the lines that matter and leave out what stands between them: "31-36, 40-44"` : ''
}
/** How many lines a piece takes in half a page: a long line goes on in the next one. */
const tall = (text) => text.split('\n').reduce((n, l) => n + Math.ceil(Math.max(1, l.length) / 58), 0)
/** Both pieces of a contrast stand side by side, so they have the same height: both up to four lines, or both five to eight. */
export function checkContrast(c, source) {
  const wrong = checkCode(c.right, source, 1, 8, 'right')
  if (wrong) return wrong
  const [a, b] = [c.wrong, pieceOf(c.right, source)].map(tall)
  if (Math.max(a, b) > 8) return `${a > b ? 'wrong' : 'right.lines'}: ${Math.max(a, b)} lines with the long ones that are broken, at most 8 fit`
  return (a > 4) !== (b > 4) && `wrong has ${a} lines and right has ${b}. Show two pieces of about the same length: both up to four lines, or both five to eight`
}
/** The lines of a file as they stand there, without the space they share on the left. A gap is marked. */
export function pieceOf(code, source) {
  const all = source.read(code.file) ?? [], rows = linesOf(code.lines).flatMap((p, i) => { const [a, b = a] = p.split('-').map(Number); return [...(i ? ['…'] : []), ...all.slice(a - 1, b)] })
  const cut = Math.min(...rows.filter((r) => r.trim() && r !== '…').map((r) => r.match(/^\s*/)[0].length))
  return rows.map((r) => r === '…' ? r : r.slice(cut)).join('\n')
}
const LANG = {js: 'javascript', mjs: 'javascript', cjs: 'javascript', jsx: 'javascript', ts: 'typescript', tsx: 'typescript', java: 'java', py: 'python', sql: 'sql', sh: 'bash', yml: 'yaml', yaml: 'yaml', json: 'json', xml: 'xml', html: 'html'}
export const langOf = (file) => LANG[path.extname(file).slice(1)] ?? 'text'
export const inside = (lines, n) => linesOf(lines).some((p) => { const [a, b = a] = p.split('-').map(Number); return n >= a && n <= b })
export const checkNotes = (notes, lines, where = 'notes') => notes.map((x, i) => inside(lines, Number(x.line)) ? '' : `${where}[${i + 1}].line: ${x.line} is not among the lines you show (${lines})`)
/** Does a text name something of the code? */
const naming = (texts) => texts.some((t) => /`[^`]+`/.test(String(t)))

// ---- the questions

const USUAL = {about: 'essentials', words: 'glossary', whatif: 'whatIf', files: 'firstFiles', findings: 'assessment', repairs: 'priorities', stack: 'stack', tree: 'tree', complaints: 'complaints'}
/** The pages a question can send the reader to: [{id, title, chapter}]. chapters: which cards stand in which chapter. */
export function pagesOf({good, words}, chapters, first = true) {
  const title = (id, n) => (/^t\d+-\d+$/.test(id) ? good[`topic-${id.match(/\d+/)[0]}`]?.pages?.[n - 1]?.title : id.startsWith('step-') ? good.run?.steps?.[n - 1] : id.startsWith('idea-') ? good.ideas?.ideas?.[n - 1] : good[id].title) || words.titles?.[USUAL[id]] || id
  return Object.keys(good).flatMap((id) => {
    const [, name, n] = id.match(/^(.+?)(?:-(\d+))?$/), at = id === 'about' ? (first ? 0 : -1) : chapters.findIndex((list) => list.includes(name) || name === 'idea' && list.includes('insight')) + 1
    return (at > 0 || !at && id === 'about') && !good[id].none ? [{id: id.replace(/^step-/, 'run-'), title: String(title(id, Number(n))).replace(/`/g, ''), chapter: at}] : []
  }).filter((p) => p.id !== 'sheet')
}
/** The first page of a chapter. Goals like "Explain it in two minutes" are true for many documents. */
export function chapterForm(chapters, example) {
  const own = (all) => pagesOf(all, chapters(all), false).filter((p) => p.chapter === all.n), list = (pages) => pages.map((p) => `${p.id} (${p.title})`).join('; ')
  return {mayRepeat: true, plain: true, example,
    ask: (all) => [`The first page of chapter ${all.n}, "${all.words.chapters[all.n - 1]}": its one idea, what the reader can do afterwards, and one question to think about before reading on.`,
      'The question asks for a guess, not for knowledge: "What do you expect to happen when…?" A page of this chapter gives the answer, the more surprising the better.', `Pages of this chapter: ${list(own(all))}`],
    fields: {text: say(150, 'the idea of the chapter'), goals: many(3, 3, label(58, 'starts with a verb: "Choose the file to read first"'), 'What the reader can do after it'),
      ask: label(100, 'a question the reader tries to answer before reading the chapter', {least: 20}), answer: raw('the id of the page of this chapter that answers it, from the list above')},
    check: (c, all) => [!all.open && !own(all).some((p) => p.id === c.answer) && `answer: there is no page "${c.answer}" in this chapter. Pages: ${list(own(all))}`, !/[?？]$/.test(c.ask) && 'ask: a question ends with a question mark'],
  }
}

/** Which versions of the document are made. An empty field leaves what project.json has: both in a new folder, and in an older one what was made there. */
export const VERSIONS = pick(['both', 'full', 'short'], 'only if the user has asked for one of them: full or short. Empty: both in one document, a short version of about twenty pages and the full one', {optional: true})
export const versionsOf = (wish, had) => wish ? {both: ['full', 'short'], full: ['full'], short: ['short']}[wish] : had ?? ['full', 'short']
export const LENGTH = raw('only if the user has asked for another length: the number of pages, or all for no limit. Empty: at most 100 pages', {optional: true})
export const checkLength = (wish) => { const s = String(wish ?? '').trim(); return s && s !== 'all' && !(/^\d+$/.test(s) && +s >= 40) && 'pages: a number from 40 on, or all for no limit. For less take the short version' }
/** For project.json: a number, 'all', or nothing for the usual limit. */
export const lengthOf = (wish) => { const s = String(wish ?? '').trim(); return !s ? undefined : s === 'all' ? s : +s }
/** A version that nobody wants has no file, if the file is still the one of the sample. */
export function dropSample(work, versions) {
  for (const [v, f] of [['full', 'pages.mjs'], ['short', 'short.mjs']]) {
    const file = path.join(work, f)
    if (!versions.includes(v) && fs.existsSync(file) && fs.readFileSync(file, 'utf8') === fs.readFileSync(path.join(skill.template, f), 'utf8')) fs.rmSync(file)
  }
}

/** Three questions, each with the page that answers it. chapters: () => the chapters of this kind of document. */
/** first: is the page with the summary in this document? In a document about code only the short version has it.
    short: () => the forms whose pages the short version can have, its questions send the reader only to them. */
export function asking(chapters, short, first = () => true) {
  const inShort = (id) => short().some((name) => name === 'code' ? id === 'code-1' : name === id || {step: /^run-/, idea: /^idea-/, insight: /^idea-/}[name]?.test(id))
  const known = (own) => pagesOf(own, chapters(own), first(own.n)).filter((p) => own.n || p.id === 'about' || inShort(p.id)), list = (pages) => pages.map((p) => `${p.id} (${p.title})`).join('; ') || 'none yet'
  return {
    plain: true,
    ask: (own) => { const {n, words} = own, pages = known(own)
      return [n === 0 ? 'Three questions about the main thing: why it exists, where to look, what happens in the main failure.' : `Three questions for chapter ${n}, "${words.chapters[n - 1]}".`,
        'They test whether the reader can use what they have read: a situation and a decision, nothing to learn by heart. The page you name in "from" must hold the answer.',
        ...(n === 0 ? [`Pages: ${list(pages)}`] : [`Pages of this chapter: ${list(pages.filter((p) => p.chapter === n))}`, ...(n > 1 ? [`Pages of earlier chapters: ${list(pages.filter((p) => p.chapter < n))}`] : []),
          ...(n > 2 ? ['One of the three asks about a page of an earlier chapter: what is asked again later is remembered.'] : [])])] },
    fields: {questions: many(3, 3, group({question: label(125, 'a situation and a question'), from: raw('the id of the page that holds the answer, from the lists above. Three different pages', {optional: true}), hint: label(60, 'only if no page can be named: where in the document to look', {optional: true}), answer: label(48, 'the short answer'), why: say(100, 'the explanation')}))},
    check: (c, own) => { const pages = known(own), n = own.n
      if (own.open) return []
      return [...c.questions.flatMap((q, i) => [!q.from && !q.hint && `questions[${i + 1}].from is empty. Pages: ${list(pages.filter((p) => !n || p.chapter <= n))}`,
        q.from && !pages.some((p) => p.id === q.from) && `questions[${i + 1}].from: there is no page "${q.from}". Pages: ${list(pages.filter((p) => !n || p.chapter <= n))}`,
        q.from && n > 0 && pages.find((p) => p.id === q.from)?.chapter > n && `questions[${i + 1}].from: "${q.from}" stands in a later chapter, the reader has not seen it yet`,
        q.from && c.questions.findIndex((x) => x.from === q.from) < i && `questions[${i + 1}].from: "${q.from}" is named twice. Ask about another page`]),
        n > 2 && c.questions.every((q) => q.from) && !c.questions.some((q) => pages.find((p) => p.id === q.from)?.chapter < n) && `questions: all three are about chapter ${n} itself. Let one of them ask about a page of chapters 1 to ${n - 1}: ${list(pages.filter((p) => p.chapter < n))}`] },
  }
}

// ---- pieces of pages

const partsOf = (good) => Object.fromEntries(good.start.parts.map((x) => [x.name, x.what]))

/** The name of a part keeps its colour wherever it is a title. */
export const toneOf = (title, project, usual = 'none') => {
  const name = String(title ?? '').replace(/`/g, ''), parts = project.parts ?? {}
  if (parts[name]) return parts[name].tone ?? usual
  const named = Object.keys(parts).filter((p) => new RegExp(`(?<![\\p{L}\\d])${p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\d])`, 'u').test(name))
  return named.length === 1 ? parts[named[0]].tone ?? usual : usual
}
/** Icons that the skill puts on its own pages. A part cannot have them, an icon of a part means only this part. */
export const OWN_SIGNS = ['compass', 'path', 'question', 'warning', 'info', 'check-circle', 'shield-check', 'eye', 'user', 'code', 'files', 'file-text', 'test-tube', 'stack', 'folder-open', 'list-checks', 'terminal-window', 'timer', 'warning-circle', 'x-circle', 'lightbulb', 'wrench', 'clock', 'bug', 'plugs-connected', 'fire', 'scales', 'package', 'flask', 'cube', 'git-fork']
/** An icon of a part stands for this part on every page, so it is chosen first: by its name, or by the author. */
export const partIcons = (s) => { const found = iconsOf(s.parts.map((x) => x.name), {language: s.language}, {quiet: true, taken: [...OWN_SIGNS, ...s.parts.map((x) => x.icon).filter(Boolean)]}); return s.parts.map((x, i) => x.icon || found[i]) }
export const checkParts = (s) => partIcons(s).flatMap((icon, i, all) => {
  const own = `parts[${i + 1}].icon`, name = s.parts[i].name
  if (!icon) return [`${own}: no icon belongs to the word "${name}". Choose one of these: ${Object.entries(ICONS).filter(([n]) => !OWN_SIGNS.includes(n) && !n.startsWith('number-circle')).map(([n, m]) => `${n} (${m})`).join(', ')}`]
  if (!ICONS[icon]) return [`${own}: there is no icon "${icon}". Close: ${nearest(icon, Object.keys(ICONS))}`]
  if (OWN_SIGNS.includes(icon)) return [`${own}: "${icon}" has a meaning of its own on many pages. Take another one`]
  return all.indexOf(icon) < i ? [`${own}: "${icon}" belongs to another part already`] : []
})
export const tilesOf = (items, project) => { const free = items.filter((x) => !x.icon), found = iconsOf(free.map((x) => x.title), project, {taken: items.map((x) => x.icon).filter(Boolean), texts: free.map((x) => x.text)}), icons = items.map((x) => x.icon ?? found[free.indexOf(x)]); return items.map((x, i) => [x.w ?? 4, x.h ?? 3, block('tile', {icon: x.icon ?? icons[i], tone: x.tone ?? toneOf(x.title, project), title: x.title, text: x.text, small: x.small, status: x.status})]) }
export const listOf = (items, project, tone = 'none') => { const icons = iconsOf(items.map((x) => x.title), project); return block('list', items.map((x, i) => [icons[i], {title: x.title, text: x.text, status: statusOf(x.status)}, toneOf(x.title, project, tone)]), {tone, even: true}) }
/** A table, or a list when there are too few rows to compare. rows: [[title, ...cells], ...]. What does not fit goes on on the next page. */
export function tables(id, title, heads, rows, widths, options, project) {
  // A line of a cell holds about as many letters as its column is wide; the first one gives a part of it to the icon. Words go to the next line as a whole.
  const linesIn = (text, room) => { let lines = 1, used = 0; for (const w of String(text).replace(/\]\([^)]*\)/g, '').replace(/[`*[]/g, '').split(/\s+/)) { if (used && used + 1 + w.length > room) { lines++; used = 0 } used += (used ? 1 : 0) + w.length; while (used > room) { lines++; used -= room } } return lines }
  const linesOf = (r) => Math.max(...r.map((x, k) => linesIn(x, Math.floor((1344 * widths[k] / 100 - (k ? 24 : 60)) / (/`/.test(x) ? 10.4 : 9.4)))))
  // All rows get the same height, in steps of 8, and a row needs 6 px above and below its text.
  const high = (n) => Math.floor(488 / n / 8) * 8, need = (r) => linesOf(r) * 28 + 12, letters = (r) => r.reduce((n, x) => n + seenLength(x), 0), most = 1350
  const fits = (p) => p.length <= 8 && p.every((r) => need(r) <= high(p.length)) && p.reduce((n, x) => n + letters(x), 0) <= most
  const pages = [[]]
  for (const r of rows) {
    const now = [...pages.at(-1), r]
    if (!fits(now)) pages.push([r])
    else pages[pages.length - 1] = now
  }
  // Pages of about the same length look better than a full one and a rest: a page with fewer rows takes the last ones of the page before it.
  for (let i = pages.length - 1; i > 0; i--) while (pages[i - 1].length - pages[i].length > 1 && fits([pages[i - 1].at(-1), ...pages[i]])) pages[i].unshift(pages[i - 1].pop())
  return pages.map((own, i) => {
    const icons = iconsOf(own.map((r) => r[0]), project, {texts: own.map((r) => r.slice(1).join(' '))}), name = pages.length > 1 ? `${title}, ${i + 1}` : title
    return {id: i ? `${id}-${i + 1}` : id, src: put('page', name, {...options, id: i ? `${id}-${i + 1}` : id}, [12, 6, own.length < 3
      ? block('panel', {title: heads[0], icon: 'list-checks', tone: 'none'}, own.length < 2 ? block('text', own[0].join('. ')) : block('list', own.map((r, n) => [icons[n], {title: r[0], text: r.slice(1).join('. ')}, toneOf(r[0], project)]), {tone: 'none', even: true}))
      : block('table', heads, own.map((r, n) => [[icons[n], r[0], toneOf(r[0], project)], ...r.slice(1)]), widths)])}
  })
}
const LONG = /^(limits|silent|change|outside|state|rest|words|choice|pieces|settings|safety|uses|next)(-\d+)?$/
/** Pages on which one table goes on. */
export const seriesOf = ({id = ''}) => id.match(LONG)?.[1] ?? id.match(/^(t\d+-\d+)(-\d+)?$/)?.[1]

/** Finds a place for every name of a map: neighbours on the left, the parts in the middle, what the module uses on the right.
    It tries every order and both ways of every arrow, and takes the picture in which the least crosses. bad: arrows for which there is no clear way. */
function seats({left, right, arrows}, project) {
  const columns = [left.map((x) => x.name), Object.keys(project.parts), right.map((x) => x.name)], X = [0, 5, 9]
  /** Every way to put the names into five rows. gap: how far apart two of them must be. The wish: evenly, in the order of the card. */
  const rows = (names, gap) => { const wish = {1: [2], 2: [1, 3], 3: [0, 2, 4]}[names.length], out = [], add = (used) => used.length < names.length ? [0, 1, 2, 3, 4].filter((r) => used.every((u) => Math.abs(u - r) >= gap)).forEach((r) => add([...used, r])) : out.push({rows: used, cost: used.reduce((n, r, k) => n + Math.abs(r - wish[k]) * .4, 0)}); add([]); return out }
  const pairs = arrows.map((a) => [a.from, a.to].sort().join('|')), twin = (i) => pairs.indexOf(pairs[i]) !== pairs.lastIndexOf(pairs[i]), first = (i) => pairs.indexOf(pairs[i]) === i
  const side = (n) => columns.findIndex((c) => c.includes(n)), extra = arrows.map((a, i) => ({shift: twin(i) ? (first(i) ? -12 : 12) : undefined, text: twin(i) && !first(i) ? undefined : a.text}))
  const over = (p, q, gap = 0) => p.x < q.x + q.w + gap && q.x < p.x + p.w + gap && p.y < q.y + q.h + gap && q.y < p.y + p.h + gap
  let best
  const all = rows(columns[0], 1).flatMap((l) => rows(columns[1], 2).flatMap((m) => rows(columns[2], 1).map((r) => ({places: [l.rows, m.rows, r.rows], cost: l.cost + m.cost + r.cost})))).sort((a, b) => a.cost - b.cost)
  for (const {places, cost} of all.slice(0, 6000)) {
    if (best && cost >= best.n) break
    const at = Object.fromEntries(places.flatMap((own, c) => own.map((row, i) => [columns[c][i], [X[c], row]]))), box = Object.fromEntries(Object.entries(at).map(([n, p]) => [n, boxAt(p)]))
    const ways = arrows.map((a, i) => (extra[i].shift ? [extra[i].shift] : [0, -48, 48]).flatMap((shift) => [false, true].map((down) => {
      const w = route(box[a.from], box[a.to], {shift, down})
      if (!w) return null
      const wide = (extra[i].text ?? '').length * 9 + 12, line = {from: a.from, to: a.to, points: w.points, down, shift, label: extra[i].text && {x: w.mode === 'middle' ? w.lx - wide / 2 : w.lx, y: w.ly, w: wide, h: 24}}
      const parts = w.points.slice(1).map((p, k) => { const o = w.points[k]; return {x: Math.min(o[0], p[0]), y: Math.min(o[1], p[1]), w: Math.abs(o[0] - p[0]) || 1, h: Math.abs(o[1] - p[1]) || 1} })
      line.parts = parts
      line.hits = Object.entries(box).filter(([n, b]) => (n !== a.from && n !== a.to && parts.some((p) => over(p, b, 4))) || (line.label && over(line.label, b))).length
      return line
    })).filter(Boolean))
    if (ways.some((w) => !w.length)) continue
    const clash = (p, q) => (crossings([p, q]).length ? 1 : 0) + (p.label && q.label && over(p.label, q.label) ? 1 : 0) + (p.label && q.parts.some((x) => over(x, p.label)) ? 1 : 0) + (q.label && p.parts.some((x) => over(x, q.label)) ? 1 : 0)
    const own = ways.map((w) => w[0]), costOf = (line, i) => line.hits * 10 + own.reduce((n, o, k) => n + (k === i ? 0 : clash(line, o) * 10), 0) + (line.down ? .2 : 0) + (line.shift ? .1 : 0)
    for (let turn = 0; turn < 3; turn++) ways.forEach((w, i) => { own[i] = w.reduce((a, b) => costOf(b, i) < costOf(a, i) ? b : a) })
    const costs = own.map(costOf), n = costs.reduce((a, b) => a + b, 0) + cost
    if (!best || n < best.n - .001) best = {n, at, lines: own.map((line, i) => ({down: line.down || undefined, shift: line.shift || undefined, text: extra[i].text})), bad: arrows.filter((_, i) => costs[i] >= 10)}
  }
  return best
}
export function drawMap(card, project, whats) {
  const {left, right, arrows} = card, best = seats(card, project), icons = iconsOf([...left, ...right].map((x) => x.name), project, {texts: [...left, ...right].map((x) => x.what)}), id = (name) => name.toLowerCase().replace(/[^\p{L}\d]+/gu, '-')
  const nodes = [...left.map((x, i) => ({...x, icon: icons[i], tone: 'none'})), ...Object.entries(project.parts).map(([name, x]) => ({name, what: whats[name], icon: x.icon, tone: x.tone})), ...right.map((x, i) => ({...x, icon: icons[left.length + i], tone: 'none'}))]
  return block('map', nodes.map((n) => ({id: id(n.name), at: best.at[n.name], icon: project.logos?.[n.name] ? `logo:${n.name}` : n.icon, tone: n.tone, title: n.name, text: n.what})),
    arrows.map((a, i) => ({from: id(a.from), to: id(a.to), text: best.lines[i].text, tone: project.parts[a.from]?.tone ?? project.parts[a.to]?.tone ?? 'none', back: a.answer || undefined, shift: best.lines[i].shift, down: best.lines[i].down})))
}
export function checkMap(card, project) {
  const {left, right, arrows} = card, mid = Object.keys(project.parts), names = [...left.map((x) => x.name), ...mid, ...right.map((x) => x.name)], column = (n) => left.some((x) => x.name === n) ? 0 : mid.includes(n) ? 1 : 2
  const wrong = [...names.filter((n, i) => names.indexOf(n) !== i).map((n) => `the name "${n}" is there twice`),
    ...arrows.flatMap((a, i) => { const at = `arrows[${i + 1}]`; if (!names.includes(a.from) || !names.includes(a.to)) return [`${at}: "${names.includes(a.from) ? a.to : a.from}" is no name of this card. Names: ${names.join(', ')}`]
      const [p, q] = [column(a.from), column(a.to)]
      return a.from === a.to ? [`${at}: goes from "${a.from}" to itself`] : Math.abs(p - q) > 1 ? [`${at}: "${a.from}" and "${a.to}" do not talk to each other directly, a part of the module stands between them`] : p === q && p !== 1 ? [`${at}: "${a.from}" and "${a.to}" both stand outside. Leave this arrow out`] : [] }),
    ...names.filter((n) => !arrows.some((a) => a.from === n || a.to === n)).map((n) => `no arrow leads to or from "${n}"`)]
  if (wrong.length) return wrong
  const bad = seats(card, project)?.bad ?? []
  // Between a part and what stands right of it there is room for 13 letters.
  const long = arrows.filter((a) => a.text.length > 13 && [a.from, a.to].some((n) => column(n) === 2)).map((a) => `"${a.text}"`)
  return bad.length ? [`arrows: there is no picture without crossing arrows. ${long.length ? `First shorten the words on the right side to 13 letters: ${long.join(', ')}. If that is not enough, leave` : 'Leave'} out the least important of these: ${bad.map((a) => `${a.from} to ${a.to}`).join(', ')}`] : []
}

/** The colour of the project: candidates a script can find. */
function colorsIn(source) {
  const seen = {}
  for (const f of source.files.filter((x) => /\.(css|scss|less|[jt]sx?|json|html|svg|toml)$/.test(x) && !/lock/.test(x))) for (const [, name, hex] of (source.text(f) ?? '').matchAll(/([\w-]*(?:brand|primary|accent|theme[-_]?color)[\w-]*)["']?\s*[:=]\s*["']?(#[\da-f]{6}|#[\da-f]{3})\b/gi)) seen[hex.toLowerCase()] ??= `${hex} (${name} in ${f})`
  return Object.values(seen).slice(0, 5)
}
const fontsIn = (source) => [...new Set(source.files.filter((f) => /\.(css|scss|less|html|[jt]sx?|json)$/.test(f) && !/lock/.test(f)).flatMap((f) => [...(source.text(f) ?? '').matchAll(/font-?family["']?\s*:\s*["'{[\s]*([A-Z][\w ]{2,30})/gi)].map((m) => m[1].trim())))].slice(0, 6)
/** The logo of a brand, by its name. */
export const logoOf = (work, name) => {
  try {
    const all = JSON.parse(fs.readFileSync(path.join(work, 'node_modules/simple-icons/data/simple-icons.json'), 'utf8')), list = Array.isArray(all) ? all : all.icons
    const hit = list.find((x) => x.title.toLowerCase() === name.toLowerCase())
    return hit && {slug: hit.slug ?? hit.title.toLowerCase().replace(/\+/g, 'plus').replace(/\./g, 'dot').replace(/&/g, 'and').replace(/[^a-z\d]/g, ''), hex: '#' + hit.hex}
  } catch { return undefined }
}

// ---- the cards

const LANGS = ['json', 'text', 'bash', 'html', 'sql', 'yaml', 'xml', 'http', 'javascript', 'typescript', 'java', 'python']
/** Prism knows no plain text and no HTTP messages in its smallest set. */
/** Above two lines of data has a page room for what they are, so a longer piece takes three rows. */
export const DATA = (what, more) => group({title: label(34, 'what it is, like "The request of the browser" or "A row of the table orders"'), about: say(112, 'for somebody who sees it for the first time: who sends it to whom and when, or which table of which database it is and what one row stands for', {least: 30}), lang: pick(LANGS, 'the language of the data'), text: raw('the real data, copied from the record. … where you leave something out', {lines: 6, wide: 46})}, what, more)
export const exampleOf = (d, given) => block('example', {title: d.title, about: d.about, lang: d.lang, text: d.text, given: given || undefined})
export const ITEM = (max, more = {}) => group({title: label(34, 'two to four words that name the thing'), text: say(max, 'what happens, in one or two sentences'), ...more})

/** Names of products and abbreviations in the texts of the cards: whoever is new here does not know them. In a language with other letters every Latin word is one. */
export function namesIn(good, project) {
  const texts = [], walk = (x, key) => typeof x === 'string' ? key !== 'where' && key !== 'command' && key !== 'lang' && key !== 'record' && texts.push(x) : x && typeof x === 'object' && Object.entries(x).forEach(([k, y]) => !['in', 'out', 'code', 'start'].includes(k) && walk(y, k))
  for (const [id, card] of Object.entries(good)) if (id !== 'start' && id !== 'words') walk(card)
  const latin = /^(en|de|fr|es|it|pt|nl|pl)/.test(project.language ?? 'en'), re = latin ? /(?<![\w./-])(?:[A-Z]{2,}[a-z\d]*|[A-Z][a-z]+[A-Z]\w*)(?![\w./-])/g : /(?<![\w./-])[A-Za-z][A-Za-z\d]{2,}(?:[ .-][A-Z\d][\w.]*)*(?![\w/-])/g
  const names = new Set([...(good.map ? [...good.map.left, ...good.map.right].map((x) => x.name) : []), ...texts.flatMap((t) => t.replace(/`[^`]*`|https?:\S+/g, ' ').match(re) ?? [])])
  return [...names].filter((n) => !(n in (project.parts ?? {})) && !COMMON.has(n)).slice(0, 40)
}
const COMMON = new Set('HTTP HTTPS JSON API URL SQL HTML CSS ID UI OK GET POST PUT PATCH DELETE TODO Git GitHub'.split(' '))

export const FORMS = {
  start: {stop: true, plain: true,
    ask: ({source, work, project}) => ['The settings of the document. Read the README and the main files of the module first.', source.scope.length ? '' : `Folders of the project: ${[...new Set(source.files.map((f) => f.split('/').slice(0, 2).join('/')))].slice(0, 30).join(', ')}`,
      `Colours a script has found: ${colorsIn(source).join(', ') || 'none'}`, `Fonts a script has found: ${fontsIn(source).join(', ') || 'none'}`, `Branches: ${(() => { try { return git(repoFolder(work, project), 'branch', '-a', '--format=%(refname:short)').split('\n').slice(0, 8).join(', ') } catch { return 'unknown' } })()}`],
    fields: {
      title: label(34, 'the name of the module and what the document is about, like "Book shop: order payment"', {least: 6}),
      project: label(30, 'the name of the whole project'),
      language: raw('the language of the document as a code: the language the user writes in, like en or ru'),
      scope: many(1, 8, raw('a folder or a file of the module'), 'What the document explains: only the code of the module, no build files'),
      base: raw('only for a pull request: the branch or commit it started from', {optional: true}),
      color: raw('the brand colour of the project as #2456c9. Leave it empty if the project has none', {optional: true}),
      colorFrom: label(80, 'the file where you have found the colour', {optional: true}),
      font: label(40, 'the font of the texts in the project, like "Figtree"', {optional: true}),
      versions: VERSIONS, pages: LENGTH,
      parts: many(2, 3, group({name: label(18, 'one or two words that a reader understands, no class name'), what: label(24, 'what it does'), object: pick(Object.keys(OBJECTS), 'the object that shows it in the illustrations, only if you know a better one than its name gives', {optional: true}), icon: raw('the name of its icon, only if a message asks for it', {optional: true})}), 'The main parts of the module in the order in which the work goes through them. They get a colour each'),
    },
    example: {title: 'Book shop: order payment', project: 'Book shop', language: 'en', scope: ['src', 'db'], base: '', color: '#2456c9', colorFrom: 'web/theme.css, --brand', font: 'Figtree', versions: '', parts: [{name: 'Payments', what: 'charges the card'}, {name: 'Stock', what: 'keeps books for carts'}]},
    check: (c, {source}) => [...checkParts(c), checkLength(c.pages), ...c.scope.filter((s) => !source.files.some((f) => f === s.replace(/\/$/, '') || f.startsWith(s.replace(/\/$/, '') + '/'))).map((s) => `scope: there is no "${s}" in the commit`),
      c.color && !/^#([\da-f]{3}|[\da-f]{6})$/i.test(c.color) && 'color: write it as #2456c9', c.color && !c.colorFrom && 'colorFrom: name the file where the colour stands', !/^[a-z]{2,3}(-[A-Za-z]+)?$/.test(c.language) && 'language: a code like en or ru']},

  run: {stop: true, plain: true,
    ask: ({work}) => ['One real run of the module, the most usual one. It is the story of the document, so it comes before everything else.',
      'A service: one request from the address to the answer. A library: one call from the arguments to the result. A pull request: the same action before and after the change.',
      `First run it and keep the record. A small script that prints the data at every step is the best way; it stands beside the work folder, never in the project:`,
      `  kt.mjs prove run --work ${work} --expect '<words only the right result prints>' -- <command>`,
      'The command starts in the folder of the project. An existing test that shows the main example is good, too.',
      'Then plan the steps: read the titles one after another, they must tell what happens.'],
    fields: {
      about: say(150, 'what is run: who starts it and what comes out in the end'),
      record: raw('the name of the record, usually "run". Empty if it cannot be run here', {optional: true}),
      cannot: say(160, 'only without a record: why it cannot be run here. The document will say that this part was only read', {optional: true}),
      steps: many(3, 6, TITLE('One step of the run, no names of people'), 'From what comes in to what comes out'),
    },
    example: {about: 'A buyer presses the button "Pay" for a cart. In the end there is one payment and one order.', record: 'run', cannot: '', steps: ['One click sends a cart and a card', 'The cart is locked, then the book is kept', 'Stripe charges the card and returns a number', 'The order is saved and shown to the buyer']},
    check: (c, {source}) => [!c.record && !c.cannot && 'record: name the record, or say in "cannot" why there is none', c.record && !source.proofs[c.record] && `record: there is no record "${c.record}". Make it with kt.mjs prove, see above. Records: ${Object.keys(source.proofs).join(', ') || 'none'}`]},

  before: {
    ask: ({work, project}) => ['The same action on the code before the change and after it: what was different for the user? One page shows both results.',
      `The old code: git worktree add --detach <folder beside the project> $(git merge-base ${project.base} HEAD). Record it: kt.mjs prove before --work ${work} --in <that folder> --expect '<words>' -- <the same command as for the run>`],
    fields: {
      none: say(120, 'only if there was nothing before, or it cannot be run: say why', {optional: true}), title: {...TITLE('What the change changes for the user'), optional: true}, record: raw('the name of the record of the old code', {optional: true}),
      old: DATA('The result before the change', {optional: true}), now: DATA('The result after the change', {optional: true}),
      was: say(160, 'what the user had before', {optional: true}), is: say(160, 'what the user has now', {optional: true}), how: say(160, 'which function or file makes the difference, in `code type`', {optional: true}),
    },
    example: {none: '', title: 'Two clicks charged the card twice, now once', record: 'before', old: {title: 'Before', about: 'The answer the shop sent to the browser after two clicks on "Pay".', lang: 'json', text: '{"payments": 2}'}, now: {title: 'Now', about: 'The answer to the same two clicks with the change.', lang: 'json', text: '{"payments": 1}'}, was: 'The buyer paid twice for one cart.', is: 'The second click receives the first order.', how: '`findByCart` looks for an order before the card is charged.'},
    check: (c, {source}) => c.none ? [] : [...['title', 'record', 'old', 'now', 'was', 'is', 'how'].filter((k) => !c[k]).map((k) => `${k} is empty. Fill it in, or say in "none" why there is nothing to compare`), c.record && !source.proofs[c.record] && `record: there is no record "${c.record}". Records: ${Object.keys(source.proofs).join(', ') || 'none'}`, c.how && !naming([c.how]) && 'how: name the function or the file in `code type`']},

  step: {
    ask: ({good, n}) => [`Step ${n} of the run: "${good.run.steps[n - 1]}". What comes in here, what the code does with it, what the user has of it.`, good.run.record ? `Copy the data from the record: proofs/${good.run.record}.json` : 'There is no record, so take the data from a test or a document. Do not write into the data that it is made up: the page says so by itself.', 'Read the function that does this step. Name it in `code type`.'],
    fields: {
      in: DATA('The data at the start of this step'),
      out: DATA('The data at the end of this step'),
      does: many(2, 3, ITEM(118), 'What the code does, in its order. At least one names the function or the file in `code type`'),
      user: say(118, 'what the user or the caller notices at this moment, or that nothing changes for them yet'),
    },
    example: {in: {title: 'The request of the browser', about: 'The page of the cart sends it to the shop when the buyer presses "Pay".', lang: 'json', text: '{\n  "cart": 77,\n  "card": "card"\n}'}, out: {title: 'The answer of Stripe', about: 'Stripe, the service that charges cards, sends it back to the shop.', lang: 'json', text: '{\n  "id": "ch_1"\n}'}, does: [{title: 'Lock', text: '`lockById` lets one request of this cart in.'}, {title: 'Search', text: '`findByCart` finds no order, so the cart is not paid yet.'}], user: 'Nothing changes on the page until the answer arrives.'},
    check: (c) => [!naming(c.does.map((x) => x.text)) && 'does: name the function or the file that does this step in `code type`']},

  about: {
    ask: ['The whole module in six short texts. A reader who reads only this page must know what it is for.', 'In the short version it is the first page, before every explanation. Say what a thing is before you name it: "a service that charges cards (Stripe)". Leave out names the reader can do without.'],
    fields: {
      purpose: say(165, 'why the module exists: who has what from it'), flow: say(165, 'how it works, in one sentence from the start to the end'), start: say(130, 'which file and function to open first, in `code type`'),
      sure: say(165, 'what is guaranteed, with its condition. Try it just before and just after the decisive step: is it still true?'), breaks: say(165, 'the most important known problem, when it happens'), before: say(140, 'what somebody must know before they change the code'),
    },
    example: {purpose: 'The module charges the buyer once and saves the order.', flow: 'It locks the cart, keeps the book, charges the card and saves the order.', start: 'Open `OrderService` and read `pay`.', sure: 'After the order from the first click is saved, the second click receives it too.', breaks: 'If the answer of Stripe is lost, the buyer has paid but has no order.', before: 'The lock works on one server only. A second server needs another one.'}},

  map: {
    ask: ({project}) => ['Who talks to whom. The parts of the module stand in the middle by themselves: ' + Object.keys(project.parts).join(', ') + '.', 'An arrow goes from the one who starts to the one who is asked. Every name needs an arrow.'],
    fields: {
      title: TITLE('What the reader sees from the map'),
      left: many(1, 3, group({name: label(18, 'its name'), what: label(24, 'what it does here')}), 'Who starts the work: people, screens, other services'),
      right: many(1, 3, group({name: label(18, 'its name'), what: label(24, 'what the module wants from it')}), 'What the module uses: a database, another service, the page of the browser'),
      arrows: many(3, 9, group({from: label(18, 'a name'), to: label(18, 'a name'), text: label(20, 'two or three words. Up to 13 letters beside a name on the right'), answer: yes('true for an answer that comes back')})),
      note: say(220, 'one thing the map does not show and the reader must know'),
    },
    example: {title: 'Only the payment service sends requests to Stripe', left: [{name: 'Website', what: 'cart and checkout'}], right: [{name: 'Stripe', what: 'charges the card'}, {name: 'PostgreSQL', what: 'keeps the orders'}], arrows: [{from: 'Website', to: 'Payments', text: 'pay this cart', answer: false}, {from: 'Payments', to: 'Stripe', text: 'charge the card', answer: false}], note: 'The website never receives the card number.'},
    check: (c, {project}) => checkMap(c, project)},

  words: {
    ask: ({good, project}) => ['The words without which the reader cannot follow. This page stands near the beginning, so it explains what all later pages use: names of the business, words with a special meaning here, and every service, product or protocol outside the module that takes part. No words that every developer knows, such as HTTP or a database.',
      'Put them in an order in which each meaning uses only words that stand above it. Say what the thing is first, then what it does here.',
      `Names in the cards so far: ${namesIn(good, project).join(', ') || 'none'}. Each of them is explained here, or in a few words where it first stands.`],
    fields: {words: many(5, 12, group({word: label(22, 'the word, written as in all other texts'), meaning: say(200, 'what it is, in plain words, and what it does here'), instead: many(0, 4, raw('another name'), 'other names of the same thing in the project. The document will not use them', {optional: true})}))},
    example: {words: [{word: 'Cart', meaning: 'Books that the buyer has chosen but not paid for. Table `carts`.', instead: ['basket']}, {word: 'Stripe', meaning: 'A service on the internet that charges bank cards. The shop sends it the amount and receives a number of the payment.', instead: []}]},
    check: (c) => c.words.filter((x, i, all) => all.findIndex((y) => y.word.toLowerCase() === x.word.toLowerCase()) !== i).map((x) => `words: "${x.word}" is there twice`)},

  ideas: {stop: true, plain: true,
    ask: 'Two to four ideas without which the behaviour looks strange. Not a list of features: something that makes a newcomer ask "why like this?". Look at comments, at unusual code, at what the tests insist on.',
    fields: {ideas: many(2, 4, TITLE('The idea itself, not its topic'))},
    example: {ideas: ['The book is kept before the money is taken', 'One lock lets one request of a cart in']}},

  idea: {
    ask: ({good, n}) => [`Idea ${n}: "${good.ideas.ideas[n - 1]}". How it works, why it is so, what breaks without it.`, 'The reason needs a source. If nobody has written it down, leave whyAt empty: the page then says that it is not clear whether it is meant.',
      'If a comment or a document gives the reason in its own words, copy them into quote, letter by letter, and leave why empty: the reader hears the team itself.'],
    fields: {
      code: CODE(5, 8), notes: many(2, 2, group({line: raw('a number among the lines you show'), title: label(28, 'what the line does'), text: say(100, 'what happens there and why it matters')}), 'Two notes beside the code'),
      how: say(165, 'how it works, from the one who starts it to the result'), why: say(135, 'why it is done this way, in your words. May stay empty if quote says it', {optional: true}), whyAt: raw('where somebody says so: a comment, a document or a test, like "File.java:31" or "docs/decisions.md:12"', {optional: true}),
      quote: QUOTE('the words that stand at whyAt'), without: say(165, 'what would go wrong without it, as something the user or the developer sees'),
    },
    example: {code: {file: 'src/Stock.js', lines: '3-10'}, notes: [{line: '4', title: 'Already kept', text: 'A copy of this cart is not counted twice.'}, {line: '7', title: 'Sold out', text: 'The payment stops here.'}], how: '`setAside` takes a copy off the shelf and writes it to the cart.', why: 'A refund costs money and trust, a kept book costs nothing.', whyAt: 'docs/decisions.md:12', without: 'Two buyers could pay for the last copy, and one gets the money back.'},
    check: (c, {source}) => { const wrong = checkCode(c.code, source, 5, 8); return wrong ? [wrong] : [...checkNotes(c.notes, c.code.lines), c.whyAt && noPlace(c.whyAt, source) && `whyAt ${noPlace(c.whyAt, source)}`, ...checkQuote(c, c.whyAt, source, 'whyAt')] }},

  tree: {
    ask: 'Two to six words for every folder: what it holds. The files appear by themselves.',
    fields: ({source}) => ({notes: each(foldersOf(source), label(44, 'what it holds'), 'every folder; "" is the main one')}),
    start: ({source}) => ({notes: Object.fromEntries(foldersOf(source).map((f) => [f, '']))})},

  code: {
    ask: ({n, good, source}) => [n === 1 ? 'The one function a newcomer must understand. The heart of the module, not the entry.' : `Function ${n} to read: another one than in the cards before (${Array.from({length: n - 1}, (_, i) => good[`code-${i + 1}`]?.code).filter(Boolean).map((c) => `${path.basename(c.file)} ${c.lines}`).join(', ')}).`, `The largest files: ${largest(source).slice(0, 6).map((x) => `${x.file} (${x.lines})`).join(', ')}`],
    fields: {title: TITLE('What this function does'), called: say(220, 'who calls it and when'), code: CODE(9, 16), notes: many(2, 4, group({line: raw('a number among the lines you show'), title: label(30, 'what happens there'), text: say(130, 'why it matters, or what breaks if it is changed. About 72 characters if there are four notes'), status: {...STATUS, optional: true, what: 'only if the line looks like a mistake'}}), 'From top to bottom, their lines at least four apart or with a short text above')},
    example: {title: 'One function holds the whole payment', called: 'The route of the button "Pay" calls it, once for every click.', code: {file: 'src/OrderService.js', lines: '12-26'}, notes: [{line: '14', title: 'One at a time', text: 'A second request of this cart waits here until the order is saved.'}, {line: '21', title: 'The money moves', text: 'Everything above can be repeated, everything below must not be lost.'}]},
    check: (c, {source}) => { const wrong = checkCode(c.code, source, 9, 16); return wrong ? [wrong] : [...checkNotes(c.notes, c.code.lines), c.notes.length > 3 && c.notes.reduce((n, x) => n + seenLength(x.text), 0) > 288 && `notes: four of them have ${c.notes.reduce((n, x) => n + seenLength(x.text), 0)} characters together, 288 fit. Shorten them or take three`, ...c.notes.map((x, i) => i && Number(x.line) <= Number(c.notes[i - 1].line) && `notes[${i + 1}].line: the notes go from top to bottom`), ...c.notes.map((x, i) => checkStatus(x.status, source, `notes[${i + 1}].status`))] }},

  failure: {
    ask: 'The failure that hurts most, step by step in time. Take a real one: an answer that is lost, a page that has changed, two things at once. Follow it in the code to the end.',
    fields: {
      title: TITLE('What goes wrong for the user'), status: STATUS, record: raw('the name of a record in which you made it happen, if there is one', {optional: true}),
      steps: many(3, 4, group({title: label(26, 'what happens'), text: say(110, 'who does it or where it happens, and what it leads to. Up to 90 characters if there are four steps'), bad: yes('true for the step where it goes wrong and those after it')}), 'In the order of time'),
      why: say(165, 'the cause, in the code'), threat: say(165, 'who is harmed and how'), fix: say(165, 'what to do now, or what would repair it'),
    },
    example: {title: 'A lost answer leaves a payment without an order', status: {is: 'problem', at: ''}, record: '', steps: [{title: 'The card is charged', text: 'Stripe has taken the money.', bad: false}, {title: 'The answer is lost', text: '`charge` stops waiting after ten seconds.', bad: true}, {title: 'No order is saved', text: 'The buyer sees an error and tries again.', bad: true}], why: 'The order is saved only after the answer.', threat: 'The buyer pays twice.', fix: 'Look for the payment in Stripe before the buyer tries again.'},
    check: (c, {source}) => [checkStatus(c.status, source, 'status'), ...c.steps.flatMap((x, i) => c.steps.length > 3 && seenLength(x.text) > 90 ? [`steps[${i + 1}].text: ${seenLength(x.text)} characters, with four steps 90 fit`] : []), !c.steps.some((x) => x.bad) && 'steps: no step is marked bad, so nothing goes wrong', c.record && !source.proofs[c.record] && `record: there is no record "${c.record}"`]},

  whatif: {
    ask: 'What happens if. On one side what the module survives by itself, on the other side what needs a person. Look up each one in the code: a missing answer, an empty list, a repeated event, a restart, two at once.',
    fields: {holds: many(3, 4, ITEM(90), 'The module goes on working'), hands: many(3, 4, ITEM(90, {status: {...STATUS, optional: true, what: 'only if the reader would take it for a mistake in the code. A consequence or an attack has none'}}), 'Somebody has to do something, or it stays wrong')},
    example: {holds: [{title: 'A second click', text: 'It waits and receives the same order.'}], hands: [{title: 'A restart', text: 'All carts are empty, because they are kept in memory.', status: {is: 'intended', at: 'src/Carts.js:4'}}]},
    check: (c, {source}) => c.hands.map((x, i) => checkStatus(x.status, source, `hands[${i + 1}].status`))},

  limits: {
    ask: 'Every limit the reader can run into: time to wait, number of repeats, sizes, amounts. Look for numbers and constants in the code.',
    fields: {none: say(120, 'only if there are fewer than three: say so and why', {optional: true}), title: {...TITLE('What the limits have in common'), optional: true}, rows: many(0, 7, group({what: label(40, 'what is limited'), value: label(26, 'the value with its unit'), then: label(70, 'what happens when it is reached'), where: raw('the place: File.java:31')}), 'One row for each', {optional: true})},
    example: {none: '', title: 'A payment waits ten seconds at most', rows: [{what: 'Waiting for Stripe', value: '10 seconds', then: 'The buyer sees an error, the cart is free again', where: 'src/StripeClient.js:9'}]},
    check: (c, {source}) => [!c.none && !c.rows?.length && 'fill in rows, or say in "none" why there are none', c.rows?.length > 0 && c.rows.length < 3 && !c.none && 'rows: fewer than three limits need no page. Say so in "none" and empty the rows', c.rows?.length && !c.title && 'title is empty', ...(c.rows ?? []).map((r, i) => noPlace(r.where, source) && `rows[${i + 1}].where ${noPlace(r.where, source)}`)]},

  silent: {
    ask: 'Every place where the work can stop and the user is not told: an error that only goes to the log, an early return, an answer nobody checks. Look at the changed code and at what calls it.',
    fields: {none: say(120, 'only if there is none: how every error reaches the user', {optional: true}), title: {...TITLE('What happens without a message'), optional: true}, status: {...STATUS, optional: true}, rows: many(0, 6, group({what: label(48, 'where the work stops'), where: raw('the place: File.java:31'), data: label(60, 'what the data looks like then'), cause: label(60, 'where the cause can be seen. It must exist where the reader works')}), '', {optional: true})},
    check: (c, {source}) => [!c.none && !c.rows?.length && 'fill in rows, or say in "none" why there are none', c.rows?.length && (!c.title || !c.status) && 'title and status are needed with rows', c.rows?.length && checkStatus(c.status, source, 'status'), ...(c.rows ?? []).map((r, i) => noPlace(r.where, source) && `rows[${i + 1}].where ${noPlace(r.where, source)}`)]},

  screen: {
    ask: ({work, found, project}) => { const kind = screenKind(found)
      return [{look: `The change touches what the user sees: ${found.visual.slice(0, 5).join(', ')}. Show the same place before and now.`, data: `A screen uses an answer of this code: ${found.onScreen.slice(0, 4).map((e) => `${e.method} ${e.route} (${e.seen[0]})`).join(', ')}. Show which field the user sees where.`, shot: `The code draws what the user sees: ${found.visual.slice(0, 5).join(', ')}. Show the most important screen of it.`}[kind],
        'Start the app, or a small page with made-up data that loads the real code. A helper page or server stands beside the work folder. Then record:',
        `  kt.mjs screen ${kind === 'look' ? 'now' : 'main'} <url> --work ${work} --select '<css of the component>'${kind === 'data' ? " --data 'GET /<path of the answer>'" : ''}`, ...(kind === 'look' ? [`  kt.mjs screen old <url of the app with the old code> --work ${work} --select '<the same>' --in <folder with the old code>`] : []),
        'Open the picture before you go on. Is it the component, is it filled with data, is nothing cut off?'] },
    fields: ({found}) => { const kind = screenKind(found), changes = many(2, 3, group({title: label(34, 'what is new'), text: say(110, 'what it means for the user'), before: raw('a text on the old screen at this place', {optional: true}), after: raw('a text on the new screen at this place', {optional: true})}))
      return {none: say(120, 'only if no screen can be recorded here: say why', {optional: true}), title: {...TITLE('What the user sees'), optional: true}, screen: raw(`the name of the record${kind === 'look' ? ' of the new look' : ''}`, {optional: true}), alt: label(140, 'what the picture shows, in one sentence for somebody who cannot see it', {optional: true, least: 20}),
        ...(kind === 'look' ? {old: raw('the name of the record of the old look', {optional: true}), oldAlt: label(140, 'what the old picture shows', {optional: true, least: 20}), changes: {...changes, optional: true}} : {}),
        ...(kind === 'data' ? {endpoint: {...pick(found.onScreen.map((e) => `${e.method} ${e.route}`), 'the request whose answer is on the screen'), optional: true}, when: label(60, 'when it is sent', {optional: true}), component: raw('the file that draws it', {optional: true}), links: many(1, 6, group({field: raw('a field of the recorded answer, like items[0].title'), shows: raw('the text on the screen, if it is not the value itself', {optional: true}), how: label(60, 'what the component makes of the value, if it shows something else', {optional: true})}), 'Every field the user sees', {optional: true})} : {}),
        ...(kind === 'shot' ? {items: many(3, 3, ITEM(100), 'What the reader should notice on the picture, and which file draws it', {optional: true})} : {})} },
    check: (c, {found, work}) => { if (c.none) return []
      const kind = screenKind(found), need = ['title', 'screen', 'alt', ...{look: ['old', 'oldAlt', 'changes'], data: ['endpoint', 'when', 'links'], shot: ['items']}[kind]].filter((k) => !c[k]?.length)
      return [...need.map((k) => `${k} is empty. Fill it in, or say in "none" why nothing can be recorded`), ...[c.screen, c.old].filter((n) => n && !fs.existsSync(path.join(work, 'screens', n + '.json'))).map((n) => `there is no recorded screen "${n}". Record it with kt.mjs screen, see above`), ...(c.changes ?? []).map((x, i) => !x.before && !x.after && `changes[${i + 1}]: say in before or after where it is seen`)] }},

  local: {
    ask: ({work}) => ['How to start it on your own computer, from an empty folder. Only commands you have run here. Record each one:', `  kt.mjs prove <name> --work ${work} --expect '<words of the good result>' -- <command>`, 'The first is the smallest one that shows the main example, usually one test. If nothing can be run, take the commands of the README and leave record empty: the page then says "not run".'],
    fields: {
      title: TITLE('What the reader does to see it work'),
      commands: many(2, 2, group({title: label(34, 'what it does'), command: raw('the command', {lines: 3, wide: 60}), record: raw('the name of its record', {optional: true})})),
      see: say(165, 'what the reader sees when it has worked'), replaced: say(165, 'what is not real there (a fake service, a clock, a page made by the test), and what it therefore does not prove'), first: say(165, 'where to set the first breakpoint, and what to look at there'),
    },
    example: {title: 'One test shows that two clicks pay once', commands: [{title: 'All tests', command: 'node --test', record: 'tests'}, {title: 'Only the two clicks', command: 'node --test --test-name-pattern=clicks', record: 'clicks'}], see: 'The last lines say `pass 9` and `fail 0`.', replaced: 'The tests use a fake Stripe that always answers, so a lost answer is not tested.', first: 'Stop in `pay` on the line that calls `setAside` and look at the cart.'},
    check: (c, {source}) => c.commands.map((x, i) => x.record && !source.proofs[x.record] && `commands[${i + 1}].record: there is no record "${x.record}". Records: ${Object.keys(source.proofs).join(', ') || 'none'}`)},

  change: {
    ask: 'The changes a newcomer will be asked for first. For each: what to edit, what else it touches, also in another repository, and which test proves it. Look into the git history for what is changed often.',
    fields: {title: TITLE('What is easy or hard to change here'), rows: many(3, 5, group({what: label(50, 'the change'), edit: label(70, 'the file and function, in `code type`'), also: label(70, 'what else is affected'), test: label(60, 'the test that proves it, or "no test yet"')}))},
    example: {title: 'Most changes stay in one file, a new field does not', rows: [{what: 'Wait longer for Stripe', edit: '`StripeClient.js`, the constant `WAIT`', also: 'The cart stays locked longer', test: '`waits for Stripe`'}]}},

  myths: {
    ask: ['What a newcomer gets wrong here: beliefs that sound right and are not. Look at what surprised you in the code, at comments that warn, at tests with "not" in their name.', 'Each one needs the place that shows what is true. Write the belief as the newcomer would say it.'],
    fields: {none: say(120, 'only if the module is too small for a wrong belief: say so', {optional: true}), title: {...TITLE('The wrong belief that costs most, put right'), optional: true},
      rows: many(0, 4, group({think: label(64, 'what a newcomer believes'), fact: label(60, 'what is true'), where: raw('the place that shows it: File.java:31')}), 'Two to four', {optional: true}),
      source: raw('only if somebody has written that people believe this: the place, like docs/faq.md:12', {optional: true})},
    example: {none: '', title: 'A refund does not bring the book back', rows: [{think: 'A refund puts the book back on the shelf', fact: 'It only returns the money, the stock stays as it is', where: 'src/RefundService.js:12'}], source: ''},
    check: (c, {source}) => [!c.none && !c.rows?.length && 'fill in rows, or say in "none" why there are none', c.rows?.length === 1 && 'rows: one is too few, two to four are needed', c.rows?.length && !c.title && 'title is empty',
      ...(c.rows ?? []).map((r, i) => noPlace(r.where, source) && `rows[${i + 1}].where ${noPlace(r.where, source)}`), c.source && noPlace(c.source, source) && `source ${noPlace(c.source, source)}`]},

  analogy: {
    ask: ['Is there an everyday thing that works like this? A comparison helps only if most people know the thing and if you can say where it stops being true.', 'A forced comparison is worse than none: then say so in "none". The page says that it is your suggestion.'],
    fields: {none: say(120, 'only if no comparison helps: say so', {optional: true}), title: {...TITLE('What the comparison makes clear'), optional: true}, like: label(60, 'the everyday thing, like "a cloakroom with numbered tickets"', {optional: true}),
      same: many(0, 3, ITEM(135), 'What is alike: the thing of everyday life as the title, what it is here as the text. Two or three', {optional: true}), ends: many(0, 3, ITEM(135), 'Where the likeness ends: what this system does that the everyday thing does not. Two or three', {optional: true})},
    example: {none: '', title: 'A kept copy is a book behind the counter', like: 'a book the shop assistant puts behind the counter', same: [{title: 'The counter', text: 'The list of kept copies, one for each cart.'}, {title: 'Your name on it', text: 'The number of the cart that asked for it.'}], ends: [{title: 'Nobody remembers', text: 'After a restart the list is empty, an assistant would still know.'}, {title: 'No closing time', text: 'A copy goes back only when `releaseOld` is called.'}]},
    check: (c) => c.none ? [] : [...['title', 'like'].filter((k) => !c[k]).map((k) => `${k} is empty. Fill it in, or say in "none" why no comparison helps`), (c.same?.length ?? 0) < 2 && 'same: two or three things that are alike',
      (c.ends?.length ?? 0) < 2 && 'ends: say in two or three points where the likeness ends. A comparison without its limits teaches something wrong']},

  contrast: {
    ask: ['One mistake a newcomer makes in this code, beside the way the code does it. Two pieces side by side: how not to do it, and the real lines.', 'Take a mistake that looks reasonable: the order of two calls, a check that is left out, a call around the one place that is meant for it.'],
    fields: {none: say(120, 'only if no mistake is worth a page: say so', {optional: true}), title: {...TITLE('The rule the two pieces show'), optional: true},
      wrong: raw('how not to do it: a few lines that you write yourself. The page says that they are made up', {optional: true, lines: 8, wide: 46}), right: {...CODE(1, 8), optional: true},
      breaks: say(160, 'what goes wrong with the first piece, as the user or the developer sees it', {optional: true}), works: say(160, 'why the second piece does not have this problem', {optional: true}), rule: say(125, 'the rule to remember, in one sentence', {optional: true})},
    example: {none: '', title: 'The refund goes through the one class that knows Stripe', wrong: "await http.post('/v1/refunds',\n  {charge: paymentId})", right: {file: 'src/RefundService.js', lines: '8-11'}, breaks: 'The payment stays marked as paid, and support refunds it a second time.', works: '`refund` marks the payment after Stripe has answered.', rule: 'Every request to Stripe goes through `StripeClient`.'},
    check: (c, {source}) => c.none ? [] : [...['title', 'wrong', 'right', 'breaks', 'works', 'rule'].filter((k) => !c[k]).map((k) => `${k} is empty. Fill it in, or say in "none" why no mistake is worth a page`), c.right && checkContrast(c, source)]},

  ask: {...asking(() => CHAPTERS, () => SHORT_ORDER, (n) => n === 0),
    example: {questions: [{question: 'A buyer has paid but has no order. Where do you look for the cause?', from: 'failure', hint: '', answer: 'In the payments', why: 'A payment without an order means that the answer came too late.'}]}},

  // ---- only the full version

  // Goals like "Explain it in two minutes" are true for many documents.
  chapter: chapterForm(() => CHAPTERS, {text: 'The module charges the buyer once and saves the order.', goals: ['Explain the module in two minutes', 'Show how the parts are connected', 'Choose the right file to read first'], ask: 'Two requests for one cart arrive at the same moment. What do you expect?', answer: 'idea-1'}),

  stack: {
    ask: ({source}) => ['What it is built with: tools, libraries, and also standards and approaches, such as OAuth 2.0, a row lock or an event that may come twice. At least one standard or approach.', `Libraries the code imports, each has to be here: ${Object.keys(libraries(source)).join(', ') || 'none found'}`],
    fields: {items: many(3, 6, group({name: label(22, 'its usual name'), kind: pick(['tool', 'library', 'standard', 'approach'], 'what it is'), what: say(95, 'what it is, for somebody who hears the name for the first time'), here: say(95, 'what this code does with it'), url: raw('the https:// address of its own site or of the standard'), seen: raw('a piece of text from the code that proves it. Outside the module: package.json > "react"')}), 'Three, four or six'),
      left: many(0, 30, group({name: raw('the library, as in the list above'), why: say(120, 'why the reader does not need it')}), 'Libraries of the list above that are not in items', {optional: true})},
    example: {items: [{name: 'PostgreSQL', kind: 'tool', what: 'A relational database.', here: 'Keeps the carts, the payments and the orders.', url: 'https://www.postgresql.org/about/', seen: 'CREATE TABLE'}], left: [{name: 'left-pad', why: 'It only fills a text with spaces.'}]},
    check: (c, {source}) => [...Object.keys(libraries(source)).filter((n) => !c.items.some((x) => n.startsWith(x.seen.replace(/^[^\s>]+ > /, '').replace(/["']/g, ''))) && !(c.left ?? []).some((x) => n === x.name || n.startsWith(x.name + '.') || n.startsWith(x.name + '/'))).map((n) => `the code imports ${n}. Write exactly this name into seen of the item it belongs to, or put it into left`),
      c.items.length === 5 && 'items: five do not fill a page. Take four or six', !c.items.some((x) => ['standard', 'approach'].includes(x.kind)) && 'items: name at least one standard or approach']},

  files: {
    ask: ({project}) => `Where to start reading: two or three files for each part (${Object.keys(project.parts).join(', ')}), the most telling first.`,
    fields: ({project}) => ({parts: many(Object.keys(project.parts).length, Object.keys(project.parts).length, group({part: pick(Object.keys(project.parts), 'the part'), files: many(2, 3, group({file: raw('the name of the file, like OrderService.js'), what: say(75, 'what the reader finds there')}))}), 'Every part once'), note: say(220, 'in which order to read them')}),
    start: ({project}) => ({parts: Object.keys(project.parts).map((part) => ({part, files: [{file: '', what: ''}, {file: '', what: ''}]})), note: ''}),
    check: (c, {source}) => c.parts.flatMap((p) => p.files.filter((f) => !source.files.some((x) => x === f.file || x.endsWith('/' + f.file))).map((f) => `parts: there is no file "${f.file}"`))},

  calls: {
    ask: 'The same run as a drawing: who calls whom, in what order. Every answer goes back to the one who asked. The first call comes from the first column.',
    fields: {
      title: TITLE('What the order of the calls shows'), who: many(2, 4, group({name: label(16, 'the class, the file or the system'), file: raw('its file, empty for something outside the project', {optional: true})}), 'The columns from left to right'),
      calls: many(4, 9, group({from: label(16, 'a name'), to: label(16, 'a name'), call: raw('the name of the function that is called, as it stands in the file of "from"', {optional: true}), text: label(22, 'two to four words'), kind: pick(['call', 'answer', 'event'], 'an event is something nobody waits for')}), 'From top to bottom'),
      first: ITEM(138), second: ITEM(138),
    },
    example: {title: 'The order is saved only after Stripe confirms the payment', who: [{name: 'Website', file: 'routes.js'}, {name: 'Payments', file: 'OrderService.js'}], calls: [{from: 'Website', to: 'Payments', call: 'pay', text: 'the cart', kind: 'call'}, {from: 'Payments', to: 'Website', call: '', text: 'the order', kind: 'answer'}], first: {title: 'One request at a time', text: 'The lock is held until the order is saved.'}, second: {title: 'The slowest step', text: 'The cart stays locked while Stripe works.'}},
    check: (c, {source}) => { const names = c.who.map((x) => x.name), open = []
      return [...c.who.filter((x) => x.file && !source.files.some((f) => f === x.file || f.endsWith('/' + x.file))).map((x) => `who: there is no file "${x.file}"`), c.calls[0] && c.calls[0].from !== names[0] && `calls[1]: the first call comes from the first column, "${names[0]}"`,
        ...c.calls.flatMap((x, i) => { if (!names.includes(x.from) || !names.includes(x.to)) return [`calls[${i + 1}]: "${names.includes(x.from) ? x.to : x.from}" is not in who`]; if (x.kind === 'event') return []; if (x.kind === 'call') { open.push([x.from, x.to]); return [] }
          const at = open.findLastIndex(([a, b]) => a === x.to && b === x.from); if (at < 0) return [`calls[${i + 1}]: ${x.from} answers ${x.to}, but ${x.to} has not asked. Is it an event?`]; open.splice(at, 1); return [] })] }},

  outside: {
    ask: ({found}) => ['Everything others can call or trigger: endpoints, public functions, commands, events, screens. What they get back.', found.endpoints.length ? 'The endpoints a script has found are filled in. Keep their names as they are.' : ''],
    fields: {title: TITLE('How others use the module'), rows: many(3, 21, group({name: label(48, 'the entry in `code type`'), when: label(110, 'who uses it and when'), back: label(110, 'what comes back or changes, also when it fails')}))},
    start: ({found}) => ({title: '', rows: [...found.endpoints.map((e) => ({name: `\`${e.method} ${e.route}\``, when: '', back: ''})), ...Array.from({length: Math.max(0, 3 - found.endpoints.length)}, () => ({name: '', when: '', back: ''}))]}),
    check: (c, {found}) => found.endpoints.filter((e) => !c.rows.some((r) => r.name.includes(`${e.method} ${e.route}`))).map((e) => `rows: the endpoint \`${e.method} ${e.route}\` is missing`)},

  request: {
    ask: ({found}) => `The main one of the endpoints in detail: ${found.endpoints.slice(0, 8).map((e) => `${e.method} ${e.route}`).join(', ')}. Take the data from a record.`,
    fields: {title: TITLE('What this request does'), method: pick(['GET', 'POST', 'PUT', 'PATCH', 'DELETE'], 'the method'), route: raw('the path as in the code'), when: label(60, 'who sends it and when'), request: raw('the body as JSON, {} if there is none', {lines: 4, wide: 56}), status: label(30, 'the heading of the answer, like "Answer 201"'), answer: raw('the answer as JSON', {lines: 8, wide: 56}), errors: many(3, 3, ITEM(88), 'The three most important ways it can go wrong, the code and what it means'), note: say(220, 'for a short answer: what else a caller must know, for example whether the request may be repeated', {optional: true})},
    check: (c) => c.answer.split('\n').length < 5 && !c.note && 'note: the answer is short, so there is room for one more sentence. Fill it in'},

  state: {
    ask: ({found}) => ['Where the module keeps something: tables, memory, files, the storage of the browser, the page itself. What one entry means and who changes it.', found.tables.length ? 'The tables a script has found are filled in.' : ''],
    fields: {title: TITLE('What is kept and for how long'), rows: many(1, 14, group({name: label(44, 'the place, in `code type` if it is a name'), means: label(110, 'what one entry means'), who: label(70, 'who writes and removes it')}))},
    start: ({found}) => ({title: '', rows: (found.tables.length ? found.tables : [{}, {}]).map((t) => ({name: t.name ? `\`${t.name}\`` : '', means: '', who: ''}))}),
    check: (c, {found}) => found.tables.filter((t) => !c.rows.some((r) => r.name.toLowerCase().includes(t.name.toLowerCase()))).map((t) => `rows: the table \`${t.name}\` is missing`)},

  operations: {
    ask: 'Who does what to which table. Read the queries themselves.',
    fields: ({found}) => ({title: TITLE('What the table shows'), rows: many(3, 7, group({action: label(34, 'what is done'), code: raw('the function that holds the query: File.java#method'), ...Object.fromEntries(found.tables.slice(0, 5).map((t) => [t.name, pick(['write', 'read', 'remove', 'nothing'], 'what it does to this table')]))}))})},

  complaints: {
    ask: 'What users or colleagues will say, where to look then, what to do. The place to look must exist where the reader works. Try each advice just before and just after the decisive step: could it do harm?',
    fields: {rows: many(4, 5, group({says: label(40, 'the complaint in the words of the user'), look: label(72, 'where to look, exactly'), fix: label(60, 'what to do')})), note: say(200, 'what the reader should know about looking for causes here')},
    example: {rows: [{says: 'I was charged twice', look: 'Payments in Stripe for the same card and total', fix: 'Refund the second payment'}], note: 'The module writes no log.'}},

  findings: {
    ask: 'An honest assessment: six findings, two of them may praise. Each names a place in the code or a record. "change" means it can do harm.',
    fields: {items: many(6, 6, group({grade: pick(['good', 'better', 'change'], 'good: can stay. better: could be better. change: should change'), title: label(30, 'the finding'), text: say(60, 'what it leads to'), todo: say(42, 'what to do, or what to keep'), at: raw('the place: File.java#method or File.java:31')}))},
    check: (c, {source}) => [!c.items.some((x) => x.grade !== 'good') && 'items: all of them praise. Name what could be better', ...c.items.map((x, i) => noPlace(x.at, source) && `items[${i + 1}].at ${noPlace(x.at, source)}`)]},

  repairs: {
    ask: 'What to repair first, the worst at the top.',
    fields: {rows: many(4, 6, group({what: label(42, 'the problem'), harm: label(48, 'whom it harms and how'), fix: label(42, 'the repair'), serious: yes('true if it can do harm today')}))},
    check: (c) => c.rows.map((x, i) => i && x.serious && !c.rows[i - 1].serious && `rows[${i + 1}]: a serious problem stands below a smaller one`)},

  rest: {
    ask: 'The files that no card has named yet. One line for each: what it does.',
    fields: ({source, cards}) => { const names = restOf(source, cards); return {files: each(names, label(105, 'what it does'), 'every file once')} },
    start: ({source, cards}) => ({files: Object.fromEntries(restOf(source, cards).map((f) => [f, '']))})},
}

const foldersOf = (source) => {
  const roots = source.scope.map((f) => f.split('/').slice(0, -1)), common = roots.length ? roots.reduce((a, b) => { const n = a.findIndex((x, i) => x !== b[i]); return n < 0 ? a.slice(0, Math.min(a.length, b.length)) : a.slice(0, n) }) : []
  return ['', ...new Set(source.scope.filter((f) => !TEST.test(f)).flatMap((f) => { const own = f.split('/').slice(common.length, -1); return own.map((_, i) => own.slice(0, i + 1).join('/')) }))]
}
const largest = (source) => source.scope.filter((f) => !TEST.test(f) && source.text(f)).map((file) => ({file, lines: source.text(file).replace(/\n$/, '').split('\n').length})).sort((a, b) => b.lines - a.lines)
/** Files no other card speaks of. */
const few = (files) => Object.keys(files).length < 3
const restOf = (source, cards) => { const said = JSON.stringify(Object.entries(cards).filter(([k]) => !['rest', 'tree', 'start'].includes(k))); return source.scope.filter((f) => !new RegExp(`(?<![\\w])${path.basename(f).replace(/\.[^.]+$/, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\w])`).test(said)) }

/** What has to be shown of the screens: a changed look, an answer on a screen, or just the screen. */
const screenKind = ({visual, onScreen, changed}) => changed && visual.some((f) => changed[f] !== 'A') ? 'look' : onScreen.length ? 'data' : 'shot'

/** The cards of a document about code, in the order in which they are easiest to answer. */
export function planCode({project, source, found, cards}) {
  const versions = project.versions ?? ['full', 'short'], list = [{id: 'start', form: FORMS.start}]
  const add = (id, form = id, n) => list.push({id, form: FORMS[form], n})
  if (!cards.start || !source.scope.length || project.title !== String(cards.start.title).trim()) return list
  add('run')
  if (project.base) add('before')
  for (let i = 1; i <= (cards.run?.steps?.length ?? 0); i++) add(`step-${i}`, 'step', i)
  if (found.visual.length || found.onScreen.length) add('screen')
  add('ideas')
  for (let i = 1; i <= (cards.ideas?.ideas?.length ?? 0); i++) add(`idea-${i}`, 'idea', i)
  add('map'); add('words'); add('tree'); add('code-1', 'code', 1); add('failure'); add('whatif'); add('limits')
  if (project.base) add('silent')
  add('local'); add('change'); add('about')
  if (versions.includes('short')) add('questions', 'ask', 0)
  if (versions.includes('full')) {
    add('myths'); add('analogy'); add('stack'); add('files'); add('calls'); add('outside')
    if (found.endpoints.length) add('request')
    add('state')
    if (found.tables.length) add('operations')
    for (let i = 2; i <= 4; i++) add(`code-${i}`, 'code', i)
    add('contrast')
    add('complaints'); add('findings'); add('repairs')
    if (restOf(source, cards).length || cards.rest) add('rest')
    for (let i = 1; i <= 7; i++) { add(`chapter-${i}`, 'chapter', i); add(`questions-${i}`, 'ask', i) }
  }
  return list
}

// ---- from cards to pages

/** A question leads to the page with the answer. The title of that page is its main thought, so it would give the answer away. */
/** The sign of a goal is its verb. Two goals with one verb: the second takes a word after it. */
const goalIcons = (goals, project) => iconsOf(goals, project, {find: (g) => [...iconsForGoal(g), ...iconsFor(g, project.language, project.icons, true), 'check-circle', 'lightbulb', 'chat-circle-text']})
/** What a page is about. A question has the sign of the page that answers it. */
const PAGE_SIGN = {about: 'info', words: 'book-open', legend: 'info', map: 'map-trifold', analogy: 'lightbulb', choice: 'git-fork', stack: 'stack', size: 'files', tree: 'tree-structure', files: 'folder-open', calls: 'paper-plane-tilt', before: 'clock-counter-clockwise', run: 'path', screen: 'monitor', outside: 'cloud', request: 'plugs-connected', state: 'database', operations: 'table', idea: 'lightbulb', myths: 'x-circle', rest: 'files', pieces: 'puzzle-piece', settings: 'sliders-horizontal', failure: 'warning-circle', whatif: 'power', limits: 'timer', silent: 'eye-slash', safety: 'shield-check', complaints: 'bug', findings: 'scales', repairs: 'wrench', code: 'code', uses: 'file-code', contrast: 'scales', local: 'terminal-window', change: 'pencil-simple', next: 'compass', sheet: 'list-checks'}
const TOPIC_SIGN = {read: 'book-open', parts: 'puzzle-piece', order: 'paper-plane-tilt', howto: 'list-checks', try: 'flask', table: 'table', choose: 'git-fork', code: 'code', failure: 'warning-circle', mistake: 'scales'}
const questionsOf = (c, all) => { const icons = c.questions.map((q) => TOPIC_SIGN[all.good[`topic-${q.from?.match(/^t(\d+)-/)?.[1]}`]?.pages[q.from.split('-')[1] - 1]?.kind] ?? PAGE_SIGN[String(q.from ?? '').replace(/-\d+$/, '')] ?? 'question'), {words} = all
  return put('questions', null, {id: all.id}, c.questions.map((q, i) => ({icon: icons[i], question: q.question, hint: q.from ? `[${words.whereToLook} ${all.n ? `${all.n}.` : ''}${i + 1}](#${q.from})` : q.hint, answer: [q.answer, q.why]}))) }
/** How not to do it and how the code does it, side by side. small: the source of the rule, if it has one. */
export function contrastOf(c, {words, source, project}, small) {
  if (c.none) return []
  const right = pieceOf(c.right, source), high = Math.max(tall(c.wrong), tall(right)) > 4 ? 3 : 2, lang = langOf(c.right.file)
  const tiles = [{title: words.soBreaks, text: c.breaks, icon: 'warning', tone: 'warn'}, {title: words.soWorks, text: c.works, icon: 'check-circle', tone: 'good'}]
  return put('page', c.title, {id: 'contrast', from: ['read']},
    [6, high, block('example', {title: words.notSo, lang, text: c.wrong, tone: 'bad', given: true})], [6, high, block('example', {title: `${words.soRight}: \`${path.basename(c.right.file)}\``, lang, text: right, tone: 'good', given: true})],
    // Short pieces leave a row for the rule, long ones give it a tile.
    ...(high === 3 ? tilesOf([...tiles, {title: words.soRule, text: c.rule, icon: 'shield-check', small}], project) : [...tilesOf(tiles.map((x) => ({...x, w: 6})), project), [12, 1, block('note', 'shield-check', small ? `${c.rule} ${small}` : c.rule)]]))
}
/** Three tiles of an idea: how, why, what breaks. If a source says why in its own words, they stand in the place of the second tile. */
export const whyOf = (tiles, c, words, at, from) => c.quote ? [tiles[0], [4, 3, block('quote', {title: words.whySo, text: c.quote, at, from})], tiles[2]] : tiles
/** How many rows a piece of data needs. */
export const rowsOf = (d) => d.text.split('\n').length > 2 ? 3 : 2
const sides = (c, words) => [{title: words.wasSo, text: c.was, icon: 'clock'}, {title: words.isSo, text: c.is, icon: 'check-circle', tone: 'good'}]
/** The page a card makes. Shared by every plan: {id: (card, everything) => src or [{id, src}]} */
export const PAGES = {
  about: ({lead, ...c}) => put('essentials', null, {id: 'about', from: ['read']}, c),
  map: (c, {project, good}) => put('page', c.title, {id: 'map', from: ['read']}, [12, 5, drawMap(c, project, partsOf(good))], [12, 1, block('note', 'info', c.note)]),
  // Long meanings take two lines, and six such rows fill a page.
  words: (c, {project}) => { const {length} = c.words, two = length > 8 || length > 6 && c.words.some((w) => seenLength(w.meaning) > 100), half = Math.ceil(length / 2)
    return (two ? [c.words.slice(0, half), c.words.slice(half)] : [c.words]).map((own, k) => { const icons = iconsOf(own.map((w) => w.word), project, {texts: own.map((w) => w.meaning)}), id = k ? 'words-2' : 'words'
      return {id, src: put('glossary', null, {id, from: ['read']}, {words: own.map((w, i) => [icons[i], w.word, w.meaning, toneOf(w.word, project)])})} }) },
  step: (c, {project, words, good, n}) => {
    const run = good.run, from = run.record ? {from: ['run'], proof: run.record} : {from: ['read'], sub: words.madeUp}
    const icons = iconsOf(c.does.map((x) => x.title), project, {taken: ['code', 'user'], texts: c.does.map((x) => x.text)}), [a, b] = [c.in, c.out].map(rowsOf), left = 6 - a - b
    const does = c.does.map((x, i) => [icons[i], {title: x.title, text: x.text}, toneOf(x.title, project)]), user = {title: words.atThisStep, text: c.user}
    const told = block('panel', {icon: 'code', tone: 'none', title: words.codeDoes}, block('list', left ? does : [...does, ['user', user]], {tone: 'none', even: true})), options = {id: `run-${n}`, role: 'run', ...from}
    // Short data leaves room under itself.
    // Several steps in a row with one look tire the eye, so they take turns. What is shown decides which ways there are.
    if (left === 2 && n % 2 === 0) return put('page', run.steps[n - 1], options, [6, 2, exampleOf(c.in, true)], [6, 2, exampleOf(c.out)], ...c.does.map((x, i) => [12 / c.does.length, 3, block('tile', {icon: icons[i], tone: toneOf(x.title, project), title: x.title, text: x.text})]), [12, 1, block('note', 'user', c.user)])
    if (left !== 2 && n % 3 === 0) return put('page', run.steps[n - 1], options, [7, a + b, told], [5, a, exampleOf(c.in, true)], [5, b, exampleOf(c.out)], ...(left ? [[12, 1, block('note', 'user', c.user)]] : []))
    if (left === 2) return put('page', run.steps[n - 1], options, [6, 2, exampleOf(c.in, true)], [6, 6, told], [6, 2, exampleOf(c.out)], [6, 2, block('tile', {icon: 'user', tone: 'none', ...user, wide: true})])
    return put('page', run.steps[n - 1], options, [5, a, exampleOf(c.in, true)], [7, a + b, told], [5, b, exampleOf(c.out)], ...(left ? [[12, 1, block('note', 'user', c.user)]] : []))
  },
  before: (c, {words, good, project}) => c.none ? [] : put('page', c.title, {id: 'before', role: 'run', result: ['before', 'after'], from: ['run'], proof: [c.record, good.run?.record].filter(Boolean)}, ...[c.old, c.now].map((x) => [6, Math.max(rowsOf(c.old), rowsOf(c.now)), exampleOf(x)]),
    ...(Math.max(rowsOf(c.old), rowsOf(c.now)) > 2 ? tilesOf([...sides(c, words), {title: words.codeDoes, text: c.how, icon: 'code'}], project) : [...tilesOf(sides(c, words).map((x) => ({...x, w: 6})), project), [12, 1, block('note', 'code', c.how)]])),
  screen: (c, {found, project}) => {
    if (c.none) return []
    const kind = screenKind(found)
    if (kind === 'data') { const [method, route] = c.endpoint.split(' '); return put('screenData', c.title, {id: 'screen'}, {method, route, when: c.when, screen: c.screen, alt: c.alt, component: c.component || undefined, links: c.links}) }
    if (kind === 'look') return put('beforeAfter', c.title, {id: 'screen'}, {before: {screen: c.old, alt: c.oldAlt}, after: {screen: c.screen, alt: c.alt}, changes: c.changes})
    return put('page', c.title, {id: 'screen', from: ['run'], proof: [c.screen]}, [8, 6, block('shot', `screens/${c.screen}.png`, c.alt)], ...tilesOf(c.items.map((x) => ({...x, h: 2})), project))
  },
  idea: (c, {words, good, n, project}) => put('page', good.ideas.ideas[n - 1], {id: `idea-${n}`, role: 'idea', from: ['read'], status: c.whyAt ? undefined : 'open'},
    [8, 3, block('code', {file: c.code.file, lines: linesOf(c.code.lines), marks: Object.fromEntries(c.notes.map((x, i) => [x.line, i + 1]))})], [4, 3, block('notes', c.notes.map((x) => [x.title, x.text]))],
    ...whyOf(tilesOf([{title: words.flow, text: c.how, icon: 'path'}, {title: words.whySo, text: c.why ?? '', icon: 'question', small: c.whyAt ? `\`${c.whyAt}\`` : undefined}, {title: words.withoutIt, text: c.without, icon: 'warning', tone: 'warn'}], project), c, words, c.whyAt)),
  tree: ({lead, ...c}) => put('tree', null, {id: 'tree', from: ['read']}, c),
  code: (c, {n}) => put('walkthrough', c.title, {id: `code-${n}`, from: ['read']}, {file: c.code.file, lines: linesOf(c.code.lines), called: c.called, notes: c.notes.map((x) => [Number(x.line), x.title, x.text, ...(x.status ? [statusOf(x.status)] : [])])}),
  failure: (c, {project, words}) => { const icons = iconsOf(c.steps.map((x) => x.title), project, {taken: ['question', 'fire', 'wrench', ...(c.steps.some((x) => x.bad) ? ['check-circle'] : [])], texts: c.steps.map((x) => x.text)}); return put('failure', c.title, {id: 'failure', from: c.record ? ['run'] : ['read'], proof: c.record || undefined, status: statusOf(c.status), ...(c.status.is === 'intended' && {sub: `${words.decidedAt}: \`${c.status.at}\``})}, {steps: c.steps.map((x, i) => ({icon: icons[i], tone: x.bad ? 'bad' : 'none', title: x.title, text: x.text})), why: c.why, threat: c.threat, fix: c.fix}) },
  whatif: (c, {project}) => { const icons = iconsOf(c.holds.map((x) => x.title), project, {texts: c.holds.map((x) => x.text)}), others = iconsOf(c.hands.map((x) => x.title), project, {taken: [...icons, 'check-circle'], texts: c.hands.map((x) => x.text)}); return put('whatIf', null, {id: 'whatif', from: ['read']}, {holds: c.holds.map((x, i) => [icons[i], x.title, x.text]), hands: c.hands.map((x, i) => [others[i], x.title, x.text, ...(x.status ? [statusOf(x.status)] : [])])}) },
  limits: (c, {words, project}) => c.rows?.length ? tables('limits', c.title, words.limitHeads, c.rows.map((r) => [r.what, r.value, r.then, `\`${r.where}\``]), [27, 16, 32, 25], {role: 'limits', from: ['read']}, project) : [],
  silent: (c, {words, project}) => c.rows?.length ? tables('silent', c.title, words.silentHeads, c.rows.map((r) => [r.what, `\`${r.where}\``, r.data, r.cause]), [26, 24, 25, 25], {role: 'silent', from: ['read'], status: statusOf(c.status)}, project) : [],
  local: (c, {words, project}) => put('page', c.title, {id: 'local', role: 'local', from: ['read']}, ...c.commands.map((x) => [6, 2, block('example', {title: x.title, lang: 'bash', text: x.command, proof: x.record || undefined})]),
    ...tilesOf([{title: words.youSee, text: c.see, icon: 'eye'}, {title: words.replaced, text: c.replaced, icon: 'info'}, {title: words.startBreak ?? words.start, text: c.first, icon: 'bug'}], project), [12, 1, block('note', 'folder-open', words.startsIn)]),
  change: (c, {words, project}) => tables('change', c.title, words.changeHeads, c.rows.map((r) => [r.what, r.edit, r.also, r.test]), [24, 28, 26, 22], {role: 'change', from: ['read']}, project),
  myths: (c, {project}) => c.rows?.length ? put('myths', c.title, {id: 'myths', from: ['read']}, {rows: c.rows.map((r, i) => [r.think, r.fact, `\`${r.where}\``, iconsOf(c.rows.map((x) => x.think), project, {taken: ['x-circle', 'check-circle'], texts: c.rows.map((x) => x.fact)})[i]]), source: c.source ? `\`${c.source}\`` : undefined}) : [],
  analogy: (c, {project}) => c.none ? [] : put('analogy', c.title, {id: 'analogy'}, {like: c.like, ...Object.fromEntries(['same', 'ends'].map((k) => { const icons = iconsOf(c[k].map((x) => x.title), project, {texts: c[k].map((x) => x.text)}); return [k, c[k].map((x, i) => [icons[i], x.title, x.text])] }))}),
  contrast: (c, all) => contrastOf(c, all),
  questions: (c, all) => questionsOf(c, all),
  chapter: (c, {n, words, project}) => { const icons = goalIcons(c.goals, project); return put('chapter', words.chapters[n - 1], {icon: (n === words.chapters.length ? 'wrench' : ['compass', 'path', 'plugs-connected', 'lightbulb', 'shield-check', 'code'][n - 1]) ?? iconsOf([words.chapters[n - 1]], project)[0], art: `art/chapter-${n}.svg`, text: c.text, goals: c.goals.map((g, i) => [icons[i], g]), ask: [c.ask, c.answer]}) },
  stack: (c, {project}) => { const icons = iconsOf(c.items.map((x) => x.name), project); return put('stack', null, {id: 'stack', from: ['read']}, c.items.map((x, i) => ({...x, ...(!project.logos?.[x.name] && {icon: icons[i]})}))) },
  files: (c, {project}) => put('firstFiles', null, {id: 'files', from: ['read']}, {parts: Object.fromEntries(Object.keys(project.parts).map((name) => { const files = c.parts.find((p) => p.part === name)?.files ?? [], icons = iconsOf(files.map((f) => `\`${f.file}\``), project); return [name, files.map((f, i) => [icons[i], `\`${f.file}\``, f.what])] })), note: ['info', c.note]}),
  calls: (c, {project}) => { const icons = iconsOf(c.who.map((x) => x.name), project), id = (name) => 'c' + c.who.findIndex((x) => x.name === name)
    return put('page', c.title, {id: 'calls', from: ['read']}, [8, 6, block('sequence', c.who.map((x, i) => [id(x.name), x.name, project.logos?.[x.name] ? `logo:${x.name}` : project.parts[x.name]?.icon ?? icons[i], project.parts[x.name]?.tone ?? 'none', ...(x.file ? [path.basename(x.file)] : [])]), c.calls.map((x) => [id(x.from), id(x.to), x.call ? `\`${x.call}\`: ${x.text}` : x.text, {call: '', answer: 'back', event: 'event'}[x.kind], 'none']))], ...tilesOf([c.first, c.second], project)) },
  outside: (c, {words, project}) => tables('outside', c.title, words.outsideHeads, c.rows.map((r) => [r.name, r.when, r.back]), [32, 34, 34], {from: ['read']}, project),
  request: (c, {project}) => { const icons = iconsOf(c.errors.map((x) => x.title), project); return put('request', c.title, {id: 'request', from: ['read']}, {...c, lead: undefined, title: undefined, note: c.answer.split('\n').length < 5 ? ['info', c.note] : undefined, errors: c.errors.map((x, i) => [icons[i], x.title, x.text])}) },
  state: (c, {words, project}) => tables('state', c.title, words.stateHeads, c.rows.map((r) => [r.name, r.means, r.who]), [27, 43, 30], {from: ['read']}, project),
  operations: (c, {words, found, project}) => { const names = found.tables.slice(0, 5).map((t) => t.name), icons = iconsOf(c.rows.map((r) => r.action), project); return put('operations', c.title, {id: 'operations', from: ['read']}, {head: [words.actionHead, ...names.map((n) => `\`${n}\``)], rows: c.rows.map((r, i) => [[icons[i], r.action, 'none'], ...names.map((n) => r[n] === 'nothing' ? '' : r[n])]), code: c.rows.map((r) => r.code)}) },
  complaints: (c, {project}) => { const icons = iconsOf(c.rows.map((r) => r.says), project, {texts: c.rows.map((r) => r.fix)}); return put('complaints', null, {id: 'complaints', from: ['read']}, {rows: c.rows.map((r, i) => [icons[i], r.says, r.look, r.fix]), note: ['info', c.note]}) },
  findings: (c) => put('assessment', null, {id: 'findings', from: ['read']}, c.items.map((x) => ({...x, from: 'read'}))),
  repairs: (c, {words, project}) => put('priorities', null, {id: 'repairs', from: ['idea']}, {rows: c.rows.map((r) => [r.what, r.harm, r.fix, words.idea, r.serious ? 'bad' : 'warn'])}),
  // Two files make no page. The reason why they are left out says what they are.
  rest: (c, {words, project}) => few(c.files) ? [] : tables('rest', words.restTitle, words.restHeads, Object.entries(c.files).map(([f, t]) => [`\`${path.basename(f)}\``, t]), [32, 68], {from: ['read']}, project),
}

/** Pages that need no answers: what the marks mean, how big it is. */
const legendOf = ({project, words, good}) => put('legend', null, {id: 'legend', from: ['read']}, {parts: Object.fromEntries(Object.keys(project.parts).map((n) => [n, partsOf(good)[n]])), grades: [words.gradeGood, words.gradeBetter, words.gradeChange], origins: {run: words.originRun, read: words.originRead, doc: words.originDoc, idea: words.originIdea}})
const factName = (f) => 'lines_' + path.basename(f).replace(/\W+/g, '_')
const sizeOf = ({words, source, good, project, found}) => put('size', null, {id: 'size', from: ['read']}, {stats: [['files', '{files}', words.statFiles, 'none'], ['code', '{lines}', words.statLines, 'none'], found.tests.length ? ['test-tube', '{testfiles}', words.statTests, 'none'] : ['stack', '{parts}', words.statParts, 'none'], ['folder-open', '{folders}', words.statFolders, 'none']],
  bars: {title: words.largest, items: largest(source).slice(0, 4).map((x, i, all) => [iconsOf(all.map((y) => `\`${path.basename(y.file)}\``), project)[i], `\`${path.basename(x.file)}\``, `{${factName(x.file)}}`, 'none', `{${factName(x.file)}}`])}, note: ['info', good.about.start]})

/** One page to keep at hand, made from what the other cards say. */
export function sheetOf({good, project}) {
  const {local, complaints, whatif} = good, rows = good.limits?.rows ?? []
  if (!local || !(complaints ?? whatif)) return []
  const items = (list, most) => { const own = list.slice(0, most), icons = iconsOf(own.map((x) => x[2] ?? x[0]), project); return own.map(([title, text], i) => [icons[i], title, text]) }
  const limits = rows.length > 1 ? items(rows.map((r) => [r.value, r.what, r.what]), 4) : undefined
  const fails = complaints ? complaints.rows.map((r) => [r.says, r.fix]) : whatif.hands.map((x) => [x.title, x.text])
  // Beside the limits a column is narrow: three things to do fit only if they are short.
  const most = !limits ? 4 : fails.slice(0, 3).every(([title, text]) => seenLength(title) <= 30 && seenLength(text) <= 48) ? 3 : 2
  return [{id: 'sheet', page: 'sheet', src: put('sheet', null, {id: 'sheet', from: ['read']}, {start: items(local.commands.map((x) => [x.title, `\`${x.command.replace(/\s*\n\s*/g, ' ')}\``]), 2), limits, fails: items(fails, most), to: complaints ? undefined : 'whatif'})}]
}

/** Which pages stand in which chapter of the full version. */
const CHAPTERS = [['words', 'stack', 'legend', 'map', 'analogy', 'size', 'tree', 'files'], ['calls', 'before', 'step', 'screen'], ['outside', 'request', 'state', 'operations'], ['idea', 'myths', 'rest'], ['failure', 'whatif', 'limits', 'silent', 'complaints', 'findings'], ['code', 'contrast'], ['local', 'change', 'repairs', 'sheet']]
/** The same for the short version, and what it leaves to the full one first when it gets too long. */
const SHORT_LEAVES = [(x) => x.name === 'whatif', (x) => x.name === 'idea' && x.n > 2]
const SHORT_ORDER = ['words', 'map', 'before', 'step', 'screen', 'idea', 'tree', 'code', 'failure', 'whatif', 'limits', 'silent', 'local', 'change', 'sheet']

/** The lead of a card goes to every page the card makes: a list that goes on over two pages is opened at either of them. */
const leading = (src, lead) => lead && typeof src === 'string' ? src.replace(/^(\w+\((?:null|"(?:[^"\\]|\\.)*"), \{)/, (head) => `${head}lead: ${JSON.stringify(lead)}, `) : src
/** What the good cards make: {name of the form: [{id, page, src, n}]}. */
function madeOf(all, pages) {
  const made = {}
  for (const c of all.cards) if (c.state === 'good') {
    const {n, id, form, value} = c, name = form.page ?? Object.keys(FORMS).find((k) => FORMS[k] === form), make = pages[name === 'ask' ? 'questions' : name], key = name === 'ask' ? id : name === 'topic' && /^t\d+-/.test(id) ? id.split('-')[0] : name
    if (!make) continue
    const out = make(value, {...all, n, id, form})
    ;(made[key] ??= []).push(...(Array.isArray(out) ? out : [{id, src: out, page: name === 'step' ? `run-${n}` : id}]).map((x) => ({page: x.id, ...x, src: leading(x.src, value.lead), n})))
  }
  return made
}
const coverOf = (project) => ({id: 'cover', src: `cover(${JSON.stringify({title: project.title, art: 'art/cover.svg'}).replace(/"(\w+)":/g, '$1: ')})`})
/** The pages in the order of the chapters. The openers come when all of them are there, half of them would give wrong numbers. */
function chaptersOf(made, chapters, start) {
  const full = [...start], openers = Object.fromEntries((made.chapter ?? []).map((x) => [x.n, x])), complete = Object.keys(openers).length === chapters.length
  chapters.forEach((names, i) => { if (complete) full.push(openers[i + 1]); for (const n of names) full.push(...(made[n] ?? [])); full.push(...(made[`questions-${i + 1}`] ?? [])) })
  return full
}
/** The pages of the short version. order: the forms in their order. leaves: what goes first when it is longer than SHORT_AIM, one page after another. */
function shortOf(all, made, order, leaves) {
  const {project, good} = all, alone = !(project.versions ?? ['full', 'short']).includes('full'), asked = (good.questions?.questions ?? []).map((q) => q.from)
  const own = order.flatMap((n) => (made[n] ?? []).filter((x) => n !== 'code' || x.n === 1).map((x) => ({...x, name: n})))
  // The page a question sends to stays. The cheat sheet repeats what other pages say, so without a full version it needs the page about the failures.
  const drop = (find) => { const i = own.findLastIndex((x) => find(x) && !asked.includes(x.page) && !(alone && x.name === 'whatif')); if (i < 0) return false; own.splice(i, 1); return true }
  // The cover, the summary, the questions, the contents and the answers are five more pages, the cheat sheet does not count.
  while (own.filter((x) => x.name !== 'sheet').length + 5 > SHORT_AIM && leaves.some(drop)) { /* one page less */ }
  if (alone && !own.some((x) => x.name === 'limits')) own.splice(0, Infinity, ...own.flatMap((x) => x.name === 'sheet' ? sheetOf({...all, good: {...good, limits: undefined}}).map((y) => ({...y, name: 'sheet'})) : [x]))
  return [coverOf(project), ...(made.about ?? []), ...own, ...(made.questions ?? [])].map(({id, page, src}) => ({id, src: alone || ['cover', 'questions'].includes(id) || !all.inFull(page) ? src : `reuse(${JSON.stringify(page)})`}))
}
/** The files of a document from another set of cards. first: the page after the cover. short: {order, leaves} of the short version. */
export function drawChapters({pages, chapters, first, more, short, ...all}) {
  const made = {...madeOf({...all, chapters}, pages), ...more?.(all)}, versions = all.project.versions ?? ['full', 'short']
  return {
    ...(versions.includes('full') && {'pages.mjs': chaptersOf(made, chapters, [coverOf(all.project), ...(made[first] ?? [])])}),
    ...(versions.includes('short') && {'short.mjs': shortOf({...all, inFull: () => true}, made, short.order, short.leaves)}),
  }
}

/** {file: [{id, src}]}. While cards are missing, only the pages of the good ones stand there. */
export function drawCode(all) {
  const {project, good} = all, versions = project.versions ?? ['full', 'short'], made = madeOf({...all, chapters: CHAPTERS}, PAGES)
  if (good.stack && Object.keys(project.parts).length > 1) made.legend = [{id: 'legend', page: 'legend', src: legendOf(all)}]
  if (good.about && good.stack) made.size = [{id: 'size', page: 'size', src: sizeOf(all)}]
  made.sheet = sheetOf(all)
  return {
    ...(versions.includes('full') && {'pages.mjs': chaptersOf(made, CHAPTERS, [coverOf(project)])}),
    // The full version of a document about code has no page with the summary.
    ...(versions.includes('short') && {'short.mjs': shortOf({...all, inFull: (page) => page !== 'about'}, made, SHORT_ORDER, SHORT_LEAVES)}),
  }
}

/** The page of a card has the id of the card, except for a few. */
export const cardOf = ({id = ''}) => /^t\d+-\d+/.test(id) ? id.match(/^t\d+-\d+/)[0] : id === 'about' || id === 'size' ? 'about' : id === 'legend' ? 'start' : id === 'sheet' ? 'local' : id.replace(/^run-/, 'step-').replace(LONG, '$1')

/** The font of the project, if there is a package with it. Otherwise the one of the sample, and the file says so. */
export function dress(work, font, commit) {
  const file = path.join(work, 'theme.css'), old = fs.readFileSync(file, 'utf8'), model = fs.readFileSync(path.join(skill.template, 'theme.css'), 'utf8')
  // The pictures of the sample belong to its pages, and those are gone. Only the sample shop itself has their commit.
  for (const f of fs.existsSync(path.join(skill.template, 'screens')) ? fs.readdirSync(path.join(skill.template, 'screens')) : []) {
    const own = path.join(work, 'screens', f), of = JSON.parse(fs.readFileSync(path.join(skill.template, 'screens', f.replace(/\.\w+$/, '.json')), 'utf8')).commit
    if (of !== commit && fs.existsSync(own) && fs.readFileSync(own).equals(fs.readFileSync(path.join(skill.template, 'screens', f)))) fs.rmSync(own)
  }
  // A theme somebody has written stays.
  if (old !== model && !old.startsWith('/* Made from the first card')) return
  const slug = String(font ?? '').toLowerCase().replace(/ (variable|sans-serif)$/, '').replace(/\s+/g, '-'), head = (why) => `/* Made from the first card. ${why} */\n`
  if (old.startsWith(head(`Font: ${font || 'none'}`).slice(0, -4))) return
  let css = model.replace(/^\/\*[\s\S]*?\*\/\n/, ''), why = `Font: ${font || 'none'}`
  if (font && !['inter', 'jetbrains-mono'].includes(slug)) {
    try { execFileSync('npm', ['install', '--no-audit', '--no-fund', '--loglevel=error', `@fontsource-variable/${slug}`], {cwd: work, stdio: 'ignore', timeout: 90000}) } catch { /* there is no such package */ }
    const sheet = path.join(work, 'node_modules/@fontsource-variable', slug, 'index.css'), family = fs.existsSync(sheet) && fs.readFileSync(sheet, 'utf8').match(/font-family:\s*['"]([^'"]+)/)?.[1]
    if (family) css = css.replace('@fontsource-variable/inter/', `@fontsource-variable/${slug}/`).replace("'Inter Variable'", `'${family}'`)
    else why += ', there is no package with it, so Inter stands in'
  }
  fs.writeFileSync(file, head(why) + css)
}

/** What project.json gets from the cards. The rest of it belongs to the author. */
export function settle({work, good, source, words}) {
  const s = good.start, model = JSON.parse(fs.readFileSync(path.join(skill.template, 'project.json'), 'utf8'))
  dress(work, s.font, source.commit)
  const project = setProject(work, (p) => {
    if (p.title === model.title && p.footer === model.footer) for (const k of ['terms', 'example', 'icons', 'facts', 'numbers', 'notInCode', 'logos', 'parts']) p[k] = {}
    Object.assign(p, {title: s.title, footer: s.project, author: p.author === model.author ? s.project : p.author, language: s.language, scope: s.scope, versions: versionsOf(s.versions, p.versions), maxPages: lengthOf(s.pages)}, s.base ? {base: s.base} : {})
    if (!s.base) delete p.base
    p.colors = s.color ? {brand: s.color, from: s.colorFrom} : {brand: '#2456c9', from: 'proposed: no brand colour was found in the project'}
    const icons = partIcons(s)
    p.parts = Object.fromEntries(s.parts.map((x, i) => [x.name, {icon: icons[i], tone: 'abc'[i], ...(x.object && {object: x.object})}]))
    if (good.words) p.terms = Object.fromEntries(good.words.words.map((w) => [w.word, {instead: w.instead ?? [], ...(p.terms?.[w.word]?.known && {known: p.terms[w.word].known})}]))
    const stack = good.stack?.items ?? [], things = [...stack.filter((x) => x.kind !== 'approach').map((x) => x.name), ...(good.map ? [...good.map.left, ...good.map.right].map((x) => x.name) : []), ...(good.calls?.who ?? []).map((x) => x.name)]
    for (const name of new Set(things)) {
      const logo = logoOf(work, name)
      if (logo) (p.logos ??= {})[name] ??= logo.slug
      else if (stack.some((x) => x.name === name && x.kind !== 'approach') && !p.logos?.[name]) (p.noLogo ??= {})[name] ??= 'simple-icons has no logo of this name'
    }
    if (good.stack) p.notInStack = Object.fromEntries((good.stack.left ?? []).map((x) => [x.name, x.why]))
    if (good.stack && good.about && p.versions.includes('full')) {
      const count = {...Object.fromEntries(largest(source).slice(0, 4).map((x) => [factName(x.file), `wc -l < '${x.file}'`])), folders: `find ${s.scope.map((x) => `'${x}'`).join(' ')} -type d | wc -l`}
      for (const [k, v] of Object.entries(count)) (p.facts ??= {})[k] ??= v
    }
    // Only the full version shows the size.
    if (!p.versions.includes('full')) for (const k of ['folders', ...largest(source).slice(0, 4).map((x) => factName(x.file))]) delete p.facts?.[k]
    const reason = (name, why) => { if (why) (p.noPage ??= {})[name] = why; else if (p.noPage) delete p.noPage[name] }
    if (good.limits) reason('limits', good.limits.rows?.length ? '' : good.limits.none)
    if (good.silent) reason('silent', good.silent.rows?.length ? '' : good.silent.none)
    if (good.myths) reason('myths', good.myths.rows?.length ? '' : good.myths.none)
    if (good.screen?.none) for (const k of ['screenData', 'beforeAfter']) (p.ownDesign ??= {})[k] = good.screen.none
    if (good.before) reason('before', good.before.none)
    if (good.rest && few(good.rest.files)) for (const [f, what] of Object.entries(good.rest.files)) (p.leaveOut ??= {})[f] = what
  })
  dropSample(work, project.versions)
  paint({work, project})
}
/** The illustrations, unless somebody has put better ones there. */
export function paint({work, project}) {
  const parts = Object.entries(project.parts).map(([name, x]) => ({name, tone: x.tone, object: x.object})), topics = (project.versions ?? ['full']).includes('full') ? project.subject?.topicArt ?? [] : [], folder = path.join(work, 'art')
  fs.mkdirSync(folder, {recursive: true})
  // The chapters about the topics stand before the last one, the practice.
  const scenes = project.subject ? CHAPTER_SCENES : CODE_SCENES
  for (const [i, scene] of ['cover', ...scenes.slice(0, -1), ...topics, scenes.at(-1)].entries()) {
    const file = path.join(folder, i ? `chapter-${i}.svg` : 'cover.svg'), svg = (Array.isArray(scene) ? drawTopicArt(scene, i - scenes.length) : draw(scene, parts)).replace('<svg ', '<svg data-made="cards" ')
    const old = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : ''
    if ((!old || old.includes('data-made="cards"')) && old !== svg) fs.writeFileSync(file, svg)
  }
}
