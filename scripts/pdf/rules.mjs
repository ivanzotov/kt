// Rules for the settings, the look, the texts and the completeness of a PDF. Every rule names the way out.
import fs from 'node:fs'
import path from 'node:path'
import {ICONS, TONES, nearest} from './kit.mjs'
import {EXPECTED} from './patterns.mjs'

const same = (a, b) => fs.existsSync(a) && fs.existsSync(b) && fs.readFileSync(a).equals(fs.readFileSync(b))

export function checkSettings({project, say, template, work}) {
  const model = JSON.parse(fs.readFileSync(path.join(template, 'project.json'), 'utf8'))
  const optional = ['web', 'keywords', 'numbers', 'notInCode', 'notInIndex', 'leaveOut', 'facts', 'icons', 'ownDesign']
  for (const k of Object.keys(project)) if (!(k in model) && !optional.includes(k)) say('settings', `project.json: there is no setting "${k}". Close: ${nearest(k, [...Object.keys(model), ...optional])}`)
  for (const k of Object.keys(model)) if (!optional.includes(k) && (project[k] === undefined || project[k] === '')) say('settings', `project.json: "${k}" is missing`)
  for (const k of Object.keys(model.words)) if (!project.words?.[k]) say('settings', `project.json: words.${k} is missing`)
  if (!Array.isArray(project.scope) || !project.scope.length) say('settings', 'project.json: scope is a list of folders or files the PDF explains')
  for (const k of ['notInCode', 'numbers', 'leaveOut', 'icons', 'ownDesign']) for (const [name, why] of Object.entries(project[k] ?? {})) if (typeof why !== 'string' || why.trim().length < 8) say('settings', `project.json: ${k}["${name}"] needs a reason in words`)
  for (const k of Object.keys(project.icons ?? {})) if (k in ICONS) say('settings', `project.json: the icon "${k}" is in the set already and means "${ICONS[k]}". Remove it from icons`)
  for (const k of Object.keys(project.ownDesign ?? {})) if (!EXPECTED.includes(k)) say('settings', `project.json: ownDesign["${k}"]: there is no such ready page. Close: ${nearest(k, EXPECTED)}`)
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
  try { new Intl.DateTimeFormat(project.language) } catch { say('settings', `project.json: "${project.language}" is not a language code like en or pt-BR`) }
  if (project.language && !project.language.startsWith(model.language)) {
    const left = Object.keys(model.words).filter((k) => project.words?.[k] === model.words[k])
    if (left.length) say('language', `project.json: these words are still in English: ${left.join(', ')}`)
  }
}

// ---- the look

const rgb = (hex) => { const h = hex.length === 4 ? hex.slice(1).replace(/./g, '$&$&') : hex.slice(1); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) }
const light = (c) => c.map((v) => v / 255).map((v) => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0)
const contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + .05) / (y + .05) }
const mix = (a, b, part) => a.map((v, i) => v * part + b[i] * (1 - part))

/** theme.css may only import fonts and set the known variables. Returns the two font families. */
export function checkTheme({work, say, template, mode, untouched}) {
  const read = (folder) => fs.readFileSync(path.join(folder, 'theme.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
  const css = read(work), values = (text) => Object.fromEntries([...text.matchAll(/--([\w-]+)\s*:\s*([^;}]+)/g)].map((m) => [m[1], m[2].trim()]))
  const model = values(read(template)), mine = values(css)
  const rest = css.replace(/@import\s+url\([^)]*\)\s*;/g, '').replace(/@font-face\s*\{[^}]*\}/g, '').replace(/:root\s*\{[^}]*\}/, '').trim()
  if (rest) say('theme', `theme.css may hold only @import, @font-face and one :root with variables. Remove: ${rest.slice(0, 60)}`)
  for (const [, url] of css.matchAll(/url\(\s*['"]?([^'")]+)/g)) if (!fs.existsSync(path.join(work, url))) say('theme', `theme.css: no file ${url}`)
  for (const k of Object.keys(mine)) if (!(k in model)) say('theme', `theme.css: there is no variable --${k}. Close: ${nearest(k, Object.keys(model))}`)
  for (const k of Object.keys(model)) {
    if (!mine[k]) say('theme', `theme.css: --${k} is missing`)
    else if (!['font', 'mono', 'radius'].includes(k) && !/^#([\da-f]{3}|[\da-f]{6})$/i.test(mine[k])) say('theme', `theme.css: --${k} must be a colour like #1f2937`)
  }
  if (!untouched && ['build', 'sample'].includes(mode) && same(path.join(work, 'theme.css'), path.join(template, 'theme.css'))) say('theme', 'theme.css still has the placeholder look. Take colours and fonts from the project')
  const color = (k) => /^#/.test(mine[k] ?? '') ? rgb(mine[k]) : null
  const need = (front, back, name, behind) => {
    if (front && back && contrast(front, back) < 4.5) say('contrast', `theme.css: --${name} on ${behind} has contrast ${contrast(front, back).toFixed(1)}, at least 4.5 is needed`)
  }
  for (const k of ['ink', 'text', 'mute']) { need(color(k), color('page'), k, '--page'); need(color(k), color('panel'), k, '--panel') }
  for (const k of ['accent', 'good', 'warn', 'bad', 'none', 'a', 'b', 'c', 'd']) if (color(k) && color('panel')) {
    need(color(k), mix(color(k), color('panel'), .1), k, 'its own tint')
    need(color('panel'), color(k), 'panel', `--${k}`)
  }
  for (const k of Object.keys(model).filter((x) => /^code-(?!page)/.test(x))) if (color('code-page') && color('accent') && color('panel')) {
    need(color(k), color('code-page'), k, '--code-page')
    need(color(k), mix(color('accent'), color('panel'), .1), k, 'a marked line')
  }
  return ['font', 'mono'].map((k) => (mine[k] ?? '').split(',')[0].replace(/['"]/g, '').trim())
}

// ---- the texts

const SECRETS = [[/AKIA[0-9A-Z]{16}/, 'an AWS key'], [/-----BEGIN [A-Z ]*PRIVATE KEY/, 'a private key'], [/\bgh[pousr]_\w{30,}|\bgithub_pat_\w{30,}/, 'a GitHub token'], [/\b[sr]k_(live|test)_\w{10,}|\bsk-[\w-]{20,}/, 'an API key'], [/\bxox[abposr]-[\w-]{10,}/, 'a Slack token'], [/\beyJ[\w-]{10,}\.[\w-]{10,}\./, 'a login token'], [/\bAIza[\w-]{30,}/, 'a Google key'], [/:\/\/[^\s:/@]+:[^\s@/$]{3,}@/, 'a password in an address'], [/\b(password|passwd|secret|token|api_?key)["']?\s*[:=]\s*["'][^"'$\s{<]{8,}["']/i, 'a password or a key']]
const HTTP = new Set([200, 201, 202, 204, 301, 302, 303, 304, 307, 308, 400, 401, 402, 403, 404, 405, 409, 410, 412, 413, 415, 422, 423, 429, 500, 501, 502, 503, 504])
const ALPHABET = {ru: /\p{Script=Cyrillic}/u, uk: /\p{Script=Cyrillic}/u, bg: /\p{Script=Cyrillic}/u, sr: /\p{Script=Cyrillic}/u, el: /\p{Script=Greek}/u, he: /\p{Script=Hebrew}/u, ar: /\p{Script=Arabic}/u, ja: /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u, zh: /\p{Script=Han}/u, ko: /\p{Script=Hangul}/u}
const strip = (html) => html.replace(/<[^>]+>/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')

export function checkTexts({page, project, source, lines, say}) {
  const all = strip(page.html ?? '')
  for (const [pattern, what] of SECRETS) if (pattern.test(all)) say('secret', `this looks like ${what}. Replace it with a made-up value`)
  for (const mail of all.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) ?? []) if (!/@([\w-]+\.)*(example\.(com|org|net)|[\w-]+\.(test|example))$/i.test(mail)) say('secret', `the address ${mail} may be real. Use one at example.com`)
  if (!page.texts) return
  const letters = ALPHABET[project.language?.slice(0, 2)]
  const from = new Set()
  for (const {raw, text} of page.texts) {
    for (const [, name] of text.matchAll(/`([^`]+)`/g)) source.checkName(name, say)
    source.checkText(text, say)
    const open = text.replace(/`[^`]*`/g, ' ').replace(/\]\([^)]*\)/g, ' ')
    const left = open.match(/\b(TODO|FIXME|TBD|XXX|lorem ipsum)\b/i)
    if (left) say('unfinished', `"${left[0]}" is left in the text`)
    const emoji = open.match(/\p{Extended_Pictographic}/u)
    if (emoji) say('icon', `"${emoji[0]}" in a text. Use an icon of the block`)
    // What a screen says is quoted as it is.
    const own = open.replace(/«[^»]*»|"[^"]*"/g, '')
    if (letters && own.replace(/[^\p{L}]/gu, '').length > 24 && !letters.test(own)) say('language', `not in the language of the PDF: "${open.slice(0, 50)}"`)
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

// ---- nothing is forgotten

export function checkComplete({kit, project, work, source, say, template}) {
  const {pages, used} = kit
  const chapters = pages.filter((p) => p.kind === 'opener').map((o) => ({opener: o, pages: pages.filter((p) => p.chapter === o.chapter && p !== o)}))
  if (chapters.length !== 7) say('chapters', `the PDF has ${chapters.length} chapters, seven are needed: purpose and size, user scenarios, black box, internals, rules and failures, reading the code, practice`)
  for (const {opener, pages: own} of chapters) {
    const name = `chapter ${opener.chapter}`, count = (p, kind) => p?.kinds.filter((k) => k === kind).length ?? 0
    if (own.length < 4) say('chapters', `${name} has only ${own.length} pages after its opener`)
    if (count(own.at(-1), 'ask') !== 3) say('chapters', `${name} must end with a page of three questions`)
    if (opener.chapter < 7 && count(own.at(-2), 'judge') !== 6) say('chapters', `${name}: the page before the questions must be the assessment, six judge blocks`)
    if (count(own.at(-2), 'judge') === 6 && !/t-warn|t-bad/.test(own.at(-2).html.replace(/<span class="from">[\s\S]*?<\/span>/g, ''))) say('chapters', `${name}: the assessment only praises. Name what could be better`)
  }
  const has = (kind) => pages.some((p) => p.kinds?.includes(kind))
  for (const [kind, why] of [['map', 'who talks to whom'], ['sequence', 'the order of calls'], ['steps', 'a failure in time'], ['matrix', 'who does what to what'], ['stat', 'the size of the module']]) if (!has(kind)) say('chapters', `there is no ${kind} in the whole PDF: ${why}`)
  const codePages = pages.filter((p) => p.kinds?.includes('code')).length
  if (codePages < 5) say('chapters', `${codePages} pages explain code, at least five are needed`)

  // The usual topics use the ready pages, or say why not.
  for (const name of EXPECTED) {
    const ready = pages.some((p) => p.pattern === name), own = name in (project.ownDesign ?? {})
    if (!ready && !own) say('ready', `no page is made with ${name}(...). Use it, or explain in ownDesign of project.json why this PDF needs another page or none`)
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
  if (source.scope.length > 100) say('coverage', `the module has ${source.scope.length} files. Over 100, split it into several PDFs`)
  const everything = pages.map((p) => strip(p.html)).join(' ')
  const lost = files.filter((f) => !new RegExp(`(?<![\\w])${path.basename(f).replace(/\.[^.]+$/, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\w])`).test(everything))
  for (const f of lost) say('coverage', `the PDF never mentions ${f}. Name it, or explain in leaveOut of project.json why not`)
  const least = Math.round(Math.min(68, files.length <= 15 ? 28 : 28 + (files.length - 15) * 1.3))
  if (pages.length < least) say('coverage', `${pages.length} pages are too few for ${files.length} files, at least ${least} are expected`)
}
