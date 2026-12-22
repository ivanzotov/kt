// Typography a script does more reliably than a writer. Only typewriter characters are replaced:
// a quote, dash or space typed as the real character stays as it is.
import fs from 'node:fs'
import path from 'node:path'

const NB = '\u00a0'
const STYLE = {
  ru: {quotes: '«»', dash: '—', glue: true}, uk: {quotes: '«»', dash: '—', glue: true}, be: {quotes: '«»', dash: '—', glue: true}, bg: {quotes: '„“', dash: '—', glue: true},
  en: {quotes: '“”', dash: '–', apostrophe: true}, de: {quotes: '„“', dash: '–'},
}

/** text: ordinary text without code. "x" becomes the quotes of the language, " - " its dash, and short words stay with the next one. */
export function typograph(text, language) {
  const style = STYLE[String(language ?? '').slice(0, 2)] ?? {}
  let s = String(text).replace(/\.{3}/g, '…').replace(/(?<=\S) {2,}(?=\S)/g, ' ').replace(/(?<=[\p{L}\d]) +(?=[,;](\s|$))/gu, '')
  if (style.quotes) s = s.replace(/"([^"\n]+)"/g, `${style.quotes[0]}$1${style.quotes[1]}`)
  if (style.apostrophe) s = s.replace(/(?<=\p{L})'(?=\p{L})/gu, '’')
  if (style.dash) s = s.replace(/(?<=\S) - (?=\S)/g, `${NB}${style.dash} `)
  if (style.glue) s = s.replace(/(?<![\p{L}\d])(\p{L}{1,2}) (?=\S)/gu, `$1${NB}`)
  return s.replace(/(\d) (?=\p{L})/gu, `$1${NB}`)
}

/** The sizes and weights of all text. layout.css may use no other, see check.py. */
export const SCALE = {code: 16, small: 17, text: 20, lead: 24, title: 40, opener: 56, cover: 104}
export const WEIGHTS = [500, 600, 650]

// A letter each language needs and a Latin-only font does not have.
const LETTER = {ru: 'ж', uk: 'ї', be: 'ў', bg: 'ж', sr: 'ж', el: 'ω', he: 'א', ar: 'ا', ja: 'あ', zh: '中', ko: '한', pl: 'ł', cs: 'ř', sk: 'ľ', hu: 'ő', ro: 'ș', tr: 'ğ', vi: 'ệ', lt: 'ė', lv: 'ķ'}

/** Every @font-face of theme.css and of the files it imports: [{family, from, to, ranges}]. */
function faces(work) {
  const read = (file, seen = new Set()) => {
    if (seen.has(file) || !fs.existsSync(file)) return ''
    seen.add(file)
    const css = fs.readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
    return css + [...css.matchAll(/@import\s+(?:url\(\s*)?['"]?([^'")\s;]+)/g)].map((m) => read(path.resolve(path.dirname(file), m[1]), seen)).join('\n')
  }
  return [...read(path.join(work, 'theme.css')).matchAll(/@font-face\s*\{([^}]*)\}/g)].map(([, body]) => {
    const get = (name) => body.match(new RegExp(`${name}\\s*:\\s*([^;]+)`))?.[1].trim()
    const weight = (get('font-weight') ?? '400').replace('normal', '400').replace('bold', '700').split(/\s+/).map(Number)
    const ranges = get('unicode-range')?.split(',').map((r) => r.trim().replace(/^U\+/i, '').split('-').map((x) => parseInt(x.replace(/\?/g, '0'), 16)))
    return {family: (get('font-family') ?? '').replace(/['"]/g, ''), from: weight[0], to: weight[1] ?? weight[0], ranges}
  })
}

/** The fonts of theme.css: they come as files, have a bold face and the letters of the language. */
export function checkFonts({work, fonts, language, say}) {
  const all = faces(work)
  fonts.forEach((family, i) => {
    const name = i ? '--mono' : '--font', own = all.filter((f) => f.family.toLowerCase() === family.toLowerCase())
    if (!own.length) return say('theme', `theme.css: ${name} names "${family}", but no @font-face gives it a file. A font of this computer makes another document on every computer: install the font package and import it, or add @font-face with the file`)
    const has = (weight) => own.some((f) => f.from <= weight && weight <= f.to)
    if (!has(400) && !has(500)) say('theme', `theme.css: "${family}" has no regular face (weight 400 or 500)`)
    if (!i && !has(600) && !has(650) && !has(700)) say('theme', `theme.css: "${family}" has no bold face, so the browser would fake the titles. Import weight 600 or 700 as well, or take the variable font`)
    const letter = LETTER[String(language ?? '').slice(0, 2)]
    if (letter && own.every((f) => f.ranges) && !own.some((f) => f.ranges.some(([a, b = a]) => a <= letter.codePointAt(0) && letter.codePointAt(0) <= b))) say('theme', `theme.css: "${family}" has no letters for the language "${language}" (for example "${letter}"). Import its subset for this language, or take another font`)
  })
}
