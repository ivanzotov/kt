// The colours of a document, worked out from the project's brand colour. The same input always gives the same palette.
// Everything happens in OKLCH: L is how light a colour looks, C how strong it is, H its hue in degrees.

const M1 = [[.4122214708, .5363325363, .0514459929], [.2119034982, .6806995451, .1073969566], [.0883024619, .2817188376, .6299787005]]
const M2 = [[.2104542553, .793617785, -.0040720468], [1.9779984951, -2.428592205, .4505937099], [.0259040371, .7827717662, -.808675766]]
const times = (m, v) => m.map((row) => row.reduce((s, x, i) => s + x * v[i], 0))
const open = (v) => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4
const close = (v) => v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055

export const rgb = (hex) => { const h = hex.length === 4 ? hex.slice(1).replace(/./g, '$&$&') : hex.slice(1); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) }
const hex = (c) => '#' + c.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('')
const light = (c) => c.map((v) => open(v / 255)).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0)
export const contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + .05) / (y + .05) }
export const mix = (a, b, part) => a.map((v, i) => v * part + b[i] * (1 - part))

// How the eye without one kind of colour cell sees a colour (Machado, Oliveira and Fernandes, 2009), and the distance in OKLab.
export const SIGHT = {
  'to everybody': [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
  'to people with red blindness': [[.152286, 1.052583, -.204868], [.114503, .786281, .099216], [-.003882, -.048116, 1.051998]],
  'to people with green blindness': [[.367322, .860646, -.227968], [.280085, .672501, .047413], [-.01182, .04294, .968881]],
}
const lab = (c, m = SIGHT['to everybody']) => times(M2, times(M1, times(m, c.map((v) => open(v / 255))).map((v) => Math.max(0, v))).map(Math.cbrt))
const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
export const apart = (a, b, m) => gap(lab(a, m), lab(b, m))
export const lch = (c) => { const [l, a, b] = lab(c); return [l, Math.hypot(a, b), (Math.atan2(b, a) * 180 / Math.PI + 360) % 360] }
export const turn = (a, b) => Math.abs((a - b + 540) % 360 - 180)

const INVERSE = [[1, .3963377774, .2158037573], [1, -.1055613458, -.0638541728], [1, -.0894841775, -1.291485548]]
const TO_RGB = [[4.0767416621, -3.3077115913, .2309699292], [-1.2684380046, 2.6097574011, -.3413193965], [-.0041960863, -.7034186147, 1.7076147010]]
const linear = (l, c, h) => { const t = h * Math.PI / 180; return times(TO_RGB, times(INVERSE, [l, c * Math.cos(t), c * Math.sin(t)]).map((v) => v ** 3)) }
const fits = (v) => v.every((x) => x > -.0005 && x < 1.0005)
/** The colour, or the strongest one of the same lightness and hue that a screen can show. */
const color = (l, c, h) => {
  let low = 0, high = c
  if (!fits(linear(l, c, h))) { for (let i = 0; i < 18; i++) { const m = (low + high) / 2; fits(linear(l, m, h)) ? low = m : high = m } } else low = c
  return rgb(hex(linear(l, low, h).map((v) => close(Math.min(1, Math.max(0, v))) * 255)))
}

/** Differences the palette promises. checkTheme of rules.mjs measures them again. */
export const LEAST = {text: 4.5, arrow: 3, sight: .045, hue: 30}
const MEANING = {good: [145, 165], warn: [55, 80], bad: [5, 30]}
// Hues for the parts: no green, no red and no olive, they mean good and bad or look like dirt when dark.
const HUES = [...Array(5)].map((_, i) => 40 + i * 5).concat([...Array(30)].map((_, i) => 195 + i * 5))

/** The whole palette. brand: the project's colour. also: up to three more colours of the brand. page: its background, light or dark. */
export function palette({brand, also = [], page} = {}, say = () => {}) {
  const [bl, bc, bh] = lch(rgb(brand)), grey = bc < .035
  // ---- neutral colours: a trace of the page's own hue, or of the brand. Red and orange would look pink, so they get paper
  const given = page ? lch(rgb(page)) : null
  const dark = given ? given[0] < .5 : false
  if (given && (given[1] > .035 || (given[0] > .32 && given[0] < .93))) say(`colors.page ${page} is too ${given[1] > .035 ? 'colourful' : 'grey'} to read on. Take the calm background of the project, or leave page out`)
  const nh = given && given[1] > .002 ? given[2] : grey && bc < .004 ? 260 : bh > 320 || bh < 100 ? 80 : bh, nc = given ? Math.max(.004, Math.min(given[1], .02)) : .004
  const back = given ? rgb(page) : color(.976, nc, nh), pl = lch(back)[0]
  const panel = dark ? color(Math.min(.32, pl + .045), nc, nh) : color(Math.max(.99, Math.min(1, pl + .02)), nc / 2, nh)
  const grounds = [back, panel]
  /** The lightness nearest to the wanted one at which the colour is readable everywhere it is used. */
  const readable = (l, c, h, ok) => { for (let x = l; x > .1 && x < .99; x += dark ? .005 : -.005) { const v = color(x, c, h); if (ok(v)) return v } return dark ? [255, 255, 255] : [0, 0, 0] }
  const reads = (least) => (v) => grounds.every((g) => contrast(v, g) >= least)
  const tint = Math.min(.018, nc + .01)
  const ink = readable(dark ? .9 : .27, tint, nh, reads(13)), text = readable(dark ? .8 : .42, tint, nh, reads(8)), mute = readable(dark ? .7 : .56, tint, nh, reads(5.2))
  const line = dark ? color(lch(panel)[0] + .09, tint, nh) : color(pl - .075, Math.min(.014, nc + .004), nh)

  // ---- colours with a meaning. Readable as text, as white on colour, on their own tint and on a marked line of code
  const alone = (v) => contrast(v, panel) >= LEAST.text + .15 && contrast(v, mix(v, panel, .1)) >= LEAST.text + .1 && contrast(v, back) >= LEAST.text
  const strength = grey ? .13 : Math.min(.17, Math.max(.095, bc))
  // The brand belongs to the first part of the module. Highlights are a dark neutral with a trace of it:
  // a highlight in the colour of a part would say that everything highlighted is about this part.
  const accent = readable(dark ? .78 : .4, .035, grey ? nh : bh, alone)
  const marked = mix(accent, panel, .1)
  const solid = (v) => alone(v) && contrast(v, marked) >= LEAST.text + .05
  const middle = lch(readable(dark ? .7 : .56, strength, grey ? 255 : bh, solid))[0]
  const step = dark ? [0, .06, .12] : [0, -.06, -.12]
  // The green, the amber and the red step away from the brand when it has nearly their hue.
  const meaning = ([from, to]) => { let best = from; for (let h = from; h <= to; h += 5) if (!grey && turn(h, bh) > turn(best, bh)) best = h; return grey || turn((from + to) / 2, bh) > 50 ? (from + to) / 2 : best }
  const status = Object.fromEntries(Object.entries(MEANING).map(([k, range]) => [k, readable(middle, strength, meaning(range), solid)]))

  // ---- one colour for each part of the module
  // A nearly black brand is made lighter: a part must be seen as a colour.
  const first = readable(grey ? middle : dark ? Math.min(bl, .82) : Math.max(bl, .4), grey ? strength : bc, grey ? 255 : bh, solid)
  const point = (v, h, l) => ({v, h, l, seen: Object.values(SIGHT).map((m) => lab(v, m))})
  const a = point(first, grey ? 255 : bh, 0)
  // Orange gets no darker steps at first, it would turn brown. No part looks like good, a warning or bad.
  const poolOf = (warm, strong) => HUES.filter((h) => turn(h, a.h) >= LEAST.hue).flatMap((h) => step.slice(0, h < 100 ? warm : 3).map((d, l) => point(readable(middle + d, strong, h, solid), h, l)))
    .filter((x) => Object.values(status).every((s) => gap(x.seen[0], lab(s)) > .05))
  const fixed = also.map((x) => { const [l, c, h] = lch(rgb(x)); return point(readable(l, c, h, solid), h, 0) })
  const twins = [[brand, a], ...also.map((x, i) => [x, fixed[i]])]
  /** How well two parts can be told apart: 1 is comfortable for everybody. */
  const differ = (x, y) => {
    if (turn(x.h, y.h) < LEAST.hue) return 0
    const [all, red, green] = x.seen.map((s, i) => gap(s, y.seen[i]))
    return Math.min(1, all / .15, red / .075, green / .075)
  }
  twins.forEach(([p, x], i) => twins.slice(i + 1).forEach(([q, y]) => { if (differ(x, y) < .6) say(`colors.also: ${p} and ${q} are too alike for two parts of the module. Keep one of them`) }))
  const signs = Object.values(status).map((v) => lch(v)[2])
  // Even steps around the circle and one lightness look calm; a lightness step is taken only when somebody could not tell two parts apart.
  const calm = (x) => 1 - .06 * x.l - .15 * Math.max(0, 1 - Math.min(...signs.map((s) => turn(s, x.h))) / 25)
  const chosen = [...fixed]
  // A dusty brand leaves little room: then stronger colours are tried, and a darker orange last.
  for (const [warm, strong] of [[1, strength], [1, .15], [2, .15], [3, .17]]) {
    if (chosen.length >= 3) break
    const pool = poolOf(warm, strong), toA = pool.map((x) => differ(a, x)), pairs = pool.map((x) => pool.map((y) => differ(x, y)))
    const free = pool.map((_, i) => i).filter((i) => toA[i] > .6 && fixed.every((f) => differ(f, pool[i]) > .6)).map((i) => [i, calm(pool[i])])
    let best = [-1, []]
    const need = 3 - fixed.length
    const score = (set) => {
      const hues = [a, ...fixed, ...set.map(([i]) => pool[i])].map((x) => x.h).sort((p, q) => p - q)
      const least = Math.min(...hues.map((h, i) => (hues[(i + 1) % hues.length] - h + 360) % 360))
      let worst = 1
      for (const [n, [i]] of set.entries()) { worst = Math.min(worst, toA[i], ...fixed.map((f) => differ(f, pool[i]))); for (const [j] of set.slice(n + 1)) worst = Math.min(worst, pairs[i][j]) }
      return worst + .5 * Math.min(1, least / 60) + set.reduce((s, [, c]) => s + c, 0) / set.length
    }
    const visit = (from, set) => {
      if (set.length === need) { const s = score(set); if (s > best[0] + 1e-9) best = [s, set.map(([i]) => pool[i])]; return }
      for (let k = from; k < free.length; k++) if (set.every(([j]) => pairs[free[k][0]][j] > .6)) visit(k + 1, [...set, free[k]])
    }
    visit(0, [])
    // The most different one comes first: a module of two parts gets the clearest pair.
    const left = [...best[1]], had = [a, ...fixed]
    while (left.length) { left.sort((x, y) => Math.min(...had.map((h) => gap(y.seen[0], h.seen[0]))) - Math.min(...had.map((h) => gap(x.seen[0], h.seen[0]))) || x.h - y.h); had.push(left[0]); chosen.push(left.shift()) }
  }
  if (chosen.length < 3) say(`colors: with ${[brand, ...also].join(', ')} no other colours are left that differ enough. ${also.length ? 'Remove one from also' : 'Take another main colour of the brand'}`)
  const part = Object.fromEntries(['b', 'c', 'd'].map((k, i) => [k, chosen[i]?.v ?? first]))
  const all = {accent, ...status, none: readable(dark ? .72 : .5, tint, nh, solid), a: first, ...part}

  // ---- code uses the same colours, each where its hue is expected
  const wanted = {key: 5, type: 65, string: 150, call: 255, number: 300}, roles = Object.keys(wanted)
  const inks = Object.entries({...status, a: first, ...part}).filter(([, v], i, list) => list.findIndex(([, x]) => hex(x) === hex(v)) === i).map(([, v]) => [v, lch(v)[2]])
  let plan = [Infinity, []]
  const assign = (n, cost, taken) => {
    if (cost >= plan[0]) return
    if (n === roles.length) { plan = [cost, taken]; return }
    inks.forEach((x) => { if (!taken.includes(x)) assign(n + 1, cost + turn(x[1], wanted[roles[n]]), [...taken, x]) })
  }
  assign(0, 0, [])
  const code = Object.fromEntries(roles.map((r, i) => [`code-${r}`, plan[1][i]?.[0] ?? first]))
  const quiet = readable(dark ? .7 : .56, tint, nh, (v) => contrast(v, panel) >= 4.6 && contrast(v, marked) >= 4.6)

  const colors = {page: back, panel, line, ink, text, mute, ...all, 'code-page': panel, 'code-text': ink, 'code-mute': quiet, ...code}
  // ---- for the illustrations: greys from the lightest to the outline, and three tints of every colour
  for (const [i, x] of [.02, .07, .13, .24, .4].entries()) colors[`g${i + 1}`] = mix(mute, panel, x * 1.2)
  for (const k of ['accent', 'a', 'b', 'c', 'd']) for (const [i, x] of [.1, .2, .4].entries()) colors[`${k}${i + 1}`] = mix(all[k], panel, x)
  return Object.fromEntries(Object.entries(colors).map(([k, v]) => [k, hex(v)]))
}
export const COLORS = Object.keys(palette({brand: '#2456c9'}))

/** The palette of a project.json. say gets every mistake of the settings. */
export function projectPalette(colors, say) {
  const good = (x) => /^#([\da-f]{3}|[\da-f]{6})$/i.test(x ?? '')
  if (!colors || typeof colors !== 'object') { say('project.json: colors needs brand, the main colour of the project, like {"brand": "#2456c9"}'); return null }
  let fine = true
  const no = (text) => { fine = false; say(text) }
  for (const k of Object.keys(colors)) if (!['brand', 'also', 'page', 'from'].includes(k)) no(`project.json: colors has "${k}". It takes brand, also, page and from; all other colours are worked out from them`)
  if (!good(colors.brand)) no('project.json: colors.brand must be a colour like #2456c9')
  if (colors.page !== undefined && !good(colors.page)) no('project.json: colors.page must be a colour like #faf8f3, or leave it out')
  if (colors.also !== undefined && (!Array.isArray(colors.also) || colors.also.length > 3 || !colors.also.every(good))) no('project.json: colors.also is a list of up to three more colours of the brand')
  if (String(colors.from ?? '').trim().length < 8) no('project.json: colors.from says where the brand colour was found, for example "tailwind.config.ts, primary", or that it is proposed')
  if (!fine) return null
  return palette(colors, (text) => say(`project.json: ${text}`))
}

/** The variable of the palette nearest to a colour somebody typed: first the hue, then the strength of the tint. */
export function nearestColor(value, colors) {
  const x = rgb(value), [, c, h] = lch(x)
  const names = Object.keys(colors).filter((k) => /^(panel|g\d|ink|text|mute|(accent|a|b|c|d)\d?|good|warn|bad)$/.test(k))
  const cost = (k) => { const v = rgb(colors[k]), [, vc, vh] = lch(v); return apart(x, v) + ((c > .02) !== (vc > .02) ? .5 : c > .02 ? turn(h, vh) / 90 : 0) }
  return names.sort((p, q) => cost(p) - cost(q))[0]
}
