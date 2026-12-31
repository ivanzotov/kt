// Illustrations for the cover and the chapters, computed and not drawn: every scene shows the parts of the module as blocks with their names.
// They are a decent start. A drawing made for this document says more, and one that somebody put into art/ is never replaced.
const C = Math.cos(Math.PI / 6), S = .5
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** A canvas in world units: x to the lower right, y to the lower left, z up. */
function canvas() {
  const shapes = []
  const at = (x, y, z = 0) => [(x - y) * C, (x + y) * S - z]
  const face = (points, fill, line, width = 1.6) => ({points, d: `<path d="M${points.map((p) => '%' + p.map((v) => v.toFixed(3)).join(',')).join('L')}Z" fill="${fill}" stroke="${line}" stroke-width="${width}" stroke-linejoin="round"/>`})
  const words = (t, x, y, z, w, h, tone, side) => {
    const [px, py] = side === 'x' ? at(x, y, z) : at(x, y, z), size = Math.min(h * .62, w / Math.max(5, String(t).length * .62))
    return {points: [[px, py]], text: {t, px, py, size, m: side === 'x' ? [C, S, 0, 1] : [C, -S, 0, 1], fill: `var(--${tone})`}}
  }
  return {
    /** tone: a part of the module, or 'g' for everything else. label stands on the front. */
    box(x, y, z, w, d, h, tone = 'g', label = '') {
      const [t, l, r, line] = tone === 'g' ? ['--g1', '--g2', '--g3', '--g5'] : tone === 'bad' ? ['--g1', '--g1', '--g2', '--bad'] : [`--${tone}1`, `--${tone}2`, `--${tone}3`, `--${tone}`]
      const v = (k) => `var(${k})`
      shapes.push({order: z < 0 && h < .5 ? -60 : (x + w / 2) + (y + d / 2) + z * .3, z, list: [
        face([at(x, y, z + h), at(x + w, y, z + h), at(x + w, y + d, z + h), at(x, y + d, z + h)], v(t), v(line)),
        face([at(x, y + d, z + h), at(x + w, y + d, z + h), at(x + w, y + d, z), at(x, y + d, z)], v(l), v(line)),
        face([at(x + w, y, z + h), at(x + w, y + d, z + h), at(x + w, y + d, z), at(x + w, y, z)], v(r), v(line)),
        ...(label ? [words(label, x + w * .08, y + d, z + h * .32, w * .84, Math.min(h, 1), tone === 'g' ? 'mute' : tone, 'x')] : []),
      ]})
      return this
    },
    /** A flat line on the floor from one place to another. */
    way(points, tone = 'g5', dashed = false) { shapes.push({order: -50, z: 0, list: [{points: points.map((p) => at(...p)), line: true, tone, dashed}]}); return this },
    /** Lines on the front of a sheet, like text or code. */
    lines(x, y, z, w, n, tone) { for (let i = 0; i < n; i++) shapes.push({order: x + y + w + i * .001, z, list: [{points: [at(x + w * .1, y, z - i * .32), at(x + w * (.45 + .4 * ((i * 7) % 5) / 5), y, z - i * .32)], line: true, tone: i === 1 ? tone : 'g5', thick: true}]}); return this },
    svg() {
      shapes.sort((a, b) => a.order - b.order || a.z - b.z)
      const all = shapes.flatMap((s) => s.list), xs = all.flatMap((f) => f.points.map((p) => p[0])), ys = all.flatMap((f) => f.points.map((p) => p[1]))
      const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)], k = Math.min(700 / (x1 - x0), 590 / (y1 - y0), 74)
      const X = (x) => (401 + (x - (x0 + x1) / 2) * k).toFixed(1), Y = (y) => (348 + (y - (y0 + y1) / 2) * k).toFixed(1)
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 802 696" fill="none">\n${all.map((f) => f.text
        ? `<text transform="matrix(${f.text.m.map((v) => v.toFixed(4)).join(' ')} ${X(f.text.px)} ${Y(f.text.py)})" font-family="var(--font)" font-weight="650" font-size="${(f.text.size * k).toFixed(1)}" fill="${f.text.fill}">${esc(f.text.t)}</text>`
        : f.line ? `<path d="M${f.points.map((p) => `${X(p[0])} ${Y(p[1])}`).join('L')}" stroke="var(--${f.tone})" stroke-width="${f.thick ? 4 : 2.4}" stroke-linecap="round" stroke-linejoin="round"${f.dashed ? ' stroke-dasharray="7 8"' : ''}/>`
        : f.d.replace(/%(-?[\d.]+),(-?[\d.]+)/g, (_, x, y) => `${X(+x)} ${Y(+y)}`)).join('\n')}\n</svg>\n`
    },
  }
}

const SCENES = {
  /** The parts beside each other on one plate, with small things around them. */
  cover(c, parts) {
    const n = parts.length
    c.box(-.7, -.7, -.35, n * 3.4 + 1, 4.4, .35)
    parts.forEach((p, i) => { c.box(i * 3.4, 0, 0, 2.7, 2.7, 1.6 + ((i * 2 + 1) % 3) * .75, p.tone, p.name); if (i) c.way([[i * 3.4 - .7, 1.35, 0], [i * 3.4, 1.35, 0]]) })
    c.box(-3.4, .7, -.35, 1.5, 1.5, .9).box(n * 3.4 + 1.6, .7, -.35, 1.5, 1.5, .9)
    c.way([[-1.9, 1.45, -.35], [-.7, 1.45, -.35]]).way([[n * 3.4 + .3, 1.45, -.35], [n * 3.4 + 1.6, 1.45, -.35]])
  },
  /** Layers on each other: what it is made of. */
  layers(c, parts) { c.box(-.5, -.5, -.5, 6, 5, .4); parts.forEach((p, i) => c.box(i * .25, i * .25, i * 1.45, 5 - i * .5, 4 - i * .5, 1, p.tone, p.name)) },
  /** Steps up: one run from its start to its end. */
  steps(c, parts) { const n = 5; for (let i = 0; i < n; i++) { const p = parts[Math.floor(i * parts.length / n)]; c.box(i * 1.7, 0, 0, 1.7, 3, .7 + i * .75, i === n - 1 || !i ? 'g' : p.tone) } c.box((n - 1) * 1.7 + .45, 1, .7 + (n - 1) * .75, .8, .8, .8, parts.at(-1).tone) },
  /** A closed box with ways in and out. */
  closed(c, parts) {
    c.box(0, 0, 0, 4.2, 4.2, 3, 'g').box(.7, .7, 3, 2.8, 2.8, .35, parts[0].tone)
    ;[.8, 2.1, 3.4].forEach((y, i) => { c.way([[-3, y, 0], [0, y, 0]], 'g5', i === 1); c.box(-3.7, y - .35, 0, .7, .7, .7, i === 1 ? parts[Math.min(1, parts.length - 1)].tone : 'g') })
    ;[1.2, 3].forEach((y) => { c.way([[4.2, y, 0], [6.8, y, 0]]); c.box(6.8, y - .35, 0, .7, .7, .7) })
  },
  /** The same box open, the parts stand inside. */
  open(c, parts) {
    const n = parts.length, w = n * 2.1 + .5
    c.box(-.3, -.3, -.3, w + .3, 4, .3).box(-.3, -.3, 0, w + .3, .22, 2.6).box(-.3, -.08, 0, .22, 3.78, 2.6)
    parts.forEach((p, i) => c.box(.3 + i * 2.1, .7, 0, 1.6, 1.6, 1.2 + (i % 2) * .5, p.tone, p.name))
    for (let i = 0; i < n; i++) c.box(.5 + i * 2.1, 2.9, 0, .55, .55, .35)
  },
  /** A row in which one block has fallen. */
  broken(c, parts) { for (let i = 0; i < 5; i++) { const p = parts[i % parts.length]; if (i === 3) c.box(i * 1.75 + .15, 2.9, 0, 1.9, 1.1, .6, 'bad'); else c.box(i * 1.75, 0, 0, 1.2, 1.7, 2.6, i % 2 ? 'g' : p.tone) } c.way([[-.8, 2.3, 0], [8.9, 2.3, 0]], 'g5', true) },
  /** Sheets of code one behind another. */
  sheets(c, parts) { for (let i = 0; i < 3; i++) { const p = parts[Math.min(i, parts.length - 1)]; c.box(i * .9, i * 1.7, 0, 5, .16, 3.6, i === 2 ? p.tone : 'g') } c.lines(1.8, 3.56, 3.15, 5, 8, parts.at(-1).tone) },
  /** A workbench: blocks in a row, one of them is taken out. */
  bench(c, parts) { c.box(-.4, -.4, -.4, 8, 3.4, .4); for (let i = 0; i < 4; i++) { const p = parts[i % parts.length]; if (i === 2) c.box(i * 1.9, .5, 1.9, 1.4, 1.4, 1.2, p.tone).way([[i * 1.9 + .7, 1.9, 0], [i * 1.9 + .7, 1.9, 1.9]], p.tone, true).box(i * 1.9, .5, 0, 1.4, 1.4, .12); else c.box(i * 1.9, .5, 0, 1.4, 1.4, 1.2, 'g') } },
}
export const CHAPTER_SCENES = ['layers', 'steps', 'closed', 'open', 'broken', 'sheets', 'bench']

/** An illustration as SVG in the names of the palette. parts: [{name, tone}] */
export function draw(scene, parts) {
  const c = canvas()
  SCENES[scene](c, parts)
  return c.svg()
}
