// The HTML document: every version in one file that needs nothing else, one page at a time.
// The pages come from the browser that has just checked them, so the document shows exactly what was checked.
import fs from 'node:fs'
import path from 'node:path'
import http from 'node:http'
import {fileURLToPath} from 'node:url'
import {esc} from './kit.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const own = (file) => fs.readFileSync(path.join(HERE, file), 'utf8')
const attr = (s) => esc(s).replace(/"/g, '&quot;')
/** The rules a preview of GitHub sets for a document: nothing from outside, no address, no scripts of its own. */
export const PREVIEW = {policy: "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'", sandbox: 'allow-scripts', width: 1066, height: 742}
/** People report that GitHub took 4.5 MB and refused 4.75 MB. It names no limit itself. */
export const LARGEST = 4.4e6

// ---- the fonts

/** theme.css without its imports: the @font-face rules with their files, and the rest. */
function readTheme(work) {
  const faces = []
  const read = (file) => {
    const folder = path.dirname(file)
    return fs.readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/@import\s+(?:url\(\s*)?['"]?([^'")\s;]+)['"]?\s*\)?\s*;/g, (_, goal) => read(path.resolve(folder, goal)))
      .replace(/@font-face\s*\{([^}]*)\}/g, (_, body) => {
        const files = [...body.matchAll(/url\(\s*['"]?([^'")]+)/g)].map((m) => path.resolve(folder, m[1].replace(/[?#].*/, '')))
        const get = (name) => body.match(new RegExp(`${name}\\s*:\\s*([^;]+)`))?.[1].trim()
        faces.push({family: (get('font-family') ?? '').replace(/['"]/g, ''), file: files.find((f) => /\.woff2$/.test(f)) ?? files[0], style: get('font-style') ?? 'normal', weight: get('font-weight') ?? '400', range: get('unicode-range') ?? ''})
        return ''
      })
  }
  const rest = read(path.join(work, 'theme.css')).trim()
  return {rest, faces}
}

const unescape_ = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&nbsp;/g, '\u00a0').replace(/&amp;/g, '&')
const letters = (html) => unescape_(html.replace(/<[^>]+>/g, ' '))

// ---- the pages

/** Changes the tags and the styles only. A piece of code on a page has id="..." and href="..." too, and stays as it is in the file. */
export const inTags = (html, change) => html.replace(/<style\b[^>]*>[\s\S]*?<\/style>|<[a-zA-Z](?:[^">]|"[^"]*")*>/g, change)

/** Two pages may use one name inside their drawings. In one document each needs its own. */
export function ownNames(html, page, pages) {
  const inside = [...(html.match(/<[a-zA-Z](?:[^">]|"[^"]*")*>/g) ?? []).join('').matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]).filter((id) => !pages.has(id) && !id.startsWith('to-'))
  for (const id of new Set(inside)) {
    const to = `${page}-${id}`, name = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const old = new RegExp(`(\\sid="|\\shref="#|url\\((?:&quot;|["'])?#)${name}(?=["'&)])`, 'g')
    html = inTags(html, (tag) => tag.replace(old, (_, a) => a + to))
  }
  return html
}

const icons = (work) => (name) => `<svg aria-hidden="true" width="20" height="20" viewBox="0 0 256 256" fill="currentColor">${fs.readFileSync(path.join(work, 'node_modules/@phosphor-icons/core/assets/regular', name + '.svg'), 'utf8').replace(/<\/?svg[^>]*>/g, '')}</svg>`

/** versions: [{short, dom, toc, answers}], the first one opens first. pack: the program that shrinks fonts and pictures. */
export function makeReader({versions, project, colors, work, stamp = '', pack}) {
  const {words} = project, icon = icons(work), {rest, faces} = readTheme(work), pictures = []
  const both = versions.length > 1
  const known = new Set(versions.flatMap((v) => v.ids))
  const label = (v) => v.short ? words.tabShort : words.tabFull

  const docs = versions.map((v, n) => {
    const mine = v.short && both ? 's-' : '', id = (x) => mine + x
    const sections = [...v.dom.matchAll(/<section\b([^>]*)>([\s\S]*?)<\/section>/g)]
    if (sections.length !== v.pages.length) throw new Error(`the browser gave ${sections.length} pages of ${v.pages.length}`)
    const body = sections.map(([, head, inner], i) => {
      const p = v.pages[i], after = v.pages[i + 1], kind = head.match(/class="([^"]*)"/)?.[1] ?? ''
      let html = inner
        // What the short version does not explain is one click away in the full one.
        .replace(/<span data-full="([^"]+)">([\s\S]*?)<i> \([^<]*\)<\/i><\/span>/g, (_, goal, text) => both ? `<a href="#=${goal}">${text}</a>` : `${text} (${esc(words.inFull)})`)
        .replace(/<a href="#answers[^"]*">[^<]*? ([\d.]+)<\/a>/g, (all, number) => v.answers[number] ? `<details class="told"><summary><span class="shut">${esc(words.show)}</span><span class="open">${esc(words.hide)}</span></summary><div>${v.answers[number]}</div></details>` : all)
        .replace(/ data-size="(\d+)x(\d+)" style="/g, (_, w, h) => ` style="--bw:${w * 118 - 24}px;--bh:${h * 96 - 24}px;`)
        .replace(/<img src="\.\.\/([^"]+)" alt="([^"]*)" data-crop="([^"]*)"[^>]*>/g, (_, file, alt, crop) => { pictures.push({file: path.join(work, unescape_(file)), crop: JSON.parse(crop)}); return `<img src="\u0006${pictures.length - 1}\u0006" alt="${alt}">` })
        .replace(/<a href="https:/g, '<a target="_blank" rel="noopener" href="https:')
        .replace(/<\/footer>/, () => after ? `<a class="after" href="#${after.id}">${esc(words.next)}: ${esc(after.title)}</a></footer>` : '</footer>')
      html = inTags(html, (tag) => tag.replace(/(src|href)="\.\.\/([^"]+)"/g, (_, name, file) => { pictures.push({file: path.join(work, unescape_(file))}); return `${name}="\u0006${pictures.length - 1}\u0006"` }))
      html = ownNames(html, id(p.id), known)
      // The names of the short version get a letter in front, so that both versions fit into one document.
      html = inTags(html, (tag) => tag.replace(/ href="#=?([^"]+)"| id="([^"]+)"/g, (all, to, name) => all.includes('"#=') ? ` href="#${to}"` : name ? ` id="${v.ids.includes(name) ? id(name) : name}"` : v.ids.includes(to) ? ` href="#${id(to)}"` : all))
      return `<div class="page${i ? '' : ' first'}" id="${id(p.id)}"><div class="fit"><section class="${kind}" aria-label="${attr(p.title)}">${html}</section></div></div>`
    }).join('\n')
    const steps = v.pages.map((p, i) => {
      const a = (x, rel, name, sign) => `<a rel="${rel}" title="${attr(name + (x ? ': ' + x.title : ''))}" aria-label="${attr(name)}" ${x ? `href="#${id(x.id)}"` : 'aria-disabled="true"'}>${icon(sign)}</a>`
      return `<nav class="step${i ? '' : ' first'}" id="${id(p.id)}--step" aria-label="${attr(words.contents)}">${a(v.pages[i - 1], 'prev', words.back, 'caret-left')}<span>${i + 1} / ${v.pages.length}</span>${a(v.pages[i + 1], 'next', words.next, 'caret-right')}</nav>`
    }).join('')
    const which = both ? `<nav class="which">${versions.map((x) => `<a href="#${(x.short ? 's-' : '') + x.pages[0].id}" class="${x === v ? 'now' : ''}">${esc(label(x))}</a>`).join('')}</nav>` : ''
    return `<div class="doc${n ? '' : ' first'}" data-version="${v.short ? 'short' : 'full'}"><input type="checkbox" class="fold" id="${id('fold')}" aria-label="${attr(words.contents)}"><header class="bar"><label class="menu" for="${id('fold')}">${icon('list')}<span>${esc(words.contents)}</span></label>${which}<span class="name">${stamp ? `<b class="stamped">${esc(stamp)}</b> ` : ''}${esc(project.title)}</span>${steps}</header><nav class="side" aria-label="${attr(words.contents)}"><input type="search" placeholder="${attr(words.search)}" aria-label="${attr(words.search)}">${v.toc.map((e) => `<a href="#${id(e.id)}" class="${e.head ? 'ch' : ''}"><span>${esc(e.title)}</span><span>${e.number}</span></a>`).join('')}<p hidden>${esc(words.noMatch)}</p></nav><main class="main">${body}</main></div>`
  }).join('\n')

  // The page that is shown is marked in the contents and has its own arrows. There are two such rules for every page, and the browser
  // tries them all at every step. So they look only at the pages themselves, never at everything inside them: with 450 pages that took
  // more than a second for a step. A place inside a page is named only where a link leads to one.
  const goals = new Set([...docs.matchAll(/ href="#([^"]+)"/g)].map((m) => m[1])), places = {}
  for (const part of docs.split(/(?=<div class="page(?: first)?" id=")/).slice(1)) {
    const [name, ...inside] = [...(part.match(/<[a-zA-Z](?:[^">]|"[^"]*")*>/g) ?? []).join('').matchAll(/ id="([^"]+)"/g)].map((m) => m[1])
    places[name] = inside.filter((x) => goals.has(x))
  }
  const marks = versions.flatMap((v) => v.pages.map((p) => {
    const x = (v.short && both ? 's-' : '') + p.id
    const now = `.doc:has(>.main>#${x}.shown,>.main>#${x}:target${(places[x] ?? []).map((y) => `,[id="${y}"]:target`).join('')})`
    return `${now} .side a[href="#${x}"]{background:var(--soft);color:var(--ink);font-weight:600}${now} [id="${x}--step"]{display:flex}`
  })).join('\n')
  const pairs = [1, 2, 3, 4, 5].map((n) => `.body:has([data-note="${n}"]:hover) [data-mark="${n}"],.body:has([data-mark="${n}"]:hover) [data-note="${n}"]{background:color-mix(in srgb,var(--tone,var(--accent)) 24%,transparent)}`).join('\n')

  // Only the letters that are used, only the part of a screenshot that is shown.
  const [sans, mono] = ['font', 'mono'].map((k) => rest.match(new RegExp(`--${k}\\s*:\\s*([^,;}]+)`))[1].replace(/['"]/g, '').trim())
  const coded = [...docs.matchAll(/<(code|em)\b[^>]*>([\s\S]*?)<\/\1>/g)].map((m) => m[2]).join(' ')
  const wanted = {[mono]: letters(coded) + ' https://', [sans]: letters(docs.replace(/<style[\s\S]*?<\/style>/g, '')) + Object.values(words).filter((x) => typeof x === 'string').join('')}
  const packed = pack({faces, wanted: Object.fromEntries(Object.entries(wanted).map(([k, s]) => [k, [...new Set(s)].join('')])), strict: {[mono]: [...new Set(letters(coded))].join(''), [sans]: [...new Set(letters(docs.replace(/<(code|em)\b[^>]*>[\s\S]*?<\/\1>/g, ' ')))].join('')}, pictures})
  const fonts = packed.faces.map((f) => `@font-face{font-family:'${f.family}';font-style:${f.style};font-weight:${f.weight};src:url(${f.data}) format('woff2');${f.range ? `unicode-range:${f.range}` : ''}}`).join('\n')

  const parts = Object.fromEntries(own('reader.js').split(/^\/\/ == /m).slice(1).map((s) => [s.slice(0, s.indexOf('\n')), s.slice(s.indexOf('\n') + 1).trim()]))
  const does = (name) => attr(`${parts.shared}\n${parts[name]}`)
  const shapes = versions[0].dom.match(/<body[^>]*>\s*(<svg[\s\S]*?<\/svg>)/)?.[1] ?? '', more = versions.slice(1).map((v) => v.dom.match(/<body[^>]*>\s*(<svg[\s\S]*?<\/svg>)/)?.[1] ?? '')
  const inner = `<style>${fonts}
${rest}
:root{${Object.entries(colors).map(([k, v]) => `--${k}:${v}`).join(';')}}
${own('layout.css').replace(/@page[^\n]*\n/, '')}
${own('reader.css')}
${marks}
${pairs}</style>
<div class="kt" lang="${attr(project.language)}" tabindex="-1" onclick="${does('click')}" onkeydown="${does('key')}" oninput="${does('input')}">${shapes}${more.join('')}
${docs}
<div class="away" role="status" hidden>${esc(words.blocked)}<input readonly aria-label="${attr(words.blocked)}"></div></div>`
    .replace(/\u0006(\d+)\u0006/g, (_, i) => packed.pictures[i])
  // Outside a preview the arrow keys work before the first click as well.
  const html = `<!doctype html>
<html lang="${attr(project.language)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(project.title)}</title></head>
<body>${inner}
<script>addEventListener('keydown', (e) => { const kt = document.querySelector('.kt'); if (!kt.contains(e.target)) kt.onkeydown(e) })</script>
</body></html>
`
  return {html, inner, problems: packed.problems}
}

/** Serves the document the way it will be met: in a preview like the one of GitHub, on a phone, in a browser.
    use(address) opens an address of it. The preview puts the document into a page that is already there, which is why <script> does not run. */
export async function serve({html, inner}, use) {
  const test = own('reader-check.js').replace(/<\/script/g, '<\\/script'), json = (x) => JSON.stringify(x).replace(/</g, '\\u003c')
  const watch = (mode) => `<script>window.MODE=${json(mode)};window.broken=[];addEventListener('securitypolicyviolation',(e)=>broken.push('the preview blocks '+(e.blockedURI||'something').slice(0,80)+' ('+e.violatedDirective+')'));addEventListener('error',(e)=>broken.push('a script fails: '+e.message))</script>`
  const result = '<pre id="audit" hidden></pre>'
  const pages = {
    '/preview': `<!doctype html><meta charset="utf-8"><body style="margin:0">${watch('preview')}<div id="place"></div>${result}<script>document.getElementById('place').innerHTML=${json(inner)}</script><script>${test}</script>`,
    '/phone': `<!doctype html><meta charset="utf-8"><body>${result}<iframe src="/inside" width="390" height="760"></iframe>`,
    '/inside': html.replace('<body>', () => `<body>${watch('phone')}${result}`).replace('</body>', () => `<script>${test}</script></body>`),
    '/browser': html.replace('<body>', () => `<body>${watch('browser')}${result}`).replace('</body>', () => `<script>${test}</script></body>`),
  }
  const server = http.createServer((ask, answer) => {
    const name = ask.url.split('?')[0]
    answer.writeHead(pages[name] ? 200 : 404, {'content-type': 'text/html; charset=utf-8', ...(name === '/preview' && {'content-security-policy': `sandbox ${PREVIEW.sandbox}; ${PREVIEW.policy}`})})
    answer.end(pages[name] ?? '')
  })
  await new Promise((done) => server.listen(0, '127.0.0.1', done))
  try { return await use((name) => `http://127.0.0.1:${server.address().port}/${name}`) } finally { server.close(); server.closeAllConnections() }
}
