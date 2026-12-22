// Rules for the settings, the look, the texts and the completeness of a document. Every rule names the way out.
import fs from 'node:fs'
import path from 'node:path'
import {WORDS} from './voice.mjs'
import {checkSurvey} from './survey.mjs'
import {checkFonts} from './typography.mjs'
import {COLORS, SIGHT, apart, contrast, mix, rgb} from './colors.mjs'
import {ICONS, TONES, nearest} from './kit.mjs'
import {EXPECTED, SHORT} from './patterns.mjs'

const same = (a, b) => fs.existsSync(a) && fs.existsSync(b) && fs.readFileSync(a).equals(fs.readFileSync(b))

export function checkSettings({project, say, template, work}) {
  const model = JSON.parse(fs.readFileSync(path.join(template, 'project.json'), 'utf8'))
  const optional = ['web', 'keywords', 'numbers', 'notInCode', 'notInIndex', 'leaveOut', 'facts', 'icons', 'ownDesign', 'indirect', 'notInStack', 'noLogo', 'versions', 'formats', 'style', 'words', 'own', 'example', 'frontend', 'base', 'notRecorded', 'notOnScreen']
  for (const k of Object.keys(project)) if (!(k in model) && !optional.includes(k)) say('settings', `project.json: there is no setting "${k}". Close: ${nearest(k, [...Object.keys(model), ...optional])}`)
  for (const k of Object.keys(model)) if (!optional.includes(k) && (project[k] === undefined || project[k] === '')) say('settings', `project.json: "${k}" is missing`)
  for (const k of Object.keys(WORDS.en)) if (!project.words?.[k]) say('settings', `project.json: words.${k} is missing. For a language that has no words in scripts/pdf/words.json, translate all of "en" from there`)
  const usual = WORDS[project.language?.slice(0, 2)]
  for (const [k, v] of Object.entries(project.own ?? {})) if (!(k in WORDS.en)) say('settings', `project.json: words has "${k}", there is no such word`)
  else if (usual && JSON.stringify(v) !== JSON.stringify(usual[k]) && !(v in (project.style ?? {}))) say('style', `project.json: remove "${k}": "${v}" from words, the skill says "${usual[k]}". If yours is better, give the reason in style`)
  if (!Array.isArray(project.scope) || !project.scope.length) say('settings', 'project.json: scope is a list of folders or files the document explains')
  for (const k of ['notInCode', 'numbers', 'leaveOut', 'icons', 'ownDesign', 'indirect', 'notInStack', 'noLogo', 'style', 'example']) for (const [name, why] of Object.entries(project[k] ?? {})) if (typeof why !== 'string' || why.trim().length < 8) say('settings', `project.json: ${k}["${name}"] needs a reason in words`)
  for (const k of Object.keys(project.icons ?? {})) if (k in ICONS) say('settings', `project.json: the icon "${k}" is in the set already and means "${ICONS[k]}". Remove it from icons`)
  for (const k of Object.keys(project.ownDesign ?? {})) if (!EXPECTED.includes(k)) say('settings', `project.json: ownDesign["${k}"]: there is no such ready page. Close: ${nearest(k, EXPECTED)}`)
  for (const [word, x] of Object.entries(project.terms ?? {})) {
    for (const k of Object.keys(x ?? {})) if (!['instead', 'known'].includes(k)) say('settings', `project.json: terms["${word}"] has "${k}". Use instead: [other names not to write] and known: "why the reader understands it before it is explained"`)
    if (!Array.isArray(x?.instead)) say('settings', `project.json: terms["${word}"] needs instead: the other names of this thing, which the document must not use. [] if there are none`)
    if (x?.known !== undefined && String(x.known).trim().length < 8) say('settings', `project.json: terms["${word}"].known needs a reason in words`)
  }
  const parts = Object.entries(project.parts ?? {})
  if (!parts.length) say('settings', 'project.json: parts gives every part of the module its icon and tone: {"Payments": {"icon": "credit-card", "tone": "a"}}')
  for (const [name, x] of parts) {
    if (!TONES.includes(x?.tone)) say('settings', `project.json: parts["${name}"] has the tone "${x?.tone}". Use one of: ${TONES.join(', ')}`)
    if (!(x?.icon in ICONS) && !(x?.icon in (project.icons ?? {}))) say('settings', `project.json: parts["${name}"] has the icon "${x?.icon}", it is not in the set. Close: ${nearest(String(x?.icon), Object.keys(ICONS))}`)
  }
  for (const key of ['icon', 'tone']) for (const [i, [name, x]] of parts.entries()) {
    const twin = parts.slice(0, i).find((y) => y[1]?.[key] === x?.[key])
    if (twin) say('settings', `project.json: the parts "${twin[0]}" and "${name}" have the same ${key}`)
  }
  const versions = project.versions ?? ['full', 'short']
  if (!Array.isArray(versions) || !versions.length || versions.some((v) => !['full', 'short'].includes(v))) say('settings', 'project.json: versions is ["full", "short"], ["full"] or ["short"]')
  const formats = project.formats ?? ['html']
  if (!Array.isArray(formats) || !formats.length || formats.some((f) => !['html', 'pdf'].includes(f))) say('settings', 'project.json: formats is ["html"], ["pdf"] or ["html", "pdf"]')
  try { new Intl.DateTimeFormat(project.language) } catch { say('settings', `project.json: "${project.language}" is not a language code like en or pt-BR`) }
  if (project.language && !project.language.startsWith('en')) {
    const left = Object.keys(WORDS.en).filter((k) => JSON.stringify(project.words?.[k]) === JSON.stringify(WORDS.en[k]))
    if (left.length) say('language', `project.json: these words are still in English: ${left.join(', ')}`)
  }
}

// ---- the look

/** Measures a palette, whoever made it. tones: the colours of the parts in use. */
export function checkPalette(colors, tones, say) {
  const color = (k) => colors[k] ? rgb(colors[k]) : null
  const need = (front, back, name, behind) => {
    if (front && back && contrast(front, back) < 4.5) say('contrast', `colours: --${name} on ${behind} has contrast ${contrast(front, back).toFixed(1)}, at least 4.5 is needed`)
  }
  for (const k of ['ink', 'text', 'mute']) { need(color(k), color('page'), k, '--page'); need(color(k), color('panel'), k, '--panel') }
  for (const k of ['accent', 'good', 'warn', 'bad', 'none', 'a', 'b', 'c', 'd']) if (color(k) && color('panel')) {
    need(color(k), mix(color(k), color('panel'), .1), k, 'its own tint')
    need(color('panel'), color(k), 'panel', `--${k}`)
  }
  // Arrows and icons stand on the page itself, and the parts must differ for people who see colours differently.
  for (const k of TONES) if (color(k) && color('page') && contrast(color(k), color('page')) < 3) say('contrast', `colours: arrows in --${k} on --page have contrast ${contrast(color(k), color('page')).toFixed(1)}, at least 3 is needed`)
  tones.forEach((a, i) => tones.slice(i + 1).forEach((b) => {
    for (const [name, matrix] of Object.entries(SIGHT)) {
      const far = apart(color(a), color(b), matrix)
      if (far < .045) say('access', `colours: the parts --${a} and --${b} look the same ${name} (difference ${far.toFixed(3)}, at least 0.045 is needed). Make one lighter or darker`)
    }
  }))
  for (const k of COLORS.filter((x) => /^code-(?!page)/.test(x))) if (color('code-page') && color('accent') && color('panel')) {
    need(color(k), color('code-page'), k, '--code-page')
    need(color(k), mix(color('accent'), color('panel'), .1), k, 'a marked line')
  }
}

/** theme.css may only import fonts and set the fonts and the corners. The palette is measured once more. Returns the two font families. */
export function checkTheme({work, project, say, template, mode, untouched, colors}) {
  const read = (folder) => fs.readFileSync(path.join(folder, 'theme.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
  const css = read(work), values = (text) => Object.fromEntries([...text.matchAll(/--([\w-]+)\s*:\s*([^;}]+)/g)].map((m) => [m[1], m[2].trim()]))
  const model = values(read(template)), mine = values(css)
  const rest = css.replace(/@import\s+url\([^)]*\)\s*;/g, '').replace(/@font-face\s*\{[^}]*\}/g, '').replace(/:root\s*\{[^}]*\}/, '').trim()
  if (rest) say('theme', `theme.css may hold only @import, @font-face and one :root with variables. Remove: ${rest.slice(0, 60)}`)
  for (const [, url] of css.matchAll(/url\(\s*['"]?([^'")]+)/g)) if (!fs.existsSync(path.join(work, url))) say('theme', `theme.css: no file ${url}`)
  for (const k of Object.keys(mine)) if (COLORS.includes(k)) say('theme', `theme.css: remove the colour --${k}. All colours are worked out from colors in project.json`)
  else if (!(k in model)) say('theme', `theme.css: there is no variable --${k}. Close: ${nearest(k, Object.keys(model))}`)
  for (const k of Object.keys(model)) {
    if (!mine[k]) say('theme', `theme.css: --${k} is missing`)
  }
  if (!untouched && ['build', 'sample'].includes(mode) && same(path.join(work, 'theme.css'), path.join(template, 'theme.css'))) say('theme', 'theme.css still has the placeholder look. Take the fonts from the project')
  const model_ = JSON.parse(fs.readFileSync(path.join(template, 'project.json'), 'utf8')).colors
  if (!untouched && ['build', 'sample'].includes(mode) && project.colors?.from === model_.from) say('theme', 'project.json: colors still has the placeholder of the sample. Take the brand colour from the project and say in from where it was found')
  checkPalette(colors, [...new Set(Object.values(project.parts ?? {}).map((x) => x.tone))], say)
  if (mine.radius && !(/^\d+(\.\d+)?px$/.test(mine.radius) && parseFloat(mine.radius) <= 24)) say('theme', `theme.css: --radius is ${mine.radius}, it must be from 0px to 24px`)
  if (mine.font && mine.mono) checkFonts({work, fonts: ['font', 'mono'].map((k) => mine[k].split(',')[0].replace(/['"]/g, '').trim()), language: project.language, say})
  return ['font', 'mono'].map((k) => (mine[k] ?? '').split(',')[0].replace(/['"]/g, '').trim())
}

// ---- the texts

const SECRETS = [[/AKIA[0-9A-Z]{16}/, 'an AWS key'], [/-----BEGIN [A-Z ]*PRIVATE KEY/, 'a private key'], [/\bgh[pousr]_\w{30,}|\bgithub_pat_\w{30,}/, 'a GitHub token'], [/\b[sr]k_(live|test)_\w{10,}|\bsk-[\w-]{20,}/, 'an API key'], [/\bxox[abposr]-[\w-]{10,}/, 'a Slack token'], [/\beyJ[\w-]{10,}\.[\w-]{10,}\./, 'a login token'], [/\bAIza[\w-]{30,}/, 'a Google key'], [/:\/\/[^\s:/@]+:[^\s@/$]{3,}@/, 'a password in an address'], [/\b(password|passwd|secret|token|api_?key)["']?\s*[:=]\s*["'][^"'$\s{<]{8,}["']/i, 'a password or a key']]
const HTTP = new Set([200, 201, 202, 204, 301, 302, 303, 304, 307, 308, 400, 401, 402, 403, 404, 405, 409, 410, 412, 413, 415, 422, 423, 429, 500, 501, 502, 503, 504])
const ALPHABET = {ru: /\p{Script=Cyrillic}/u, uk: /\p{Script=Cyrillic}/u, bg: /\p{Script=Cyrillic}/u, sr: /\p{Script=Cyrillic}/u, el: /\p{Script=Greek}/u, he: /\p{Script=Hebrew}/u, ar: /\p{Script=Arabic}/u, ja: /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u, zh: /\p{Script=Han}/u, ko: /\p{Script=Hangul}/u}
const WORDING = JSON.parse(fs.readFileSync(new URL('./wording.json', import.meta.url), 'utf8'))
const LONGEST = 20, NAMES = 3
// Blocks whose texts are labels, not sentences.
const LABELS = ['title', 'sub', 'code', 'example', 'map', 'sequence', 'drawing', 'endpoint', 'matrix', 'key', 'stat', 'bars', 'shot', '']
const words_ = (text) => text.split(/\s+/).filter((w) => /[\p{L}\d]/u.test(w))
const strip = (html) => html.replace(/<[^>]+>/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')

export function checkTexts({page, project, source, lines, say}) {
  const all = strip(page.html ?? '')
  for (const [pattern, what] of SECRETS) if (pattern.test(all)) say('secret', `this looks like ${what}. Replace it with a made-up value`)
  for (const mail of all.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) ?? []) if (!/@([\w-]+\.)*(example\.(com|org|net)|[\w-]+\.(test|example))$/i.test(mail)) say('secret', `the address ${mail} may be real. Use one at example.com`)
  if (!page.texts) return
  const letters = ALPHABET[project.language?.slice(0, 2)]
  const from = new Set()
  const excused = (raw) => raw in (project.style ?? {})
  const EXIT = 'If the page is better this way, give the reason in style of project.json, with the whole text as the name'
  // A title says the thought of the page. Covers, chapters and pages the engine makes are named, not told.
  const title = page.texts.find((t) => t.kind === 'title' && !t.fixed)?.raw
  if (title && !['cover', 'opener', 'answers', 'contents', 'index'].includes(page.kind)) {
    const said = words_(title.replace(/`/g, '')).map((w) => w.toLowerCase().replace(/[^\p{L}\d]/gu, ''))
    const topics = WORDING.topics[project.language?.slice(0, 2)] ?? []
    // A ready page with a usual title is told about that one already.
    if (!project.words?.titles?.[page.pattern] && (said.length < 3 || said.every((w) => topics.includes(w))) && !excused(title)) say('style', `the title "${title}" names a topic. Say the main thought of the page, like "The order is saved only after the payment". ${EXIT}`)
    if (/(?<![.…])\.$/.test(title.trim())) say('typography', `the title "${title}" ends with a period. Titles have none`)
  }
  // Inside one kind of block, the running texts end the same way. Titles, labels and list items are left alone.
  const ends = {}
  for (const {raw, kind, body} of page.texts.filter((t) => t.body)) {
    const flat = raw.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[*`]/g, '').trim()
    if (!LABELS.includes(kind) && words_(flat).length > 4) (ends[kind] ??= []).push([/[.!?…:;]["»”’)]*$/.test(flat), raw])
  }
  for (const [kind, list] of Object.entries(ends)) {
    const open = list.filter((x) => !x[0]), closed = list.filter((x) => x[0])
    const few = (open.length <= closed.length ? open : closed).filter((x) => !excused(x[1]))
    if (open.length && closed.length && few.length) say('style', `${kind}: ${closed.length} texts end with a period and ${open.length} without. End them the same way. ${few === open || open.length <= closed.length ? 'Without' : 'With'}: "${few[0][1].slice(0, 60)}". ${EXIT}`)
  }
  const short = new Set()
  for (const {raw, text, kind, body, fixed} of page.texts) {
    if (fixed) continue
    for (const [, name] of text.matchAll(/`([^`]+)`/g)) source.checkName(name, say)
    source.checkText(text, say)
    const open = text.replace(/`[^`]*`/g, ' ').replace(/\]\([^)]*\)/g, ' ')
    const left = open.match(/\b(TODO|FIXME|TBD|XXX|lorem ipsum)\b/i)
    if (left) say('unfinished', `"${left[0]}" is left in the text`)
    const emoji = open.match(/\p{Extended_Pictographic}/u)
    if (emoji) say('icon', `"${emoji[0]}" in a text. Use an icon of the block`)
    // What a screen says is quoted as it is.
    const own = open.replace(/«[^»]*»|"[^"]*"/g, '')
    // An abbreviation is explained like any other word.
    for (const [abbr] of own.matchAll(/(?<![\p{L}\d_])\p{Lu}{2,6}(?![\p{L}\d_])/gu)) {
      if (short.has(abbr) || WORDING.everyday.includes(abbr) || abbr in (project.terms ?? {}) || source.words.has(abbr) || /^[IVXLC]+$/.test(abbr) || Object.keys(project.logos ?? {}).some((n) => n.split(/[\s.-]/).includes(abbr))) continue
      short.add(abbr)
      say('terms', `the abbreviation "${abbr}" is not explained. Add it to terms in project.json and explain it on a page, or write it out in words`)
    }
    if (letters && own.replace(/[^\p{L}]/gu, '').length > 24 && !letters.test(own)) say('language', `not in the language of the document: "${open.slice(0, 50)}"`)
    // Long sentences and officialese.
    for (const [bad, better] of Object.entries(WORDING.officialese[project.language?.slice(0, 2)] ?? {})) {
      const hit = own.match(new RegExp(`(?<!\\p{L})(?:${bad})(?!\\p{L})`, 'iu'))
      if (hit) say('wording', `"${hit[0]}": ${better}. In: "${text.slice(0, 50)}"`)
    }
    // The voice: what the module does, in plain full sentences, without images and without a human will in a program.
    if (!excused(raw) && !['code', 'example', 'shot'].includes(kind)) {
      for (const [bad, better] of Object.entries(WORDING.voice[project.language?.slice(0, 2)] ?? {})) {
        const hit = own.match(new RegExp(`(?<![\\p{L}-])(?:${bad})(?![\\p{L}-])`, 'iu'))
        if (hit) say('style', `"${hit[0].trim()}": ${better}. In: "${raw.slice(0, 70)}". ${EXIT}`)
      }
      const said = own.replace(/\*\*/g, '').split(/(?<=[.!?…])\s+/).map((s) => words_(s).length + (s.match(/ {3,}/g)?.length ?? 0)).filter(Boolean)
      if (body && (said.length > 2 && said.reduce((a, b) => a + b, 0) / said.length < 5 || said.filter((n) => n < 3).length > 1)) say('style', `chopped sentences (${said.join(', ')} words): "${raw.slice(0, 70)}". Join them into one or two full ones. ${EXIT}`)
      if (project.language?.startsWith('ru')) {
        const place = own.match(/(?:^|[.!?]\s+)(Там|Тут|Туда|Оттуда|Здесь)(?!\p{L})/u)
        if (place && body) say('style', `"${place[1]}" at the start of a sentence: name the place. In: "${raw.slice(0, 70)}". ${EXIT}`)
        const dash = own.match(/(?:^|[.!?]\s+)((?!Всё|Все|Что|Как|Но|И|А|Если|Когда|Поэтому|Значит|Именно|Только|Для)(?!\p{L}+(?:ть|ти|чь|ет|ёт|ит|ют|ят|те|ем|им|о)\s)\p{Lu}\p{L}+) это \p{Ll}/u)
        if (dash) say('typography', `a dash is missing: "${dash[1]} — это ...". In: "${raw.slice(0, 70)}"`)
      }
    }
    const spoken = text.replace(/`[^`]*`/g, 'X\u0003').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/\*\*/g, '')
    for (const sentence of spoken.split(/(?<=[.!?…]["»”)]*)\s+(?=["«“(]*[\p{Lu}\d])|(?<=\p{L}{3}[.!?…])\s+/u)) {
      const length = sentence.split(/\s+/).filter((w) => /[\p{L}\d]/u.test(w)).length
      if (length > LONGEST) say('wording', `a sentence of ${length} words, at most ${LONGEST}. Make two of it: "${sentence.replace(/\u0003/g, '').slice(0, 60)}"`)
      // Names listed one after another read as one list.
      const names = sentence.replace(/X\u0003(?:\s*(?:[,/]|,?\s+(?:and|or|и|или|та|і|und|oder))\s*X\u0003)+/g, 'X\u0003').match(/\u0003/g)?.length ?? 0
      if (names > NAMES && !LABELS.includes(kind) && kind !== 'table' && !excused(raw)) say('style', `${names} names from the code in one sentence, at most ${NAMES} read well: "${raw.slice(0, 60)}". Say first what happens, then name the code. ${EXIT}`)
    }
    // A number typed by hand must be small, a time, an HTTP code, a number from the code or explained in project.json.
    const typed = raw.replace(page.id?.startsWith('answers') ? /^\d+\.\d+ / : /^$/, '').replace(/`[^`]*`|\{[\w-]+\}|\]\([^)]*\)|https?:\S+/g, ' ').replace(/\d{1,2}:\d{2}(:\d{2})?/g, ' ')
    for (const [n] of typed.matchAll(/(?<![\p{L}\d.,#-])\d+(?:[.,]\d+)?(?![\d\p{L}])/gu)) {
      const value = Number(n.replace(',', '.'))
      if (value <= 12 && Number.isInteger(value) || HTTP.has(value) || n in (project.numbers ?? {}) || source.numbers.has(n.replace(',', '.')) || lines.has(n) || from.has(n)) continue
      from.add(n)
      say('counted', `the number ${n} is typed by hand and is not in the code. Count it with a fact, or explain in numbers of project.json where it comes from`)
    }
  }
}

/** One thing has one name, and a word is explained before it is used. */
export function checkTerms({pages, project, say, plain, short = false}) {
  // Endings change, so the search is for the beginning of every word.
  const stem = (w) => /\p{Script=Cyrillic}/u.test(w) ? (w.length > 3 ? w.slice(0, w.length > 5 ? -2 : -1) : w) + '\\p{L}{0,4}' : w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + "(?:s|es|'s)?"
  const search = (name) => new RegExp(`(?<![\\p{L}\\d_-])${name.trim().split(/\s+/).map(stem).join('\\s+')}(?![\\p{L}\\d_-])`, 'iu')
  const spoken = (t) => t.text.replace(/`[^`]*`|«[^»]*»|"[^"]*"|\]\([^)]*\)/g, ' ')
  const terms = project.terms ?? {}, where = {}
  for (const p of pages) for (const word of p.explains ?? []) {
    if (!(word in terms)) say('terms', `page ${p.number} (${plain(p.title)}): explains "${word}", so add it to terms in project.json: {"${word}": {"instead": ["other names of the same thing"]}}`)
    where[word] ??= p
  }
  for (const [word, {instead = [], known}] of Object.entries(terms)) {
    const home = where[word]
    if (!home && short) {
      const p = pages.find((x) => x.texts?.some((t) => search(word).test(spoken(t))))
      if (p && !known) say('terms', `page ${p.number} (${plain(p.title)}): "${word}" is used, but no page of the short document explains it. Take over the glossary, say it in other words, or explain it here (explains: ['${word}'])`)
      continue
    }
    if (!home) { say('terms', `project.json: terms["${word}"]: no page explains it. Put it into the glossary, or name it in explains of its page`); continue }
    const early = pages.find((p) => p.number < home.number && p.texts?.some((t) => search(word).test(spoken(t))))
    if (early && !known) say('terms', `page ${early.number} (${plain(early.title)}): "${word}" is used, but only page ${home.number} explains it. Say it in other words, explain it here (explains: ['${word}']), or give the reason in known of terms`)
    if (!early && known && !short) say('terms', `project.json: terms["${word}"].known is not needed, no page uses the word before page ${home.number}`)
    for (const other of instead) for (const p of pages) {
      if (p.explains?.includes(word) || p === home) continue
      const t = p.texts?.find((x) => search(other).test(spoken(x)))
      if (t) say('terms', `page ${p.number} (${plain(p.title)}): "${other}" is called "${word}" in this document: "${t.text.slice(0, 50)}"`)
    }
  }
}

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
