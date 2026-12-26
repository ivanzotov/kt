// What the user sees: records a component from the running app, with the place of every text and the answer of the endpoint behind it.
// From this record the pages draw their arrows, so nobody measures a picture by hand.
import {spawn} from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {git} from './facts.mjs'
import {sameRoute} from './survey.mjs'
import {skill} from './skill.mjs'

export const PAD = 8
const wait = (ms) => new Promise((done) => setTimeout(done, ms))
/** A sandbox of the agent stops Chrome before it writes a word: Chrome ends with an abort. */
export const chromeStopped = (e) => e?.signal === 'SIGABRT' || e?.status === 134 || e?.code === 134
export const STOPPED = 'Chrome was stopped before it could start. A sandbox does not let it run: run this command again outside the sandbox'

// ---- recording

/** Runs inside the app: where every text stands, measured from the corner of the picture. */
function readTexts(select, pad) {
  const root = select ? document.querySelector(select) : document.body
  const edge = root.getBoundingClientRect(), found = []
  const area = select ? {x: Math.max(0, edge.left + scrollX - pad), y: Math.max(0, edge.top + scrollY - pad)} : {x: 0, y: 0}
  Object.assign(area, {width: (select ? edge.right + scrollX + pad : innerWidth) - area.x, height: (select ? edge.bottom + scrollY + pad : innerHeight) - area.y})
  const add = (text, rects) => {
    text = text.replace(/\s+/g, ' ').trim()
    const good = rects.filter((r) => r.width > 1 && r.height > 1)
    if (!text || !good.length) return
    const [l, t, r, b] = [Math.min(...good.map((q) => q.left)), Math.min(...good.map((q) => q.top)), Math.max(...good.map((q) => q.right)), Math.max(...good.map((q) => q.bottom))]
    const box = [l + scrollX - area.x, t + scrollY - area.y, r - l, b - t].map((n) => Math.round(n * 10) / 10)
    if (box[0] < 0 || box[1] < 0 || box[0] + box[2] > area.width + 1 || box[1] + box[3] > area.height + 1) return
    if (!found.some((f) => f.text === text && f.box.join() === box.join())) found.push({text, box})
  }
  const hidden = (e) => !e.checkVisibility({opacityProperty: true, visibilityProperty: true})
  const inline = (e) => getComputedStyle(e).display.startsWith('inline')
  const rectsOf = (node) => { const range = document.createRange(); range.selectNodeContents(node); return [...range.getClientRects()] }
  for (const e of [root, ...root.querySelectorAll('*')]) {
    if (hidden(e) || e.closest('script, style, noscript, template')) continue
    if (e.matches('input:not([type=password]), textarea')) add(e.value || e.placeholder, [e.getBoundingClientRect()])
    else if (e.matches('select')) add(e.selectedOptions[0]?.text ?? '', [e.getBoundingClientRect()])
    else if (e.matches('img[alt], [aria-label]') && !e.textContent.trim()) add(e.getAttribute('alt') || e.getAttribute('aria-label') || '', [e.getBoundingClientRect()])
    else if (!e.closest('svg')) {
      for (const n of e.childNodes) if (n.nodeType === 3 && n.data.trim()) add(n.data, rectsOf(n))
      // "Order <b>1042</b>" is one text for the reader.
      if (e.children.length && !inline(e) && [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && [...e.querySelectorAll('*')].every((c) => inline(c))) add(e.innerText, rectsOf(e))
    }
  }
  return {area, texts: found}
}

/** The command screen <name> <url>: a picture and a record in screens/. */
export async function recordScreen({chrome, work, repo, name, url, select, data, saved, width = 1280, click = [], signIn, sketch}) {
  if (sketch && !skill.sketch) throw new Error('This document shows only screens that exist, so it takes no sketch. Record the running app')
  if (sketch && !/^file:/.test(url ?? '')) throw new Error('--sketch takes an HTML file of the work folder, not a running app')
  if (!/^[a-z][\w-]*$/.test(name ?? '') || !/^(https?|file):/.test(url ?? '')) throw new Error(skill.name + ".mjs screen <name> <url> [--select '.card'] [--data 'GET /orders/1042'] [--answer <file.json>] [--click '.open'] [--width 1280] [--in <folder of the app>] [--sign-in] [--work <folder>]")
  const [, method, route] = data?.match(/^(GET|POST|PUT|PATCH|DELETE) (\/\S*)$/) ?? []
  if (data && !route) throw new Error(`--data is a method and a path, like 'GET /orders/1042', got "${data}"`)
  if (saved && !route) throw new Error("--answer needs --data 'GET /...' as well: which endpoint gave this answer?")
  const file = saved && {method, route: route.replace(/\?.*/, ''), status: 200, body: JSON.parse(fs.readFileSync(saved, 'utf8')), saved: true}
  const commit = git(repo, 'rev-parse', 'HEAD'), changed = git(repo, 'status', '--porcelain').split('\n').filter((l) => l && !l.startsWith('??'))
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), skill.name + '-screen-'))
  const browser = spawn(chrome, [...(signIn ? [] : ['--headless=new']), '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], {stdio: 'ignore'})
  let socket, ended
  browser.on('exit', (code, signal) => { ended = {code, signal} })
  try {
    const portFile = path.join(profile, 'DevToolsActivePort')
    for (let i = 0; !fs.existsSync(portFile) || !fs.readFileSync(portFile, 'utf8').includes('\n'); i++) { if (ended || i > 150) throw new Error(chromeStopped(ended) ? STOPPED : 'Chrome did not start'); await wait(100) }
    const port = fs.readFileSync(portFile, 'utf8').split('\n')[0]
    const tab = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === 'page')
    socket = new WebSocket(tab.webSocketDebuggerUrl)
    await new Promise((done, fail) => { socket.onopen = done; socket.onerror = () => fail(new Error('Chrome does not answer')) })
    let id = 0, busy = 0, moved = Date.now(), answer = null
    const open = new Map(), asked = new Map()
    const send = (what, params = {}) => new Promise((done, fail) => { open.set(++id, [done, fail]); socket.send(JSON.stringify({id, method: what, params})) })
    socket.onmessage = ({data: raw}) => {
      const m = JSON.parse(raw), p = m.params ?? {}
      if (m.id) { const [done, fail] = open.get(m.id); open.delete(m.id); return m.error ? fail(new Error(m.error.message)) : done(m.result) }
      if (m.method === 'Network.requestWillBeSent') { busy++; moved = Date.now(); asked.set(p.requestId, {method: p.request.method, url: p.request.url}) }
      if (m.method === 'Network.responseReceived' && asked.has(p.requestId)) asked.get(p.requestId).status = p.response.status
      if (['Network.loadingFinished', 'Network.loadingFailed'].includes(m.method)) {
        busy--; moved = Date.now()
        const r = asked.get(p.requestId)
        if (route && m.method === 'Network.loadingFinished' && r?.method === method && new URL(r.url).pathname.replace(/\/$/, '').endsWith(route.replace(/\?.*/, '').replace(/\/$/, '')))
          answer = send('Network.getResponseBody', {requestId: p.requestId}).then((x) => ({method, route: route.replace(/\?.*/, ''), status: r.status, body: JSON.parse(x.base64Encoded ? Buffer.from(x.body, 'base64').toString() : x.body)}))
        answer?.catch(() => {})
      }
    }
    const run = async (expression) => {
      const x = await send('Runtime.evaluate', {expression, awaitPromise: true, returnByValue: true})
      if (x.exceptionDetails) throw new Error(x.exceptionDetails.exception?.description?.split('\n')[0] ?? 'a script failed in the page')
      return x.result.value
    }
    const quiet = async () => { for (let i = 0; i < 100 && (busy > 0 || Date.now() - moved < 500); i++) await wait(100) }
    const appears = async (what, tries) => {
      for (let i = 0; i < tries; i++) { if (await run(`!!document.querySelector(${JSON.stringify(what)})?.getClientRects().length`).catch(() => false)) return; await wait(200) }
      throw new Error(`nothing on the page fits "${what}"${signIn ? '' : '. Behind a sign-in? Add --sign-in: a window opens, the user signs in there, and the picture is taken when the component appears'}`)
    }
    await Promise.all(['Page', 'Network', 'Runtime'].map((x) => send(x + '.enable')))
    await send('Emulation.setDeviceMetricsOverride', {width: Number(width), height: 900, deviceScaleFactor: 2, mobile: false})
    const went = await send('Page.navigate', {url})
    if (went.errorText) throw new Error(`${url} does not open: ${went.errorText}. Start the app first`)
    await quiet()
    for (const c of click) { await appears(c, signIn ? 1500 : 50); await run(`document.querySelector(${JSON.stringify(c)}).click()`); await quiet() }
    if (select) await appears(select, signIn ? 1500 : 50)
    await quiet()
    await run(`(async () => { const s = document.createElement('style'); s.textContent = '*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}'; document.head.append(s); document.activeElement?.blur(); await document.fonts.ready })()`)
    const {area, texts} = await run(`(${readTexts})(${JSON.stringify(select ?? '')}, ${PAD})`)
    if (!texts.length) throw new Error('there is no text in this part of the page. Is it still loading?')
    const {data: png} = await send('Page.captureScreenshot', {format: 'png', captureBeyondViewport: true, clip: {...area, scale: 1}})
    const got = file || answer && await answer.catch(() => null)
    if (route && !got) throw new Error(`the page never got a JSON answer to ${data}. It asked for: ${[...new Set([...asked.values()].map((r) => `${r.method} ${new URL(r.url).pathname}`))].filter((x) => !/\.(m?js|css|png|svg|woff2?|ico)$/.test(x)).slice(0, 12).join(', ') || 'nothing'}. If the server of the frontend asks for it (Next.js, Rails), save the answer to a file, with curl or from the mock data of the frontend, and add --answer <file.json>`)
    const record = {page: new URL(url).pathname, select: select ?? '', commit, changed, at: new Date().toISOString(), width: area.width, height: area.height, texts, ...(got && {answer: got}), ...(sketch && {sketch: true})}
    fs.mkdirSync(path.join(work, 'screens'), {recursive: true})
    fs.writeFileSync(path.join(work, 'screens', name + '.png'), Buffer.from(png, 'base64'))
    fs.writeFileSync(path.join(work, 'screens', name + '.json'), JSON.stringify(record, null, 1))
    return record
  } finally {
    socket?.close()
    const gone = new Promise((done) => browser.once('exit', done))
    browser.kill()
    await Promise.race([gone, wait(3000)])
    fs.rmSync(profile, {recursive: true, force: true, maxRetries: 5, retryDelay: 200})
  }
}

// ---- reading a record

/** The picture and what is known about it. Without a record only its size is known. */
export function readScreen(work, name) {
  const at = (ext) => path.join(work, 'screens', `${name}.${ext}`)
  if (!/^[a-z][\w-]*$/.test(String(name)) || !fs.existsSync(at('png'))) return null
  const head = fs.readFileSync(at('png'))
  if (head.toString('latin1', 1, 4) !== 'PNG') return null
  const record = fs.existsSync(at('json')) ? JSON.parse(fs.readFileSync(at('json'), 'utf8')) : null
  return {name, file: `screens/${name}.png`, bytes: head, recorded: !!record, texts: [], width: head.readUInt32BE(16) / 2, height: head.readUInt32BE(20) / 2, ...record}
}

const low = (s) => String(s).replace(/\s+/g, ' ').trim().toLowerCase()
/** The value as the user sees it: 1250 is found in "$1,250.00", a word in any letter case. */
export function shows(text, value) {
  if (value === null || value === '' || typeof value === 'object' || typeof value === 'boolean') return false
  const numbers = (String(text).match(/-?\d(?:[\d.,'\s\u00a0\u202f]*\d)?/g) ?? []).map((n) => n.replace(/['\s\u00a0\u202f]/g, ''))
  if (typeof value === 'number') return numbers.some((n) => Number(n.replace(/,/g, '')) === value || Number(n.replace(/\./g, '').replace(',', '.')) === value)
  return low(text).includes(low(value))
}

/** The place of a text in the record, or a sentence about what is wrong. The smallest place wins. */
export function findText(screen, wanted) {
  const area = (t) => t.box[2] * t.box[3], fit = (test) => screen.texts.filter(test).sort((a, b) => area(a) - area(b))
  const same = fit((t) => low(t.text) === low(wanted)), part = same.length ? same : fit((t) => low(t.text).includes(low(wanted)))
  if (part.length && part.every((t) => inside(part[0].box, t.box))) return part[0]
  const list = screen.texts.map((t) => `"${t.text.slice(0, 40)}"`)
  return part.length ? `"${wanted}" stands on the screen ${part.length} times. Record a smaller part with --select, or give at` : `the screen "${screen.name}" does not show "${wanted}". It shows: ${[...new Set(list)].slice(0, 12).join(', ') || 'nothing that was recorded'}`
}
const inside = (a, b) => a[0] >= b[0] - 1 && a[1] >= b[1] - 1 && a[0] + a[2] <= b[0] + b[2] + 1 && a[1] + a[3] <= b[1] + b[3] + 1

// ---- the answer

/** On which line of a JSON text every value starts: {'items[0].title': 4}. */
export function linesOf(text) {
  const lines = {}, stack = []
  let line = 0, key = null, ready = true
  const here = () => stack.map((s) => s.list ? `[${s.index}]` : `.${s.key}`).join('').replace(/^\./, '')
  const value = () => { const top = stack.at(-1); if (top && !top.list) top.key = key; lines[here()] ??= line; ready = false }
  for (let i = 0; i < text.length; i++) {
    const c = text[i], top = stack.at(-1)
    if (c === '\n') line++
    else if (/[\s…]/.test(c)) continue
    else if (c === '"') {
      let end = i + 1
      while (end < text.length && text[end] !== '"') end += text[end] === '\\' ? 2 : 1
      const word = text.slice(i + 1, end)
      if (top && !top.list && /^\s*:/.test(text.slice(end + 1))) key = word
      else value()
      i = end
    } else if (c === '{' || c === '[') { value(); stack.push({list: c === '[', index: 0, key: null}); ready = true }
    else if (c === '}' || c === ']') { stack.pop(); ready = false }
    else if (c === ',') { if (top?.list) top.index++; ready = true }
    else if (c === ':') ready = true
    else if (ready) value()
  }
  return lines
}
export const valueAt = (body, field) => field.match(/[^.[\]]+/g)?.reduce((x, k) => x?.[k], body)

/** The answer without the marks of what is left out, so that a program can read it. */
export const withoutGaps = (text) => text.replace(/\[…\]/g, '[]').replace(/\{…\}/g, '{}').replace(/,?\s*…(?=\s*[}\]])/g, '')
/** A recorded answer as a text that fits: whole, or only the fields that matter with … for the rest. */
export function writeAnswer(body, fields, most, widest) {
  const short = (v, room) => { const s = JSON.stringify(v); return s.length > room && typeof v === 'string' ? JSON.stringify(v.slice(0, Math.max(8, room - 4)) + '…') : s }
  const draw = (x, at, depth, all) => {
    const gap = '  '.repeat(depth), list = Array.isArray(x)
    if (x === null || typeof x !== 'object') return [short(x, widest - gap.length - 4)]
    const keys = list ? x.map((_, i) => i) : Object.keys(x), name = (k) => list ? `${at}[${k}]` : at ? `${at}.${k}` : k
    const needed = (k) => all || fields.some((f) => f === name(k) || f.startsWith(name(k) + '.') || f.startsWith(name(k) + '['))
    // The third item stays the third: the ones before it are only folded.
    const last = keys.findLastIndex(needed), kept = keys.filter((k, i) => needed(k) || list && i < last)
    if (!kept.length) return [list ? (x.length ? '[…]' : '[]') : keys.length ? '{…}' : '{}']
    const rows = kept.flatMap((k, i) => {
      const inner = draw(x[k], name(k), depth + 1, all), label = list ? '' : `${JSON.stringify(k)}: `
      const own = inner.length === 1 && typeof x[k] === 'string' ? [short(x[k], widest - gap.length - 3 - label.length)] : inner
      own[0] = `${gap}  ${label}${own[0]}`
      if (i < kept.length - 1) own[own.length - 1] += ','
      return own
    })
    const cut = kept.length < keys.length, [a, z] = list ? '[]' : '{}'
    // One arrow or none inside: the object fits on one line.
    if (depth && !all && fields.filter((f) => f.startsWith(at)).length < 2 && rows.length === kept.length) {
      const flat = `${a}${rows.map((r) => r.trim()).join(' ')}${cut ? ', …' : ''}${z}`
      if (flat.length < widest - gap.length - 16) return [flat]
    }
    return [a, ...rows, `${gap}${cut ? '… ' : ''}${z}`]
  }
  const whole = draw(body, '', 0, true)
  return (whole.length <= most && whole.every((l) => l.length <= widest) ? whole : draw(body, '', 0, false)).join('\n')
}

// ---- arrows

/** Numbers in a column keep a distance and stay as near to their lines as possible. */
export function spread(ys, gap, low_, high) {
  const order = ys.map((y, i) => i).sort((a, b) => ys[a] - ys[b]), out = [...ys]
  order.forEach((i, n) => { out[i] = Math.max(ys[i], n ? out[order[n - 1]] + gap : low_) })
  order.toReversed().forEach((i, n, all) => { out[i] = Math.min(out[i], n ? out[all[n - 1]] - gap : high) })
  return out
}

/** How an arrow from the right gets to a spot without crossing a text: straight, or along a free line above or below. */
export function lead(spot, texts, taken, {right, height}) {
  const others = texts.filter((t) => !inside(t, spot) && !inside(spot, t))
  const free = (y, from) => y > 4 && y < height - 4 && !others.some(([x, top, w, h]) => x < right && x + w > from && y > top - 3 && y < top + h + 3) && !taken.some((t) => Math.abs(t.y - y) < 10)
  const [x, y, w, h] = spot, side = x + w + 6, middle = y + h / 2, down = x + w - Math.min(16, w / 2)
  if (free(middle, side)) return {y: middle, from: side}
  // Another arrow has this line already: a little higher or lower on the same edge.
  for (let d = 4; d < h / 2 - 2; d += 2) for (const at of [middle - d, middle + d]) if (free(at, side)) return {y: at, from: side}
  for (let d = 14; d <= 80; d += 2) for (const [at, edge] of [[y + h + d, y + h + 5], [y - d, y - 5]])
    if (free(at, down) && !others.some(([a, b, c, e]) => a < down + 4 && a + c > down - 4 && b < Math.max(at, edge) && b + e > Math.min(at, edge))) return {y: at, from: down, edge}
  return null
}

// ---- what must be shown

/** Does the document show what the user sees? found: see survey.mjs. */
export function checkScreens({pages, project, found, short, say}) {
  const own = project.ownDesign ?? {}, has = (...names) => pages.some((p) => names.includes(p.pattern) || p.kinds?.some((k) => names.includes(k)))
  const {visual, onScreen, changed} = found, list = (files) => files.slice(0, 4).join(', ') + (files.length > 4 ? ` and ${files.length - 4} more` : '')
  const old = visual.filter((f) => changed?.[f] !== 'A')
  if (short) {
    if ((visual.length || onScreen.length) && !('screenData' in own || 'beforeAfter' in own) && !has('screenData', 'beforeAfter', 'shot')) say('short', 'the user sees the result of this code on a screen, and the short document does not show it. Take over a page made with screenData or beforeAfter')
    return
  }
  if (changed && old.length && !has('beforeAfter') && !('beforeAfter' in own)) say('ready', `the change touches what the user sees (${list(old)}). Show it with beforeAfter(...), or explain in ownDesign of project.json why not`)
  else if (visual.length && !has('beforeAfter', 'screenData', 'shot') && !('beforeAfter' in own || 'screenData' in own)) say('ready', `the code draws what the user sees (${list(visual)}). Show it with screenData(...), beforeAfter(...) or shot(...), or explain in ownDesign of project.json why not`)
  if ('screenData' in own) return
  const shown = pages.flatMap((p) => (p.data ?? []).filter((x) => x.kind === 'binding').map((x) => `${x.method} ${sameRoute(x.route)}`)), left = project.notOnScreen ?? {}
  const open = onScreen.filter((e) => !(`${e.method} ${e.route}` in left) && ![e.route, e.bare].some((r) => shown.includes(`${e.method} ${sameRoute(r)}`)))
  const tell = (e) => `${e.method} ${e.route} (${e.seen[0]})`
  if (changed) for (const e of open) say('ready', `the change touches ${tell(e)}, and a screen uses its answer. Show with screenData(...) which field the user sees where, or give the reason in notOnScreen of project.json`)
  else if (open.length && open.length === onScreen.filter((e) => !(`${e.method} ${e.route}` in left)).length) say('ready', `no page connects an answer with the screen. Take the most important one for screenData(...): ${open.slice(0, 5).map(tell).join(', ')}. If the user never sees them, give the reasons in notOnScreen of project.json`)
}
