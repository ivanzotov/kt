// Illustrations for the cover and the chapters. Every scene is a small story told with objects of the subject:
// somebody comes to a gate, sheets pass stations on a belt, a cable is torn out. The author names an object for each part (see OBJECTS),
// the scene decides where it stands, how large it is and what it is connected with.
//
// How it draws: x runs to the lower right, y to the lower left, z up. An object is written once, with its front towards +y, and can be turned
// towards +x. It is made of solids (an outline pulled along an axis, or a turned body). The kit shows only the sides that face the viewer,
// puts the solids behind each other by itself and shades by direction: top light, left middle, right dark.

const C = Math.cos(Math.PI / 6), S = .5, THIN = 1.5, EPS = .01
const project = ([x, y, z]) => [(x - y) * C, (x + y) * S - z]
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const v = (name) => name === 'none' ? 'none' : `var(--${name === 'g' ? 'g5' : name})`

// ---------------------------------------------------------------- colours

/** The faces of a tone: top, left, right, line, and the paper on it. 'g' is everything that is not a part of the subject. */
const shade = (t) => t === 'g' ? {1: 'panel', 2: 'g2', 3: 'g3', line: 'g5', ink: 'g5'}
  : t === 'base' ? {1: 'g1', 2: 'g2', 3: 'g3', line: 'g4', ink: 'g4'}
  : t === 'paper' ? {1: 'panel', 2: 'panel', 3: 'g1', line: 'g5', ink: 'g5'}
  : t === 'bad' ? {1: 'panel', 2: 'panel', 3: 'g2', line: 'bad', ink: 'bad'}
  : {1: t + '1', 2: t + '2', 3: t + '3', line: t, ink: t}

// ---------------------------------------------------------------- outlines

const arc = (cx, cy, r, from, to, n = 14) => Array.from({length: n + 1}, (_, i) => { const a = (from + (to - from) * i / n) * Math.PI / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)] })
const circle = (cx, cy, r, n = 56) => arc(cx, cy, r, 0, 360, n).slice(0, -1)
const rect = (x, y, w, h, r = 0) => {
  r = Math.min(r, w / 2, h / 2)
  return r ? [...arc(x + w - r, y + r, r, -90, 0, 6), ...arc(x + w - r, y + h - r, r, 0, 90, 6), ...arc(x + r, y + h - r, r, 90, 180, 6), ...arc(x + r, y + r, r, 180, 270, 6)]
    : [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]
}
/** A corner cut round: any polygon with a radius for every corner. */
function soft(points, r) {
  return points.flatMap((p, i) => {
    const a = points[(i + points.length - 1) % points.length], b = points[(i + 1) % points.length]
    const to = (q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), k = Math.min(r, l / 2) / l; return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k] }
    const [s, e] = [to(a), to(b)]
    return Array.from({length: 7}, (_, j) => { const t = j / 6; return [0, 1].map((k) => (1 - t) ** 2 * s[k] + 2 * t * (1 - t) * p[k] + t * t * e[k]) })
  })
}
/** More rings between the given ones, so that a turned body has no corners. */
const round = (rings) => rings.slice(1).flatMap((b, i) => {
  const a = rings[i], p = rings[i - 1] ?? a, q = rings[i + 2] ?? b
  return Array.from({length: 5}, (_, j) => { const t = (j + 1) / 5; return [0, 1].map((k) => Math.max(0, .5 * (2 * a[k] + (b[k] - p[k]) * t + (2 * p[k] - 5 * a[k] + 4 * b[k] - q[k]) * t * t + (3 * a[k] - p[k] - 3 * b[k] + q[k]) * t ** 3))) })
}).reduce((all, x) => [...all, x], [rings[0]])
const area = (p) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1] }, 0)
const hull = (points) => {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]), turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
  const half = (list) => { const h = []; for (const q of list) { while (h.length > 1 && turn(h.at(-2), h.at(-1), q) <= 0) h.pop(); h.push(q) } return h.slice(0, -1) }
  return [...half(p), ...half(p.reverse())]
}

/** How wide words are at size 1, a careful guess. */
const widthOf = (t) => [...String(t)].reduce((s, ch) => s + (/[MWmwЖШЩЮФ]/.test(ch) ? .94 : /[жшщюмфы]/.test(ch) ? .8 : /[A-ZА-ЯЁ]/.test(ch) ? .74 : /[iljtfr.,:' ]/.test(ch) ? .36 : .6), 0) || 1
/** Letters are never smaller than this in the finished drawing, which is 802 wide. */
const SMALL = 11
/** Where a name may go on in the next line: after a space, a dash, a dot and between the words of a CamelCase name. */
const halves = (t) => [...t.matchAll(/ +|(?<=[_./:-])(?=.)|(?<=[\p{Ll}\d])(?=\p{Lu})|(?<=\p{Lu})(?=\p{Lu}\p{Ll})/gu)].map((m) => [t.slice(0, m.index), t.slice(m.index + m[0].length)]).filter((x) => x[0] && x[1])
/** A long word in two, between syllables. */
const syllables = (t) => [...t.matchAll(/(?<=\p{L}{2}[aeiouyаеёиоуыэюя])(?=[^aeiouyаеёиоуыэюяьъй\P{L}][aeiouyаеёиоуыэюя]\p{L}{2})/giu)].map((m) => [t.slice(0, m.index) + '-', t.slice(m.index)])
/**
 * All names of a scene in one size, long ones in two lines. least: the smallest size.
 * What is too long even then goes on in the next line inside a word, and only as a last resort it ends with …
 */
function lettering(names, size, most, least = SMALL) {
  const all = names.filter(Boolean).map(String), wide = (rows) => Math.max(...rows.map(widthOf)), fit = (list) => Math.min(size, ...list.map((l) => most / widthOf(l)))
  const best = (list) => list.sort((a, b) => wide(a) - wide(b))[0]
  const short = (t, px) => { if (widthOf(t) * px <= most + EPS) return t; let s = t; while (s.length > 1 && widthOf(s + '…') * px > most) s = s.slice(0, -1); return s.replace(/[\s_./:-]+$/, '') + '…' }
  const two = fit(all) < Math.min(size, 16) * .85, big = two ? Math.min(size, 16) : size
  const cut = (t) => {
    if (!two || widthOf(t) * big <= most) return [t]
    const a = best(halves(t)) ?? [t]
    return wide(a) * least <= most ? a : best([a, ...syllables(t)])
  }
  const px = Math.max(least, Math.min(big, fit(all.flatMap(cut))))
  return {size: px, cut: (t) => cut(String(t)).map((r) => short(r, px)), lines: all.some((t) => cut(t).length > 1) ? 2 : 1}
}

// ---------------------------------------------------------------- the pen: solids in the units of an object

const poly = (rings, fill, line = 'none', w = THIN) => ({rings, fill, line, w, closed: true})
const stroke = (points, line, w = THIN, more = {}) => ({rings: [points], fill: 'none', line, w, ...more})

/** Things drawn on a face: u to the right as the viewer sees it, v up (on a top: v towards the viewer). `at` gives the place in the world. */
function sheet(at, tone, top) {
  const out = [], p = (list) => list.map(([u, w]) => project(at(u, w))), c = shade(tone)
  const name = (x) => x === 'line' ? c.line : x === 'ink' ? c.ink : x === '1' || x === '2' || x === '3' ? c[x] : x
  const f = {
    out, tone,
    shape(points, fill = 'panel', line = 'line') { out.push(poly([p(points)], name(fill), name(line))); return f },
    rect(u, w, a, b, fill = 'panel', line = 'line', r = 0) { return f.shape(rect(u, w, a, b, r), fill, line) },
    dot(u, w, r, fill = 'line', line = 'none') { return f.shape(circle(u, w, r, 48), fill, line) },
    line(points, ink = 'line', w = THIN, more) { out.push(stroke(p(points), name(ink), w, more)); return f },
    /** Rows of writing: each [from, to, ink]. */
    rows(u, w, step, list, thick = 3) { list.forEach(([a, b, ink = 'g5'], i) => f.line([[u + a, w + i * step], [u + b, w + i * step]], ink, thick)); return f },
    check(u, w, k = 1, ink = 'line', thick = 4) { const s = top ? -1 : 1; return f.line([[u - 9 * k, w], [u - 3 * k, w - 7 * k * s], [u + 9 * k, w + 7 * k * s]], ink, thick) },
    /** Words that never get wider than `most`. */
    text(t, u, w, size, most, ink = 'ink', middle = false) {
      const wide = widthOf(t), px = Math.min(size, most / wide), o = project(at(0, 0)), a = project(at(1, 0)), b = project(at(0, 1)), s = top ? 1 : -1
      const start = middle ? u - wide * px / 2 : u
      out.push({text: String(t), size: px, m: [a[0] - o[0], a[1] - o[1], (b[0] - o[0]) * s, (b[1] - o[1]) * s], rings: [p([[start, w], [start + wide * px, w], [start, w + px * -s], [start + wide * px, w + px * -s]])], middle, fill: name(ink)})
      return f
    },
  }
  return f
}

/** One object on its place: x, y, z where it stands, k its scale, turned: its front looks to the lower right. */
function pen(tone, {x = 0, y = 0, z = 0, k = 1, turned = false, w = 100} = {}) {
  const solids = [], c = (t) => shade(t ?? tone)
  const at = (a, b, h) => turned ? [x + b * k, y + (w - a) * k, z + h * k] : [x + a * k, y + b * k, z + h * k]
  const way = (a, b, h) => turned ? [b, -a, h] : [a, b, h]
  const face = (n) => n[0] + n[1] + n[2] > EPS
  const add = (list, points) => { const lo = [0, 1, 2].map((i) => Math.min(...points.map((p) => p[i]))), hi = [0, 1, 2].map((i) => Math.max(...points.map((p) => p[i]))); solids.push({list, lo, hi}) }

  /** An outline pulled along an axis. axis z: outline in x, y. axis y: x, z (stands, its front to the viewer). axis x: y, z. o.fill: one shade for all its walls. */
  function pull(axis, outline, from, long, o = {}) {
    const t = o.t ?? tone, own = shade(t), col = o.fill ? {...own, 1: own[o.fill], 2: own[o.fill], 3: own[o.fill]} : own, put = (p, s) => axis === 'z' ? [p[0], p[1], s] : axis === 'y' ? [p[0], s, p[1]] : [s, p[0], p[1]]
    const rings = [outline, ...(o.holes ?? [])].map((r, i) => (area(r) > 0) === !i ? r : [...r].reverse())
    const capped = [[from + long, 1], [from, -1]].find(([, s]) => face(way(...put([0, 0], s)))), walls = [], all = []
    for (const r of rings) {
      const n = r.map((p, i) => { const q = r[(i + 1) % r.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[1] - p[1]) / l, -(q[0] - p[0]) / l] })
      const seen = n.map((m) => face(way(...put(m, 0))))
      r.forEach((p, i) => {
        all.push(at(...put(p, from)), at(...put(p, from + long)))
        if (!seen[i]) return
        const j = (i + 1) % r.length, h = (i + r.length - 1) % r.length, q = r[j], N = way(...put(n[i], 0))
        const bend = (a) => n[a][0] * n[i][0] + n[a][1] * n[i][1] < .8
        const round = !bend(h) || !bend(j)
        const side = N[2] > (round ? .62 : .7) ? 1 : N[0] > N[1] * (round && axis === 'z' ? 1.5 : 1) ? 3 : 2
        const a = at(...put(p, from)), b = at(...put(q, from)), d = at(...put(q, from + long)), e = at(...put(p, from + long))
        // Neighbours of one curve in one tone become one face, otherwise hairlines show between them.
        const last = i && walls.at(-1), joined = last && last.end === i && last.side === side && !bend(h)
        const wall = joined ? last : {side, low: [a], high: [e], edges: []}
        if (!joined) { walls.push(wall); if (!seen[h] || bend(h)) wall.edges.push([a, e]) }
        wall.low.push(b); wall.high.push(d); wall.end = i + 1
        if (!seen[j] || bend(j)) wall.edges.push([b, d])
      })
      walls.forEach((m) => { m.end = -1 })
    }
    for (const m of walls) {
      const ps = [...m.low, ...m.high]
      m.deep = ps.reduce((s, q) => s + q[0] + q[1] + q[2], 0) / ps.length
      m.list = [poly([[...m.low, ...[...m.high].reverse()].map(project)], col[m.side], col[m.side], .7), stroke((capped[1] > 0 ? m.low : m.high).map(project), col.line), ...m.edges.map((l) => stroke(l.map(project), col.line))]
    }
    const cap = put([0, 0], 1), N = way(...cap.map((m) => m * capped[1])), side = N[2] > .5 ? 1 : N[0] > .5 ? 3 : 2
    const list = walls.sort((a, b) => a.deep - b.deep).flatMap((m) => m.list)
    list.push(poly(rings.map((r) => r.map((p) => project(at(...put(p, capped[0]))))), o.cap ?? col[side], col.line))
    const draw = (fn, place, top) => { if (fn) { const f = sheet(place, t, top); fn(f); list.push(...f.out) } }
    return {list, all, draw, capped}
  }

  const o = {
    solids, tone,
    /** A box, with r for round corners. front, side, top draw on its faces, from the lower left corner of the face. */
    box(a, b, h, wide, deep, high, more = {}) {
      const s = pull('z', rect(a, b, wide, deep, more.r ?? 0), h, high, more)
      s.draw(more.front, (u, m) => at(a + u, b + deep, h + m))
      s.draw(more.side, (u, m) => turned ? at(a, b + u, h + m) : at(a + wide, b + deep - u, h + m))
      s.draw(more.top, (u, m) => at(a + u, b + m, h + high), true)
      add(s.list, s.all)
      return o
    },
    /** A lying plate of any outline. top draws in x, y of the object. */
    lie(outline, h, high, more = {}) { const s = pull('z', outline, h, high, more); s.draw(more.top, (u, m) => at(u, m, h + high), true); add(s.list, s.all); return o },
    /** A standing plate of any outline in x, z; b is its back. front draws in x, z of the object. */
    stand(outline, b, deep, more = {}) { const s = pull('y', outline, b, deep, more); s.draw(more.front, (u, m) => at(u, b + deep, m)); add(s.list, s.all); return o },
    /** An outline in y, z pulled along x, for example a slope. */
    along(outline, a, wide, more = {}) { const s = pull('x', outline, a, wide, more); add(s.list, s.all); return o },
    /** An upright can. skin draws on its wall: u is the angle from the middle of what is seen, -60 to 60, v the height. */
    can(cx, cy, h, r, high, more = {}) {
      const s = pull('z', circle(cx, cy, r), h, high, more)
      s.draw(more.skin, (u, m) => { const g = (turned ? 135 : 45) - u; return at(cx + r * Math.cos(g * Math.PI / 180) * (turned ? 1 : 1), cy + r * Math.sin(g * Math.PI / 180), h + m) })
      s.draw(more.top, (u, m) => at(cx + u, cy + m, h + high), true)
      add(s.list, s.all)
      return o
    },
    /** A turned body: rings [height, radius] from the bottom to the top. lines: lines on a ball, from its middle; only what faces the viewer is drawn. */
    turn(cx, cy, given, more = {}) {
      const rings = more.exact ? given : round(given)
      const col = c(more.t), M = at(cx, cy, 0), ring = ([h, r], from = 0, to = 360, n = 40) => arc(0, 0, r * k, from, to, n).map(([a, b]) => project([M[0] + a, M[1] + b, M[2] + h * k]))
      const bands = rings.slice(1).map((b, i) => hull([...ring(rings[i]), ...ring(b)]))
      const list = [...bands.map((b) => poly([b], col[2], col.line, THIN * 2)), ...bands.map((b) => poly([b], col[2], col[2], .3))]
      rings.slice(1).forEach((b, i) => list.push(poly([[...ring(rings[i], -46, 14, 10), ...ring(b, -46, 14, 10).reverse()]], col[3], col[3], .5)))
      const end = rings.at(-1)
      if (end[1] > 1.5) list.push(poly([ring(end)], col[1], col.line))
      if (more.shine !== false && end[1] <= 1.5) list.push(poly([ring([end[0] - (more.shine ?? 3), Math.max(2, rings.at(-3)[1] * .55)])], col[1], 'none'))
      for (const l of more.lines ?? []) {
        const mid = (rings[0][0] + end[0]) / 2
        let run = []
        for (const p of [...l, null]) if (p && p[0] + p[1] + p[2] > 1) run.push(project([M[0] + p[0] * k, M[1] + p[1] * k, M[2] + (mid + p[2]) * k])); else { if (run.length > 1) list.push(stroke(run, col.line)); run = [] }
      }
      const wide = Math.max(...rings.map((r) => r[1])) * k
      add(list, [[M[0] - wide, M[1] - wide, M[2] + rings[0][0] * k], [M[0] + wide, M[1] + wide, M[2] + end[0] * k]])
      return o
    },
    ball(cx, cy, h, r, more = {}) { return o.turn(cx, cy, Array.from({length: 25}, (_, i) => { const a = (i / 24 - .5) * Math.PI; return [h + r * Math.sin(a), r * Math.cos(a)] }), {shine: r * .25, exact: true, ...more}) },
    /** A foot that holds a flat thing upright. */
    foot(a, b, wide, deep, high = 10, t = 'g') { return o.box(a, b, 0, wide, deep, high, {t, r: 4}) },
  }
  return o
}

/** Back to front. One thing is behind another if it ends before the other begins on some axis and nowhere the other way round. */
function sorted(items) {
  const behind = (a, b) => {
    let yes = false
    for (const i of [0, 1, 2]) { if (b.hi[i] <= a.lo[i] + EPS) return false; if (a.hi[i] <= b.lo[i] + EPS) yes = true }
    return yes
  }
  const flat = (s) => { const [a, b] = [s.lo, s.hi]; return [(a[0] - b[1]) * C, (b[0] - a[1]) * C, (a[0] + a[1]) * S - b[2], (b[0] + b[1]) * S - a[2]] }
  const see = items.map(flat), touch = (i, j) => see[i][0] < see[j][1] && see[j][0] < see[i][1] && see[i][2] < see[j][3] && see[j][2] < see[i][3]
  const before = items.map((b, j) => items.flatMap((a, i) => i !== j && touch(i, j) && behind(a, b) ? [i] : []))
  const done = new Set(), out = [], left = items.map((_, i) => i), deep = (i) => items[i].lo[0] + items[i].lo[1] + items[i].lo[2]
  while (left.length) {
    const free = left.filter((i) => before[i].every((j) => done.has(j))), i = free.length ? free[0] : [...left].sort((a, b) => deep(a) - deep(b))[0]
    left.splice(left.indexOf(i), 1); done.add(i); out.push(items[i])
  }
  return out
}

// ---------------------------------------------------------------- small things that several objects share

const codeRows = (f, u, w, wide, inks) => [[0, .34], [0, .62], [.1, .72], [.1, .86], [.2, .56], [.1, .66], [.1, .4], [0, .18]].forEach(([a, b], i) => f.line([[u + wide * a, w - i * 9.4], [u + wide * b, w - i * 9.4]], inks[i % inks.length], 3))
const face = (f, u, w, k, ink = 'line') => f.dot(u, w + 9 * k, 6.5 * k, ink).shape([...arc(u, w - 10 * k, 12 * k, 0, 180, 12)], ink, 'none')
const laptop = (o, x, y, k, screen, t = 'g') => {
  const n = (m) => m * k
  o.box(x, y + n(9), 0, n(156), n(100), n(8), {t, r: n(7), top: (f) => {
    f.rect(n(12), n(8), n(132), n(48), t === 'g' ? 'g2' : '2', 'none', n(3))
    for (let r = 0; r < 4; r++) for (let i = 0; i < 11; i++) if (r < 3 || i < 2 || i > 8) f.rect(n(14.5 + i * 11.8), n(10.5 + r * 11.2), n(9.4), n(8.8), 'panel', 'line', n(1.6))
    f.rect(n(14.5 + 23.6), n(10.5 + 33.6), n(80.2), n(8.8), 'panel', 'line', n(1.6)).rect(n(54), n(64), n(48), n(28), 'panel', 'line', n(3))
  }})
  o.box(x, y, 0, n(156), n(9), n(108), {t, front: (f) => { f.rect(n(7), n(15), n(142), n(86), 'panel', 'line', n(3)); screen(f, n) }})
}
const body = (o, x, y, z, k, t) => {
  o.turn(x, y, [[z, 17 * k], [z + 8 * k, 18.5 * k], [z + 46 * k, 21 * k], [z + 56 * k, 19.5 * k], [z + 63 * k, 14 * k], [z + 66 * k, 7 * k]], {t})
  o.ball(x, y, z + 82 * k, 14.5 * k, {t: t === 'g' ? 'paper' : 'g'})
}
const cloud = (x, z, k) => {
  const bumps = [[24, 24, 24], [62, 44, 36], [100, 34, 26], [122, 21, 21]], w = 143, top = []
  for (let i = 0; i <= 90; i++) { const at = w - i * w / 90; top.push([at, Math.max(...bumps.map(([a, b, r]) => Math.abs(at - a) <= r ? b + Math.sqrt(r * r - (at - a) ** 2) : 0))]) }
  return [...arc(24, 24, 24, 180, 270, 8), ...arc(122, 21, 21, 270, 360, 8), ...top.filter(([, h]) => h > 21)].map(([a, b]) => [x + a * k, z + b * k])
}
const gear = (cx, cz, r, teeth, deep) => Array.from({length: teeth}, (_, i) => { const s = 360 / teeth, a = i * s; return [...arc(cx, cz, r, a - s * .28, a + s * .28, 4), ...arc(cx, cz, r + deep, a + s * .28 + s * .08, a + s * .72 - s * .08, 4)] }).flat()
const holder = (o, w, y = 0, d = 34, t = 'g') => o.box(w * .16, y, 0, w * .68, d, 9, {t, r: 5})

// ---------------------------------------------------------------- the objects

/** Each object: size [width, depth, height], say (for the author who chooses), words (what names fit it, English and Russian), draw. */
const O = {
  door: {size: [100, 56, 152], say: 'a closed door with a frame, handle and step: entrance, login, access', words: /\b(log[- ]?in|sign[- ]?(in|on)\b|entry|entrance|door|access|o?auth(?!or)|authori[sz]|sso\b|oidc|saml|вход(?!ящ|н)|логин|двер|доступ|аутентиф|авториз)/i, draw(o) {
    o.box(0, 0, 0, 100, 56, 7, {t: 'g', r: 3}).box(22, 38, 7, 56, 14, 1.5, {t: 'g'})
    o.stand([[8, 7], [22, 7], [22, 132], [78, 132], [78, 7], [92, 7], [92, 146], [8, 146]], 8, 22, {t: 'g'})
    o.stand(rect(4, 146, 92, 6), 5, 28, {t: 'g'})
    o.stand(rect(22, 7, 56, 125), 10, 12, {front: (f) => { f.rect(29, 78, 42, 44, '1').rect(29, 18, 42, 44, '1'); f.line([[29, 100], [71, 100]]).line([[50, 78], [50, 122]]) }})
    o.stand(rect(68, 66, 6, 14, 2), 22, 2, {cap: 'panel'}).box(58, 24, 70, 15, 4, 4)
  }},
  gate: {size: [146, 104, 92], say: 'an entry gate with two wings and a badge reader: check at the entrance, guard, gateway', words: /\b(gate|gateway|guard|barrier|proxy|ingress|middleware|limit|throttl|шлюз|ворот|турникет|пропуск|прокси|лимит|огранич)/i, draw(o) {
    for (const x of [0, 120]) o.box(x, 0, 0, 26, 104, 84, {t: 'g', r: 7, front: (f) => { f.rect(6, 50, 14, 22, '1', 'line', 3); f.line([[13, 26], [13, 8]], 'g5', 2) }, side: (f) => f.rect(12, 12, 80, 52, 'g1', 'g5', 4), top: (f) => f.rect(6, 70, 14, 24, '1', 'line', 3)})
    o.box(6, 68, 84, 14, 26, 6, {r: 3, top: (f) => f.line([[3, 13], [11, 13]], 'line', 3)})
    o.stand([[26, 14], [66, 14], [58, 74], [26, 74]], 44, 6, {front: (f) => f.line([[34, 52], [42, 44], [34, 36]], 'line', 4)}).stand([[80, 14], [120, 14], [120, 74], [88, 74]], 44, 6, {front: (f) => f.line([[112, 52], [104, 44], [112, 36]], 'line', 4)})
  }},
  key: {size: [84, 40, 150], say: 'a large key on a stand: secret, credential, API key', words: /\b(keys?\b|secret|credential|password|passphrase|ключ|секрет|парол|уч[её]тн[а-я]+ данн)/i, draw(o) {
    holder(o, 84, 2, 36)
    o.stand([[35, 9], [49, 9], [49, 20], [70, 20], [70, 33], [58, 33], [58, 41], [66, 41], [66, 54], [49, 54], [49, 88], ...arc(42, 116, 32, -72, 252, 34), [35, 88]], 14, 12, {holes: [circle(42, 121, 14)], front: (f) => f.line(arc(42, 116, 24, 118, 242, 12), 'line').line([[42, 30], [42, 82]])})
  }},
  padlock: {size: [88, 40, 116], say: 'a closed padlock: lock, protection, encryption, exclusive access', words: /\b(lock|mutex|encrypt|crypt|tls\b|ssl\b|замок|замк|блокир|шифр|крипт)/i, draw(o) {
    o.stand([[14, 70], [14, 80], ...arc(44, 80, 30, 180, 0, 20), [74, 70], [61, 70], [61, 80], ...arc(44, 80, 17, 0, 180, 16), [27, 70]], 13, 14, {t: 'g'})
    o.box(0, 0, 0, 88, 40, 70, {r: 8, front: (f) => { f.rect(9, 9, 70, 52, '1', 'line', 5); f.shape([...arc(44, 40, 8.5, -60, 240, 20), [38, 18], [50, 18]], 'line', 'none') }})
  }},
  ticket: {size: [132, 34, 92], say: 'a ticket with a tear-off edge: token, permit, voucher, claim', words: /\b(tokens?|ticket|jwt|voucher|coupon|permit|grant|pass\b|booking|reserv|токен|билет|талон|купон|брон[ьи])/i, draw(o) {
    holder(o, 132, 0, 34)
    o.stand([...rect(0, 9, 132, 82, 7).slice(0, 7), ...arc(132, 50, 8, 270, 90, 10), ...rect(0, 9, 132, 82, 7).slice(7, 21), ...arc(0, 50, 8, 90, -90, 10), ...rect(0, 9, 132, 82, 7).slice(21)], 13, 7, {front: (f) => {
      f.rect(13, 20, 72, 60, 'panel', 'line', 4).line([[95, 14], [95, 86]], 'line', 2, {dash: '4 5'})
      f.dot(33, 59, 11, '2', 'line').check(33, 59, .62, 'line', 3); f.rows(50, 66, -11, [[0, 27, 'line'], [0, 18]]); f.rows(21, 40, -9, [[0, 54], [0, 40]])
      ;[0, 5, 9, 16, 20, 27, 31, 36].forEach((z, i) => f.line([[104, 32 + z], [120, 32 + z]], 'line', i % 3 ? 1.5 : 3))
    }})
  }},
  badge: {size: [84, 50, 156], say: 'a badge with a photo hanging on a strap: identity, visitor, role', words: /\b(badge|role|member|identit|бейдж|рол[ьие]|участник|личност|идентифи)/i, draw(o) {
    o.box(8, 0, 0, 68, 50, 9, {t: 'g', r: 6}).box(38, 6, 9, 8, 8, 138, {t: 'g'}).box(38, 14, 139, 8, 17, 8, {t: 'g'})
    o.stand([[36, 139], [48, 139], [46, 119], [38, 119]], 22, 4)
    o.stand(rect(3, 16, 78, 106, 8), 21, 6, {holes: [rect(32, 110, 20, 6, 3)], front: (f) => { f.rect(10, 24, 64, 80, 'panel', 'line', 4).rect(24, 56, 36, 40, '1', 'line', 3); face(f, 42, 70, .95); f.rows(18, 45, -10, [[0, 48, 'line'], [8, 40]]) }})
  }},
  idcard: {size: [136, 34, 98], say: 'an identity card with photo and data: user, account, profile, customer', words: /\b(user|account|profile|session|пользоват|уч[её]тн|аккаунт|профил|сесси)/i, draw(o) {
    holder(o, 136, 0, 34)
    o.stand(rect(0, 9, 136, 88, 8), 13, 7, {front: (f) => { f.rect(0, 80, 136, 8, 'line', 'none').rect(12, 24, 42, 48, 'panel', 'line', 4); face(f, 33, 42, 1.15); f.rows(66, 68, -13, [[0, 54, 'line'], [0, 38], [0, 48], [0, 28]]) }})
  }},
  document: {size: [98, 40, 128], say: 'a sheet with a folded corner and a seal: contract, record, request, policy', words: /\b(document(?!ation)|record|contract|request|report|specif|schema|scheme|text|logs?\b|audit|документ(?!ац)|запис|договор|контракт|запрос|отч[её]т|специф|схем|текст|журнал|лог[иа]?\b|аудит)/i, draw(o) {
    holder(o, 98, 0, 40)
    o.stand([[18, 9], [98, 9], [98, 128], [18, 128]], 10, 3, {t: 'paper'})
    o.stand([[2, 9], [82, 9], [82, 98], [62, 118], [2, 118]], 21, 4, {cap: 'panel', front: (f) => { f.shape([[62, 118], [62, 98], [82, 98]], '2').rows(13, 101, -13, [[0, 38, 'line'], [0, 40], [0, 58], [0, 50], [0, 58]]); f.dot(62, 28, 11, '2', 'line').check(62, 28, .6, 'line', 3); f.line([[13, 26], [40, 26]], 'line') }})
  }},
  envelope: {size: [128, 34, 92], say: 'a sealed envelope: message, mail, event, notification', words: /\b(message|mail|event|letter|newsletter|сообщ|почт|событ|письм|рассыл)/i, draw(o) {
    holder(o, 128, 0, 34)
    o.stand(rect(0, 9, 128, 82, 5), 13, 8, {front: (f) => { f.line([[3, 12], [50, 52]]).line([[125, 12], [78, 52]]); f.shape([[2, 89], [126, 89], [70, 42], [58, 42]], '1').dot(64, 46, 11, 'panel', 'line').dot(64, 46, 4.5) }})
  }},
  database: {size: [104, 104, 120], say: 'a stack of round disks: database, storage, saved data', words: /\b(data|replic|реплик|db\b|storage|store|sql|postgres|mysql|mongo|redis|cache|table|данн|баз[аыу]?\b|бд\b|хранил|хранен|кеш|кэш|таблиц)/i, draw(o) {
    for (let i = 0; i < 3; i++) { if (i) o.can(52, 52, i * 40 - 6, 46, 6, {t: 'g'}); o.can(52, 52, i * 40, 52, 34, {skin: (f) => { for (const u of [-44, -36, -28]) f.line([[u, 17], [u + 4, 17]], 'line', 4); f.line([[8, 17], [48, 17]], 'panel', 4) }, top: i === 2 ? (f) => f.dot(0, 0, 38, '1', 'line') : null}) }
  }},
  server: {size: [88, 76, 158], say: 'a server cabinet with units and lamps: server, service, host, cluster', words: /\b(server|service|backend|host|node|instance|cluster|сервер|сервис|служб|бэкенд|бекенд|узел|узл|нод[аы]\b|кластер|хост|экземпляр)/i, draw(o) {
    for (const [x, y] of [[4, 4], [76, 4], [4, 64], [76, 64]]) o.box(x, y, 0, 8, 8, 6, {t: 'g'})
    o.box(0, 0, 6, 88, 76, 152, {r: 3, front: (f) => { for (let i = 0; i < 5; i++) { const z = 9 + i * 28; f.rect(7, z, 74, 23, 'panel', 'line', 2).dot(16, z + 11.5, 3.6, i === 3 ? 'panel' : 'line', 'line'); for (let n = 0; n < 6; n++) f.line([[40 + n * 6.5, z + 6], [40 + n * 6.5, z + 17]]); f.line([[24, z + 11.5], [32, z + 11.5]], 'line', 3) } }, side: (f) => { for (let i = 0; i < 9; i++) f.line([[16, 96 + i * 5], [60, 96 + i * 5]]) }, top: (f) => { for (let i = 0; i < 6; i++) f.line([[22 + i * 9, 20], [22 + i * 9, 56]]) }})
  }},
  laptop: {size: [156, 109, 108], say: 'a laptop with code on the screen: development, client program, editor', words: /\b(laptop|computer|develop|editor|ide\b|cli\b|terminal|apps?\b|application|ноутбук|компьютер|разработ|редактор|приложен|терминал)/i, draw(o) {
    laptop(o, 0, 0, 1, (f, n) => codeRows(f, n(16), n(90), n(126), ['line', 'g5', 'line', 'g5', 'g5', 'line', 'g5', 'line']), o.tone)
  }},
  browser: {size: [150, 36, 124], say: 'a browser window with address line and page: website, interface, page', words: /\b(browser|web\b|site|website|page|front|ui\b|interface|forms?\b|console|браузер|сайт|страниц|фронт|интерфейс|экран|форм[аы]\b|консол|админк)/i, draw(o) {
    holder(o, 150, 0, 36)
    o.stand(rect(0, 9, 150, 114, 7), 13, 8, {front: (f) => {
      f.rect(5, 14, 140, 84, 'panel', 'line', 3); for (const x of [13, 23, 33]) f.dot(x, 111, 3, 'panel', 'line'); f.rect(44, 105, 98, 12, 'panel', 'line', 6).line([[52, 111], [90, 111]], 'g5', 2.5)
      f.rect(14, 46, 54, 43, '1', 'line', 3).shape([[17, 49], [36, 74], [46, 61], [52, 68], [65, 49]], '2', 'line').dot(56, 79, 4.5, 'panel', 'line')
      f.rows(79, 84, -12, [[0, 54, 'line'], [0, 44], [0, 54], [0, 32]]); f.rect(79, 22, 42, 15, 'line', 'none', 4).line([[90, 29.5], [110, 29.5]], 'panel', 3).rows(14, 34, -11, [[0, 52], [0, 38]])
    }})
  }},
  phone: {size: [70, 40, 140], say: 'a phone with an app: mobile client, second factor, notification on the phone', words: /\b(phone|mobile|ios\b|android|sms|otp|2fa|mfa|телефон|мобильн|смс)/i, draw(o) {
    o.box(8, 0, 0, 54, 40, 9, {t: 'g', r: 6})
    o.stand(rect(0, 9, 70, 130, 11), 14, 9, {front: (f) => { f.rect(5, 15, 60, 118, 'panel', 'line', 7).rect(25, 124, 20, 5, 'line', 'none', 2.5); f.rect(12, 72, 46, 42, '1', 'line', 4).dot(35, 93, 12, 'panel', 'line').check(35, 93, .65, 'line', 3); f.rows(12, 60, -10, [[0, 46, 'line'], [0, 34]]); f.rect(12, 25, 46, 14, 'line', 'none', 5).line([[25, 32], [45, 32]], 'panel', 3) }})
  }},
  parcel: {size: [100, 88, 74], say: 'a taped box with a label: order, delivery, package, build', words: /\b(parcel|package|product(?!ion)|goods|bundle|artifact|order|посылк|пакет|товар|заказ(?!чик)|продукт|артефакт)/i, draw(o) {
    o.box(0, 0, 0, 100, 88, 74, {front: (f) => { f.rect(41, 0, 18, 74, 'panel').rect(66, 9, 27, 24, 'panel'); [0, 4, 7, 12, 15, 19].forEach((x, i) => f.line([[70 + x, 21], [70 + x, 29]], 'line', i % 2 ? 1.5 : 2.5)); f.line([[70, 14.5], [86, 14.5]], 'g5', 2.5) ; f.line([[11, 14], [11, 30]], 'line', 2.5).line([[6, 24], [11, 30], [16, 24]], 'line', 2.5).line([[24, 14], [24, 30]], 'line', 2.5).line([[19, 24], [24, 30], [29, 24]], 'line', 2.5) }, side: (f) => f.line([[0, 58], [88, 58]]), top: (f) => f.rect(41, 0, 18, 88, 'panel').line([[0, 44], [41, 44]]).line([[59, 44], [100, 44]])})
  }},
  conveyor: {size: [200, 84, 92], say: 'a belt with a box on it: pipeline, process, automation, stream', words: /\b(conveyor|pipeline|process(?!or)|stream|flow|workflow|ci\b|job|worker|build|batch|конвейер|процесс(?!ор)|поток|пайплайн|обработк|воркер|сборк)/i, draw(o) {
    for (const x of [28, 154]) o.box(x, 10, 0, 14, 64, 26, {t: 'g'})
    o.stand([...arc(188, 38, 12, -90, 90, 12), ...arc(12, 38, 12, 90, 270, 12)], 0, 84, {front: (f) => { for (let i = 0; i < 8; i++) f.dot(14 + i * 24.5, 38, 6, 'panel', 'line').dot(14 + i * 24.5, 38, 1.8) }})
    O.parcel.draw(part(o, 76, 18, 50, .52))
  }},
  till: {size: [124, 118, 104], say: 'a cash register with keys, display and receipt: payment, checkout, price', words: /\b(till\b|pay|checkout|cash|billing|purchase|sales?\b|касс|оплат|плат[её]ж|биллинг|покупк|расч[её]т|продаж)/i, draw(o) {
    o.box(0, 0, 0, 124, 118, 30, {r: 4, front: (f) => f.rect(9, 6, 106, 18, '1', 'line', 2).rect(47, 12, 30, 6, 'panel', 'line', 3)})
    o.box(4, 4, 30, 116, 34, 34, {r: 3, front: (f) => f.rect(10, 9, 50, 16, 'panel', 'line', 2)})
    o.box(50, 14, 64, 12, 12, 8, {t: 'g'}).box(14, 10, 72, 84, 18, 32, {r: 3, front: (f) => f.rect(6, 6, 72, 20, 'panel', 'line', 2).line([[42, 16], [70, 16]], 'line', 4).line([[13, 16], [25, 16]], 'g5', 3)})
    for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) o.box(12 + i * 18, 46 + r * 22, 30, 14, 17, 6, {t: r === 2 && i === 3 ? undefined : 'g', r: 2})
    o.box(88, 48, 30, 28, 56, 10, {r: 3, top: (f) => f.rect(5, 6, 18, 5, 'line', 'none')}).box(94, 56, 40, 16, 3, 40, {t: 'paper', front: (f) => f.rows(3, 33, -7, [[0, 10], [0, 7], [0, 10], [0, 5]], 2)})
  }},
  shelf: {size: [152, 50, 158], say: 'a shelf with books and boxes: catalogue, stock, library, registry', words: /\b(shelf|stock|catalog|librar|registr|inventor|warehouse|repositor|склад|полк|каталог|библиотек|реестр|остат|запас|репозитор)/i, draw(o) {
    o.box(0, 0, 0, 152, 5, 158, {t: 'g'}).box(0, 5, 0, 6, 45, 152, {t: 'g'}).box(146, 5, 0, 6, 45, 152, {t: 'g'}).box(0, 5, 152, 152, 45, 6, {t: 'g'})
    for (const z of [0, 50, 101]) o.box(6, 5, z, 140, 43, 6, {t: 'g'})
    const row = (z, list) => { let x = 11; for (const [w, h, on] of list) { if (h) o.box(x, 12, z, w, 30, h, {t: on ? undefined : 'g', front: (f) => f.line([[4, h - 8], [w - 4, h - 8]]).line([[4, 7], [w - 4, 7]])}); x += w + 2 } }
    row(107, [[14, 38], [18, 34, 1], [12, 40], [18, 36], [14, 32, 1], [16, 38], [20, 36]])
    o.box(16, 10, 56, 50, 34, 30, {front: (f) => f.rect(17, 8, 16, 10, 'panel')}).box(80, 10, 56, 56, 34, 34, {t: 'g', front: (f) => f.rect(20, 11, 16, 10, 'panel')})
    row(6, [[16, 38, 1], [12, 34], [18, 38], [14, 36], [20, 32, 1], [12, 38], [18, 34]])
  }},
  clock: {size: [108, 44, 122], say: 'a round table clock: time, expiry, schedule, waiting', words: /\b(clock|time|timer|timeout|expir|schedul|cron|ttl|delay|deadline|retr(y|ies)|врем|таймер|таймаут|срок|расписан|планировщ|задержк|ожидан|повтор|час[ыа]\b)/i, draw(o) {
    o.box(22, 0, 0, 64, 44, 10, {t: 'g', r: 6})
    o.stand(circle(54, 64, 54, 48), 10, 22, {front: (f) => { f.dot(54, 64, 45, 'panel', 'line'); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, r = i % 3 ? 37 : 33; f.line([[54 + r * Math.sin(a), 64 + r * Math.cos(a)], [54 + 40 * Math.sin(a), 64 + 40 * Math.cos(a)]], i % 3 ? 'g5' : 'line', i % 3 ? 2 : 3) } f.line([[54, 64], [54, 90]], 'line', 4).line([[54, 64], [73, 54]], 'line', 4).dot(54, 64, 4.5) }})
    o.box(47, 14, 117.5, 14, 14, 5, {r: 3})
  }},
  shield: {size: [104, 40, 130], say: 'a shield with a check mark: security, protection, guarantee', words: /\b(shield|secur|protect|safety|trust|defen|guarant|polic|permission|rights?\b|firewall|безопас|защит|довер|гаранти|полити|прав[ао]\b|разреш)/i, draw(o) {
    holder(o, 104, 0, 40)
    const s = (k, m = 0) => { const q = [[52, 9], ...Array.from({length: 9}, (_, i) => { const t = (i + 1) / 9; return [52 + 48 * Math.sin(t * Math.PI / 2), 9 + 62 * (1 - Math.cos(t * Math.PI / 2)) + t * 6] }), [100, 114], [76, 117], [52, 129], [28, 117], [4, 114], ...Array.from({length: 9}, (_, i) => { const t = 1 - i / 9; return [52 - 48 * Math.sin(t * Math.PI / 2), 9 + 62 * (1 - Math.cos(t * Math.PI / 2)) + t * 6] })]; return q.map(([a, b]) => [52 + (a - 52) * k, 72 + (b - 72) * k]) }
    o.stand(s(1), 13, 14, {front: (f) => f.shape(s(.8), '1').check(52, 72, 2.1, 'line', 7)})
  }},
  queue: {size: [112, 150, 82], say: 'letters standing in line in a tray: queue, waiting messages, backlog', words: /\b(queue|kafka|rabbit|topic|partition|backlog|broker|buffer|очеред|брокер|топик|партиц|буфер)/i, draw(o) {
    o.box(0, 0, 0, 112, 150, 8, {t: 'g', r: 5}).box(3, 6, 8, 4, 138, 22, {t: 'g'}).box(105, 6, 8, 4, 138, 22, {t: 'g'})
    for (let i = 0; i < 5; i++) o.stand(rect(9, 8, 94, 64, 3), 10 + i * 27, 6, {t: i === 4 ? undefined : i % 2 ? undefined : 'g', front: (f) => { f.shape([[11, 70], [101, 70], [61, 38], [51, 38]], i === 4 ? 'panel' : '1').line([[11, 10], [44, 42]]).line([[101, 10], [68, 42]]) }})
  }},
  gear: {size: [128, 40, 122], say: 'two gears on a stand: settings, engine, mechanism, configuration', words: /\b(gear|config|setting|engine|mechanism|runtime|core\b|kernel|option|logic|system|param|настро|конфиг|движ|механизм|ядр|парамет|логик|систем)/i, draw(o) {
    o.box(10, 0, 0, 108, 40, 10, {t: 'g', r: 6})
    o.stand(gear(92, 40, 21, 8, 8), 14, 12, {t: 'g', holes: [circle(92, 40, 8)]})
    o.stand(gear(45, 69, 36, 10, 10), 12, 16, {holes: [circle(45, 69, 13)], front: (f) => f.line(circle(45, 69, 24, 40).concat([[69, 69]]))})
  }},
  cloud: {size: [146, 48, 128], say: 'a cloud on a mast: cloud provider, network, outside service', words: /\b(cloud|aws|azure|gcp|saas|external|provider|облак|внешн|провайдер)/i, draw(o) {
    o.box(45, 4, 0, 56, 40, 9, {t: 'g', r: 6}).can(73, 24, 9, 4, 37, {t: 'g'})
    o.stand(cloud(1, 46, 1), 8, 32, {front: (f) => f.line(arc(63, 90, 25, 160, 100, 10)).line(arc(25, 70, 14, 200, 130, 8))})
  }},
  person: {size: [160, 104, 128], say: 'a person working at a desk with a laptop: user at work, operator, developer', words: /\b(person|people|human|operator|admin|employee|staff|team|manager|agent|человек|люд|сотрудник|работник|оператор|админ|команд|менеджер|агент)/i, draw(o) {
    o.box(50, 0, 0, 60, 6, 74, {t: 'g', r: 2})
    body(o, 80, 31, 20, .98)
    for (const x of [4, 148]) for (const y of [56, 94]) o.box(x, y, 0, 8, 6, 56, {t: 'g'})
    o.box(0, 52, 56, 160, 52, 6, {t: 'g', r: 3})
    o.box(48, 62, 62, 64, 30, 3, {t: 'g', r: 2}).box(48, 92, 62, 64, 4, 38, {t: 'g', r: 1, front: (f) => f.dot(32, 20, 5, 'panel', 'line')})
    o.can(132, 82, 62, 8, 15, {top: (f) => f.dot(0, 0, 5, 'panel', 'line')}).box(10, 64, 62, 24, 30, 2, {t: 'paper', top: (f) => f.rows(5, 8, 7, [[0, 14], [0, 10], [0, 14]], 2)})
  }},
  visitor: {size: [64, 62, 112], say: 'a standing person who holds out a pass: visitor, caller, buyer', words: /\b(client|customer|caller|buyer|guest|visitor|reader|consumer|subscriber|клиент|покупател|заказчик|гост|читател|потребител|посетител|подписчик|вызыва)/i, draw(o) {
    o.can(32, 24, 0, 24, 4, {t: 'g'})
    body(o, 32, 24, 4, 1)
    o.stand(rect(16, 34, 32, 22, 3), 50, 4, {t: 'paper', front: (f) => f.rows(21, 50, -6, [[0, 12, 'line'], [0, 20]], 2.5)})
  }},
  toolbox: {size: [140, 72, 122], say: 'an open toolbox with hammer, wrench and screwdriver: tools, utilities, practice', words: /\b(tool|util|helper|practice|kit\b|command|инструмент|утилит|практик)/i, draw(o) {
    o.box(0, 0, 0, 140, 72, 6).box(0, 0, 6, 140, 5, 38).box(0, 5, 6, 5, 62, 38).box(135, 5, 6, 5, 62, 38)
    o.box(6, 34, 6, 6, 9, 62, {t: 'g'}).box(127, 34, 6, 6, 9, 62, {t: 'g'}).box(4, 32, 68, 132, 13, 9, {r: 4})
    o.box(30, 14, 6, 9, 9, 90, {t: 'g'}).box(12, 10, 96, 46, 17, 18, {t: 'g', r: 3})
    o.stand([[86, 8], [97, 8], [97, 86], ...arc(91.5, 104, 18, -65, 58, 8), [97, 104], [86, 104], ...arc(91.5, 104, 18, 122, 245, 8), [86, 86]], 14, 6, {t: 'g'})
    o.can(66, 54, 6, 3, 50, {t: 'g'}).can(66, 54, 56, 8, 32, {top: (f) => f.dot(0, 0, 4, '1', 'line')})
    o.box(0, 67, 6, 140, 5, 38, {front: (f) => { f.rect(52, 9, 36, 20, 'panel', 'line', 3).line([[60, 19], [80, 19]], 'line', 3); for (const x of [22, 118]) f.dot(x, 19, 3.5, 'panel', 'line') }})
  }},
  checklist: {size: [98, 40, 142], say: 'a clipboard with ticked boxes: plan, order list, test, steps', words: /\b(check(?!out|point)|transaction|транзакц|task|test|plans?\b|list|todo|step|rule|valid|quality|зада[чн]|тест|план[ыа]?\b|спис|шаг|правил|провер|валид|качеств)/i, draw(o) {
    holder(o, 98, 0, 40)
    o.stand(rect(0, 9, 98, 124, 7), 12, 8, {front: (f) => { f.rect(8, 17, 82, 104, 'panel', 'line', 2); for (let i = 0; i < 3; i++) { const z = 85 - i * 29; f.rect(16, z, 17, 17, '1', 'line', 3); if (i < 2) f.check(24.5, z + 9, .72, 'line', 3.5); f.rows(42, z + 13, -9, [[0, 40, 'line'], [0, 28]]) } }})
    o.stand([[30, 122], [68, 122], [68, 134], [58, 134], ...arc(49, 134, 8, 0, 180, 10), [30, 134]], 20, 7, {t: 'g'})
  }},
  warning: {size: [122, 40, 116], say: 'a triangular warning sign: failure, risk, error, limit', words: /\b(warn|error|fail|exception|risk|danger|incident|ошибк|сбо[йи]|отказ|исключ|риск|опасн|инцидент|авари|предупрежд)/i, draw(o) {
    holder(o, 122, 0, 40)
    const s = (m) => soft([[0 + m * 1.75, 9 + m], [122 - m * 1.75, 9 + m], [61, 116 - m * 2]], 14 - m * .5)
    o.stand(s(0), 14, 10, {front: (f) => f.shape(s(8), 'panel').line([[61, 76], [61, 49]], 'line', 8).dot(61, 33, 5)})
  }},
  link: {size: [156, 36, 84], say: 'a chain torn in the middle: broken connection, missing reference', words: /\b(broken|disconnect|unlink|orphan|outage|разрыв|обрыв|потер|недоступ)/i, draw(o) {
    holder(o, 156, 0, 36)
    const half = (c, d) => [[c + 34 * d, 69], ...arc(c, 46, 23, 90, 270, 18).map(([x, z]) => [c + (x - c) * d, z]), [c + 28 * d, 23], [c + 34 * d, 29], [c + 30 * d, 34], ...arc(c, 46, 12, 270, 90, 14).map(([x, z]) => [c + (x - c) * d, z]), [c + 35 * d, 58], [c + 29 * d, 63]]
    o.stand(half(24, 1), 12, 12).stand(half(132, -1), 12, 12)
    o.stand([[66, 62], [71, 60], [74, 78], [69, 80]], 16, 4, {t: 'bad'}).stand([[90, 62], [85, 60], [82, 78], [87, 80]], 16, 4, {t: 'bad'}).stand([[66, 32], [71, 34], [74, 16], [69, 14]], 16, 4, {t: 'bad'}).stand([[90, 32], [85, 34], [82, 16], [87, 14]], 16, 4, {t: 'bad'})
  }},
  chain: {size: [150, 36, 70], say: 'a closed chain of three links: connection, relation, federation', words: /\b(link|chain|connect(?!or)|relation|integrat|federat|связ|цеп|соедин|ссылк|интеграц|федерац)/i, draw(o) {
    holder(o, 150, 0, 36)
    const ring = (x) => [[...arc(x + 39, 40, 22, -90, 90, 14), ...arc(x + 22, 40, 22, 90, 270, 14)], [...arc(x + 39, 40, 11, -90, 90, 12), ...arc(x + 22, 40, 11, 90, 270, 12)]]
    for (const x of [0, 89]) { const [a, b] = ring(x); o.stand(a, 13, 10, {holes: [b]}) }
    o.box(52, 12, 35, 46, 12, 10, {t: 'g', r: 5})
  }},
  plug: {size: [168, 44, 66], say: 'a plug pulled out of its socket: adapter, connector, plugin, outage', words: /\b(plug|adapter|connector|socket|driver|ports?\b|вилк|плагин|адаптер|коннектор|розетк|подключ|драйвер|порт[ыа]?\b)/i, draw(o) {
    o.box(118, 0, 0, 50, 44, 66, {r: 5, front: (f) => f.dot(25, 33, 13, 'panel', 'line').dot(20, 33, 2.5).dot(30, 33, 2.5)})
    o.box(0, 18, 28, 26, 8, 8, {t: 'g'}).box(26, 8, 14, 44, 28, 36, {r: 7, front: (f) => { for (const x of [14, 22, 30]) f.line([[x, 10], [x, 26]]) }}).box(70, 13, 24, 22, 5, 5, {t: 'g'}).box(70, 27, 24, 22, 5, 5, {t: 'g'}).box(34, 12, 0, 26, 20, 14, {t: 'g'})
  }},
  safe: {size: [116, 96, 124], say: 'a steel safe with a wheel: vault, secret store, backup', words: /\b(vault|safe\b|backup|snapshot|deposit|archive|сейф|бэкап|резерв|архив|снимок|снапшот)/i, draw(o) {
    for (const [x, y] of [[8, 8], [94, 8], [8, 74], [94, 74]]) o.box(x, y, 0, 14, 14, 8, {t: 'g'})
    o.box(0, 0, 8, 116, 92, 116, {r: 6, front: (f) => { f.rect(11, 11, 94, 94, '1', 'line', 4).rect(18, 18, 80, 80, '2', 'line', 3); for (const z of [26, 74]) f.rect(4, z, 10, 16, 'panel', 'line', 2); f.dot(50, 58, 22, 'panel', 'line'); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; f.line([[50 + 17 * Math.cos(a), 58 + 17 * Math.sin(a)], [50 + 20 * Math.cos(a), 58 + 20 * Math.sin(a)]]) } }})
    o.stand(circle(50, 66, 9), 92, 4).box(82, 92, 50, 6, 4, 32, {t: 'g', r: 2})
  }},
  cabinet: {size: [100, 112, 142], say: 'a filing cabinet with one drawer open: index, records, groups, namespace', words: /\b(cabinet|index|group|namespace|director(y|ies)|collection|categor|partition|shard|картотек|индекс|групп|пространств|коллекц|категор|раздел|шард|партиц)/i, draw(o) {
    const front = (f) => f.rect(7, 6, 86, 32, '1', 'line', 2).rect(34, 22, 32, 10, 'panel', 'line', 1).rect(40, 11, 20, 5, 'panel', 'line', 2)
    o.box(0, 0, 0, 100, 72, 6, {t: 'g'}).box(0, 0, 6, 100, 72, 44, {front}).box(0, 0, 50, 100, 72, 46, {cap: 'g3'}).box(0, 0, 96, 100, 72, 46, {front})
    o.box(8, 72, 54, 84, 32, 3, {t: 'g'}).box(8, 72, 57, 3, 32, 22, {t: 'g'}).box(89, 72, 57, 3, 32, 22, {t: 'g'})
    for (let i = 0; i < 4; i++) o.stand([[14, 57], [86, 57], [86, 82], [30 + i * 16, 82], [28 + i * 16, 89], [16 + i * 16, 89], [14 + i * 16, 82], [14, 82]].filter((p, j) => j !== 7 || i), 75 + i * 7, 2, {t: i === 2 ? undefined : 'paper'})
    o.box(3, 104, 51, 94, 8, 42, {front: (f) => f.rect(31, 24, 32, 10, 'panel', 'line', 1).rect(37, 11, 20, 6, 'panel', 'line', 2)})
  }},
  building: {size: [128, 92, 158], say: 'an office house with its own entrance: organisation, tenant, realm, company', words: /\b(building|realm|tenant|organi[sz]ation|company|domain|workspace|environment|office|department|реалм|здани|организац|компани|домен|тенант|офис|окружен|област|отдел\b)/i, draw(o) {
    const win = (f, x, z, on) => f.rect(x, z, 13, 15, on ? '3' : 'panel', 'line')
    o.box(0, 0, 0, 84, 84, 146, {front: (f) => { for (let r = 0; r < 5; r++) for (let i = 0; i < 4; i++) if (r || i < 1 || i > 2) win(f, 8 + i * 18.4, 9 + r * 27, (r * 3 + i) % 5 === 1); f.rect(27, 0, 30, 25, 'panel', 'line').line([[42, 0], [42, 25]]) }, side: (f) => { for (let r = 0; r < 5; r++) for (let i = 0; i < 4; i++) win(f, 8 + i * 18.4, 9 + r * 27, (r + i * 2) % 7 === 3) }})
    o.box(24, 84, 26, 36, 8, 4, {t: 'g'}).box(6, 6, 146, 72, 72, 4, {t: 'g'}).box(16, 18, 150, 24, 24, 8, {t: 'g'})
    o.box(84, 16, 0, 44, 68, 66, {t: 'g', front: (f) => { for (let r = 0; r < 2; r++) for (let i = 0; i < 2; i++) f.rect(7 + i * 18, 10 + r * 27, 13, 15, 'panel') }, side: (f) => { for (let r = 0; r < 2; r++) for (let i = 0; i < 3; i++) f.rect(8 + i * 20, 10 + r * 27, 13, 15, 'panel') }, top: (f) => f.rect(5, 5, 34, 58, 'g1')})
  }},
  bell: {size: [100, 100, 82], say: 'a service bell: alert, subscription, call for attention', words: /\b(bell|alarm|alert|subscri|trigger|signal|notif|remind|колокол|звон|подписк|тригг|сигнал|оповещ|уведом|напомин)/i, draw(o) {
    o.can(50, 50, 0, 50, 8, {t: 'g'}).turn(50, 50, [[8, 42], [14, 42], [28, 39.5], [40, 34], [50, 25], [56, 15], [58, 7]]).can(50, 50, 58, 4, 8, {t: 'g'}).can(50, 50, 66, 11, 8)
  }},
  book: {size: [120, 92, 92], say: 'a pile of books: documentation, rules, knowledge, guide', words: /\b(book|docs?\b|documentation|guide|manual|knowledge|glossar|dictionar|wiki|книг|документац|руководств|знани|справочн|словар|понят)/i, draw(o) {
    const one = (x, y, z, w, d, h, t) => o.box(x, y, z, w, d, 4, {t}).box(x + 5, y + 2, z + 4, w - 9, d - 6, h - 8, {t: 'paper', front: (f) => { for (let i = 1; i * 4.5 < h - 8; i++) f.line([[0, i * 4.5], [w - 9, i * 4.5]], 'g4', 1.2) }, side: (f) => { for (let i = 1; i * 4.5 < h - 8; i++) f.line([[0, i * 4.5], [d - 6, i * 4.5]], 'g4', 1.2) }}).box(x, y, z + 4, 5, d, h - 8, {t}).box(x, y, z + h - 4, w, d, 4, {t, top: z > 50 ? (f) => f.rect(20, 14, w - 38, d - 30, 'panel', 'line', 2).rows(32, 30, 12, [[0, w - 66, 'line'], [0, w - 80]]) : null})
    one(0, 0, 0, 120, 92, 30, 'g'); one(6, 4, 30, 108, 82, 28); one(2, 8, 58, 104, 76, 26, 'g')
  }},
  bankcard: {size: [136, 34, 96], say: 'a bank card with a chip: card payment, charge, refund', words: /\b(cards?\b|charge|refund|stripe|visa|bank|wallet|карт[аы]?\b|карточк|возврат|банк|списани|кошел)/i, draw(o) {
    holder(o, 136, 0, 34)
    o.stand(rect(0, 9, 136, 86, 9), 13, 6, {front: (f) => { f.line([[14, 80], [52, 80]], 'line', 5); f.rect(13, 45, 24, 19, 'panel', 'line', 3).line([[13, 54.5], [37, 54.5]]).line([[25, 45], [25, 64]]); for (const q of [6, 11, 16]) f.line(arc(44, 54.5, q, -38, 38, 6), 'line', 2); for (let i = 0; i < 4; i++) f.line([[14 + i * 28, 32], [32 + i * 28, 32]], 'line', 4); f.line([[14, 20], [58, 20]], 'line', 3); f.dot(105, 77, 9, 'panel', 'line').dot(117, 77, 9, '3', 'line') }})
  }},
  coins: {size: [112, 96, 84], say: 'piles of coins: cost, balance, budget, quota', words: /\b(coin|cost|balances?\b|budget|quota|credit|price|pricing|money|currenc|discount|tax|fees?\b|монет|стоимост|баланс[аы]?\b|бюджет|квот|кредит|цен[аы]?\b|деньг|валют|скидк|налог|комисс|тариф)/i, draw(o) {
    const pile = (x, y, n, t) => { for (let i = 0; i < n; i++) o.can(x + (i % 3 - 1) * .8, y, i * 9, 25, 9, {t, top: i === n - 1 ? (f) => f.dot(0, 0, 18, '1', 'line').line([[0, -9], [0, 9]], 'line', 4) : null}) }
    pile(28, 27, 9); pile(84, 27, 6, 'g'); pile(56, 69, 3)
  }},
  calendar: {size: [118, 48, 118], say: 'a desk calendar with a marked day: date, plan, release, period', words: /\b(calendar|dates?\b|days?\b|period|release|календар|дат[аы]\b|ден[ьн]|период|релиз|дедлайн)/i, draw(o) {
    o.box(4, 0, 0, 110, 48, 8, {t: 'g', r: 4})
    o.stand(rect(0, 8, 118, 100, 5), 18, 12, {front: (f) => { f.rect(0, 84, 118, 16, '3', 'line', 0).rect(7, 14, 104, 64, 'panel', 'line', 2); for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) { const on = r === 1 && i === 3; f.rect(12 + i * 16.2, 61 - r * 14.6, 11.5, 10, on ? 'line' : '1', on ? 'line' : 'g5', 2) } }})
    for (const x of [24, 86]) o.box(x, 22, 100, 7, 11, 16, {t: 'g', r: 2})
  }},
  folder: {size: [128, 46, 104], say: 'a folder with papers: files, project, module, source', words: /\b(folder|file|project|module|source|component|папк|файл|проект|модул|исходн|компонент)/i, draw(o) {
    holder(o, 128, 0, 46)
    o.stand([[2, 9], [126, 9], [126, 92], [56, 92], [50, 103], [8, 103], [2, 97]], 8, 5)
    o.stand(rect(12, 9, 104, 88), 17, 2, {t: 'paper', front: (f) => f.rows(22, 90, -7, [[0, 50, 'line']])})
    o.stand(rect(8, 9, 110, 80), 23, 2, {t: 'paper'})
    o.stand(rect(0, 9, 128, 68, 5), 29, 6, {front: (f) => f.rect(12, 20, 46, 24, 'panel', 'line', 3).rows(19, 36, -8, [[0, 32, 'line'], [0, 20]])})
  }},
  bulb: {size: [84, 84, 142], say: 'a lamp bulb on a socket: idea, principle, insight', words: /\b(idea|concept|principle|insight|hint|иде[яи]|концеп|принцип|подсказ|мысл)/i, draw(o) {
    o.box(6, 6, 0, 72, 72, 12, {t: 'g', r: 10}); for (let i = 0; i < 3; i++) o.can(42, 42, 12 + i * 8, 17, 8, {t: 'g'})
    o.turn(42, 42, [[36, 17], [46, 19], [58, 28], [70, 35], [84, 38], [98, 36], [110, 29], [118, 20], [123, 10], [125, 1]], {shine: 10})
  }},
  magnifier: {size: [96, 40, 142], say: 'a magnifying glass: search, inspection, debugging, monitoring', words: /\b(search|find|lookup|inspect|debug|trace|tracing|quer(y|ies)|explor|поиск|найти|отлад|трасс|анализ)/i, draw(o) {
    holder(o, 96, 2, 36)
    o.stand(circle(48, 94, 36, 40), 17, 6, {t: 'paper', front: (f) => f.line(arc(48, 94, 25, 100, 165, 10), 'line', 4)})
    o.stand([[40, 9], [56, 9], [56, 47.5], ...arc(48, 94, 47, -80, 260, 44), [40, 47.5]], 23, 9, {holes: [circle(48, 94, 36, 40)], front: (f) => f.line([[43, 40], [53, 40]]).line([[43, 34], [53, 34]])})
  }},
  stamp: {size: [128, 100, 98], say: 'a stamp on a signed sheet: signature, approval, certificate', words: /\b(stamp|sign(ature|ed|ing)|approv|certif|consent|issu|licen[sc]|печат|подпис[иь]|одобр|сертиф|соглас|выда[чн]|лиценз)/i, draw(o) {
    o.box(0, 0, 0, 128, 100, 3, {t: 'paper', top: (f) => f.rows(12, 70, 12, [[0, 60, 'line'], [0, 44]]).dot(100, 74, 14, '1', 'line').check(100, 74, .75, 'line', 3)})
    o.box(18, 10, 3, 66, 44, 8, {t: 'g'}).box(14, 6, 11, 74, 52, 16, {r: 5}).turn(51, 32, [[27, 12], [40, 9], [54, 9], [64, 15], [74, 18], [84, 15], [90, 8], [92, 1]])
  }},
  truck: {size: [178, 78, 98], say: 'a delivery truck: shipping, deployment, transport, migration', words: /\b(truck|deploy|transport|migrat|rollout|export|import|courier|deliver|ship(ping|ment)|logistic|логист|деплой|разв[её]рт|миграц|перевоз|выкат|экспорт|импорт|курьер|достав|отгруз|отправк)/i, draw(o) {
    o.box(4, 6, 14, 170, 60, 8, {t: 'g'})
    o.box(0, 4, 22, 118, 66, 76, {r: 2, front: (f) => { f.rect(8, 8, 102, 60, '1', 'line', 2).rect(42, 28, 34, 24, 'panel', 'line', 2).line([[59, 28], [59, 52]]) }})
    o.box(124, 6, 22, 50, 62, 26, {t: 'g', r: 3, front: (f) => f.line([[6, 16], [16, 16]], 'g5', 3), side: (f) => { for (const u of [6, 46]) f.rect(u, 8, 10, 8, 'panel', 'g5', 2); f.line([[22, 8], [40, 8]]).line([[22, 14], [40, 14]]) }})
    o.stand([[124, 48], [172, 48], [162, 80], [124, 80]], 6, 62, {t: 'g', front: (f) => f.shape([[131, 52], [163, 52], [156, 74], [131, 74]], 'panel')})
    for (const x of [30, 82, 148]) o.stand(circle(x, 14, 14), 66, 11, {t: 'g', front: (f) => f.dot(x, 14, 6, 'panel', 'g5')})
  }},
  chart: {size: [136, 76, 124], say: 'columns that grow: metrics, load, statistics, growth', words: /\b(chart|metric|stat(istic)?s?\b|load|analytic|growth|score|performance|метрик|статист|график|нагрузк|аналит|рост|производит)/i, draw(o) {
    o.box(0, 0, 0, 136, 76, 8, {t: 'g', r: 5, top: (f) => { for (let i = 1; i < 4; i++) f.line([[8, i * 19], [128, i * 19]], 'g4') }})
    ;[34, 58, 46, 112].forEach((h, i) => o.box(12 + i * 30, 26, 8, 22, 26, h, {t: i === 3 || i === 1 ? undefined : 'g'}))
  }},
  mailbox: {size: [92, 72, 142], say: 'a post box with a letter in the slot: inbox, endpoint, incoming requests', words: /\b(inbox|outbox|webhook|callback|incoming|producer|publisher|sender|ящик|вебхук|входящ|производител|издател|отправител)/i, draw(o) {
    o.box(10, 8, 0, 72, 54, 10, {t: 'g'}).box(38, 28, 10, 16, 16, 42, {t: 'g'})
    o.along([...arc(35, 104, 35, 0, 180, 18), [0, 52], [70, 52]].map(([a, b]) => [a, b === 139 ? 138 : b]), 0, 92)
    o.stand(rect(14, 96, 64, 6, 2), 70, 1, {cap: o.tone === 'g' ? 'g5' : o.tone}).stand(rect(22, 60, 48, 26, 3), 70, 1, {cap: 'panel', front: (f) => f.rows(29, 78, -10, [[0, 34, 'line'], [0, 22]])})
    o.stand([[20, 99], [72, 99], [72, 124], [20, 124]], 71, 3, {t: 'paper', front: (f) => f.line([[20, 124], [46, 108], [72, 124]])})
  }},
  basket: {size: [128, 88, 96], say: 'a shopping basket with goods: cart, selection, set of items', words: /\b(cart|basket|items?\b|selection|корзин|набор)/i, draw(o) {
    const slots = (n) => (f) => { for (let i = 0; i < n; i++) f.rect(9 + i * 14, 9, 7, 28, 'panel', 'line', 2) }
    o.box(0, 0, 0, 128, 88, 5).box(0, 0, 5, 128, 5, 45).box(0, 5, 5, 5, 78, 45).box(123, 5, 5, 5, 78, 45, {side: slots(5)})
    o.stand([[8, 50], [15, 50], [15, 88], [113, 88], [113, 50], [120, 50], [120, 95], [8, 95]], 0, 5, {t: 'g'})
    o.box(18, 14, 5, 40, 54, 62, {t: 'g', front: (f) => f.rect(8, 40, 24, 14, 'panel')}).box(66, 14, 5, 16, 50, 74, {front: (f) => f.line([[4, 64], [12, 64]])}).box(85, 14, 5, 30, 40, 56, {t: 'g'})
    o.box(0, 83, 5, 128, 5, 45, {front: slots(8)})
  }},
  chip: {size: [124, 124, 34], say: 'a processor on a board: computing, algorithm, memory, model', words: /\b(chip|cpu|gpu|memory|algorithm|comput|model|processor|llm|чип|памят|алгоритм|вычисл|модел|процессор)/i, draw(o) {
    o.box(0, 0, 0, 124, 124, 8, {t: 'g', r: 6, top: (f) => { for (let i = 0; i < 5; i++) { const u = 38 + i * 12; f.line([[u, 6], [u, 30]]).line([[u, 94], [u, 118]]).line([[6, u], [30, u]]).line([[94, u], [118, u]]) } }})
    o.box(28, 28, 8, 68, 68, 12, {r: 3, front: (f) => { for (let i = 0; i < 6; i++) f.line([[9 + i * 10, 0], [9 + i * 10, 5]], 'line', 3) }, side: (f) => { for (let i = 0; i < 6; i++) f.line([[9 + i * 10, 0], [9 + i * 10, 5]], 'line', 3) }}).box(40, 40, 20, 44, 44, 5, {r: 3, top: (f) => f.dot(9, 9, 3, 'panel', 'line').rows(15, 20, 9, [[0, 20, 'line'], [0, 13, 'line']])})
  }},
  puzzle: {size: [112, 36, 124], say: 'a puzzle piece: extension point, part that fits, integration', words: /\b(puzzle|piece|hook|slot|compat|extension|пазл|кусоч|хук|совмест|част[ьи]|расширен)/i, draw(o) {
    holder(o, 100, 0, 36)
    o.stand([[4, 9], [40, 9], ...arc(50, 22, 12, 230, -50, 16), [60, 9], [92, 9], [92, 44], ...arc(100, 54, 12, 220, 500, 16), [92, 64], [92, 100], [60, 100], ...arc(50, 111, 12, -45, 225, 16), [40, 100], [4, 100]].filter((p, i, a) => !i || Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > .5), 12, 12, {front: (f) => f.line([[14, 20], [14, 90]])})
  }},
  flag: {size: [104, 52, 152], say: 'a flag on a pole: goal, feature flag, milestone, status', words: /\b(flag|goal|feature|milestone|status|state|result|offset|checkpoint|position|version|флаг|цел[ьи]|фич|статус|состоян|результат|веха|смещен|оф+сет|позици|верси)/i, draw(o) {
    o.box(2, 2, 0, 64, 48, 8, {t: 'g', r: 6}).box(10, 10, 8, 48, 32, 8, {t: 'g', r: 5}).can(24, 26, 16, 4, 130, {t: 'g'}).ball(24, 26, 148, 5)
    o.stand([[28, 82], ...Array.from({length: 19}, (_, i) => [28 + i * 4.2, 82 + 5 * Math.sin(i / 18 * Math.PI * 2)]), ...Array.from({length: 19}, (_, i) => [28 + (18 - i) * 4.2, 138 + 5 * Math.sin((18 - i) / 18 * Math.PI * 2)])].slice(1), 24, 4, {front: (f) => f.check(66, 111, 1.5, 'line', 6)})
  }},
  receipt: {size: [84, 40, 134], say: 'a long till receipt with a torn edge: invoice, bill, proof of payment', words: /\b(receipt|invoice|bills?\b|чек[иа]?\b|сч[её]т(а|ов)?\b|квитанц|накладн)/i, draw(o) {
    holder(o, 84, 0, 40)
    o.stand([[7, 134], [77, 134], ...Array.from({length: 9}, (_, i) => [77 - i * 8.75, i % 2 ? 17 : 10])], 15, 6, {cap: 'panel', front: (f) => {
      f.line([[26, 122], [58, 122]], 'line', 5).rows(16, 107, -11, [[0, 28], [0, 34], [0, 24]]).rows(58, 107, -11, [[0, 10], [0, 10], [0, 10]])
      f.line([[16, 74], [68, 74]]).line([[16, 63], [36, 63]], 'line', 5).line([[52, 63], [68, 63]], 'line', 5)
      ;[0, 5, 9, 16, 20, 27, 32, 36, 43, 48].forEach((x, i) => f.line([[18 + x, 28], [18 + x, 48]], 'line', i % 3 ? 1.8 : 3.4))
    }})
  }},
  storefront: {size: [140, 86, 134], say: 'a small shop with a striped awning: shop, market, seller, business', words: /\b(shop|store ?front|market|merchant|vendor|seller|retail|магазин|витрин|маркет|продав|торг)/i, draw(o) {
    o.box(0, 0, 0, 140, 86, 6, {t: 'g', r: 4})
    o.box(8, 4, 6, 124, 54, 102, {t: 'g', front: (f) => {
      f.rect(8, 14, 66, 56, 'panel', o.tone === 'g' ? 'g5' : o.tone).rect(84, 0, 32, 70, o.tone === 'g' ? 'g2' : o.tone + '1', o.tone === 'g' ? 'g5' : o.tone).rect(90, 30, 20, 32, 'panel', o.tone === 'g' ? 'g5' : o.tone)
      ;[[13, 18], [25, 28], [37, 21], [49, 31], [61, 17]].forEach(([x, h], i) => f.rect(x, 14, 9, h, o.tone === 'g' ? 'g3' : o.tone + (i % 2 ? '3' : '1'), o.tone === 'g' ? 'g5' : o.tone))
    }, side: (f) => f.rect(14, 34, 28, 38, 'panel').line([[28, 34], [28, 72]]).line([[14, 53], [42, 53]])})
    for (let i = 0; i < 6; i++) o.along([[58, 80], [80, 74], [80, 81], [58, 101]], 4 + i * 22, 22, i % 2 ? {t: 'paper'} : {fill: '3'})
    o.box(4, 0, 108, 132, 62, 7, {t: 'g'}).box(32, 52, 115, 76, 6, 19, {front: (f) => f.line([[14, 9.5], [62, 9.5]], 'line', 5)})
  }},
  container: {size: [132, 104, 92], say: 'stacked freight containers: container, image, unit that is run', words: /\b(container|docker|kubernetes|k8s|pods?\b|image|контейнер|докер|кубер|поды\b|образ(?!ов|ц))/i, draw(o) {
    const one = (y, z, t) => o.box(0, y, z, 132, 50, 46, {t, front: (f) => { f.rect(4, 5, 124, 36, '1'); for (let i = 1; i < 14; i++) f.line([[4 + i * 8.86, 5], [4 + i * 8.86, 41]]) }, side: (f) => { f.line([[25, 0], [25, 46]]); for (const u of [18, 32]) f.line([[u, 6], [u, 40]], 'line', 3) }})
    one(0, 0, 'g'); one(54, 0); one(0, 46)
  }},
  switch: {size: [146, 76, 88], say: 'a network switch with ports and antennas: router, network, load balancer', words: /\b(router|routing|routes?\b|network|switch|balancer|balancing|load balanc|traffic|vpn|mesh|маршрут|роут|сет[ьи]\b|сетев|балансир|коммутат|трафик)/i, draw(o) {
    for (const [x, y] of [[8, 6], [126, 6], [8, 58], [126, 58]]) o.box(x, y, 0, 12, 12, 5, {t: 'g'})
    for (const x of [14, 124]) o.box(x, 5, 39, 7, 7, 49, {t: 'g'})
    o.box(0, 0, 5, 146, 76, 34, {r: 4, front: (f) => { for (let i = 0; i < 6; i++) f.rect(10 + i * 17, 8, 13, 13, 'panel', 'line', 1).rect(13.5 + i * 17, 8, 6, 5, 'line', 'none').dot(16.5 + i * 17, 27, 2); f.dot(129, 17, 7, 'panel', 'line').dot(129, 17, 2.5) }, top: (f) => { for (let i = 0; i < 6; i++) f.line([[42 + i * 12, 20], [42 + i * 12, 50]]) }})
  }},
  funnel: {size: [104, 88, 116], say: 'a funnel in a holder, little comes out below: filter, parser, conversion', words: /\b(filter|funnel|pars(er|ing)|transform|etl\b|mapp(er|ing)|convert|aggregat|reducer|normali[sz]|фильтр|воронк|разбор|парс|преобраз|агрега|нормализ|мапп)/i, draw(o) {
    o.box(0, 8, 0, 104, 72, 8, {t: 'g', r: 6}).box(4, 40, 8, 8, 8, 42, {t: 'g'}).box(12, 40, 40, 38, 8, 8, {t: 'g'})
    o.box(50, 35, 8, 18, 18, 12, {t: 'paper'}).can(59, 44, 28, 9, 24)
    o.turn(59, 44, [[52, 9], [58, 12], [92, 41], [104, 44]], {exact: true}).can(59, 44, 104, 44, 7, {top: (f) => { f.dot(0, 0, 36, '2', 'line'); for (const [x, y] of [[-20, -12], [4, -22], [12, 4], [-10, 14]]) f.rect(x, y, 12, 12, 'panel', 'line', 2) }})
  }},
  chat: {size: [122, 44, 122], say: 'two speech bubbles: chat, comment, support, feedback', words: /\b(chat|comment|conversation|dialog|support|prompt|review|feedback|чат|коммент|диалог|переписк|поддержк|отзыв|обсужден)/i, draw(o) {
    holder(o, 104, 0, 44)
    o.stand(rect(42, 72, 80, 48, 10), 6, 8, {t: 'paper', front: (f) => f.rows(58, 108, -11, [[0, 48], [0, 32]])}).box(68, 6, 9, 10, 8, 63, {t: 'g'})
    o.stand([[26, 30], [26, 11], [46, 30], [90, 30], ...arc(90, 40, 10, -90, 0, 6), ...arc(90, 82, 10, 0, 90, 6), ...arc(10, 82, 10, 90, 180, 6), ...arc(10, 40, 10, 180, 270, 6)], 24, 9, {front: (f) => f.rows(16, 76, -14, [[0, 62, 'line'], [0, 46, 'panel'], [0, 56, 'panel']], 4.5)})
  }},
  code: {size: [140, 36, 122], say: 'a window with lines of code: API, function, script, program', words: /\b(code|script|function|api\b|apis\b|sdk|endpoint|class|method|handler|controller|код|скрипт|функци|апи\b|эндпоинт|метод|обработчик|контроллер|программ)/i, draw(o) {
    holder(o, 140, 0, 36)
    o.stand(rect(0, 9, 140, 112, 7), 13, 8, {front: (f) => {
      f.rect(6, 15, 128, 90, 'panel', 'line', 3); for (const x of [13, 22, 31]) f.dot(x, 113, 2.8, 'panel', 'line')
      f.rect(6, 59, 128, 13, '1', 'none').line([[24, 15], [24, 105]], 'g4')
      ;[[0, 40, 'line'], [8, 70], [8, 86, 'line'], [16, 78, 'line'], [16, 60], [8, 48], [0, 16, 'line']].forEach(([a, b, ink = 'g5'], i) => f.line([[32 + a, 96 - i * 12], [32 + b, 96 - i * 12]], ink, 4).line([[13, 96 - i * 12], [17, 96 - i * 12]], 'g5', 2.5))
    }})
  }},
  globe: {size: [88, 88, 128], say: 'a globe on a foot: internet, region, language, address', words: /\b(globe|internet|region|locale|language|i18n|translat|world|dns|urls?\b|интернет|регион|язык|перевод|локал|мир\b|глобал)/i, draw(o) {
    const at = (a, b) => [Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b)].map((m) => m * 44), deg = Math.PI / 180
    const lines = [...[-30, 0, 30, 60].map((b) => Array.from({length: 73}, (_, i) => at((i * 5 + 225) * deg, b * deg))), ...Array.from({length: 12}, (_, a) => Array.from({length: 37}, (_, i) => at(a * 30 * deg, (i * 5 - 90) * deg)))]
    o.can(44, 44, 0, 28, 8, {t: 'g'}).can(44, 44, 8, 5, 30, {t: 'g'}).ball(44, 44, 82, 44, {lines, shine: false})
  }},
  signpost: {size: [124, 40, 150], say: 'a signpost with three boards: choice, direction, branch, redirect', words: /\b(signpost|redirect|navigat|choice|direction|decision|branch|path|rout|выбор|навигац|направлен|переадрес|ветк|ветв|маршрут|путь|пути|решени)/i, draw(o) {
    o.can(62, 20, 0, 20, 8, {t: 'g'}).box(58, 14, 8, 8, 8, 140, {t: 'g'})
    const right = (z) => [[30, z], [108, z], [124, z + 14], [108, z + 28], [30, z + 28]], left = (z) => [[16, z], [94, z], [94, z + 28], [16, z + 28], [0, z + 14]]
    o.stand(right(112), 22, 7, {front: (f) => f.line([[42, 126], [94, 126]], 'line', 5)}).stand(left(77), 22, 7, {t: 'paper', front: (f) => f.line([[28, 91], [78, 91]], 'g5', 4)}).stand(right(42), 22, 7, {t: 'g', front: (f) => f.line([[42, 56], [84, 56]], 'g5', 4)})
  }},
  monitor: {size: [154, 48, 130], say: 'a screen with a chart: metrics, monitoring, dashboard', words: /\b(monitor|dashboard|metric|observab|analytic|statistic|stats\b|telemetr|монитор|дашборд|метрик|наблюда|аналит|статист|показател|панел)/i, draw(o) {
    o.box(42, 0, 0, 70, 48, 8, {t: 'g', r: 8}).box(68, 12, 8, 18, 9, 34, {t: 'g'})
    o.stand(rect(0, 28, 154, 102, 7), 21, 9, {front: (f) => {
      f.rect(7, 35, 140, 88, 'panel', 'line', 4).line([[16, 45], [104, 45]], 'g5')
      ;[24, 38, 30, 52, 44].forEach((h, i) => f.rect(19 + i * 17, 45, 11, h, i === 3 ? 'line' : '2'))
      f.line([[24, 80], [41, 93], [58, 86], [75, 108], [92, 114]], 'line', 3).dot(126, 98, 14, '1', 'line').shape([[126, 98], ...arc(126, 98, 14, -20, 90, 10)], 'line', 'none').rows(112, 70, -10, [[0, 28, 'line'], [0, 20], [0, 26]])
    }})
  }},
}

/** A pen for an object inside another one. */
function part(o, x, y, z, k) {
  const move = (p) => p.map(([a, b]) => [a * k, b * k]), q = {tone: o.tone, solids: o.solids}
  const f = (fn) => fn && ((s) => { const m = {tone: s.tone, out: s.out}; for (const n of ['shape', 'rect', 'dot', 'line', 'rows']) m[n] = (...a) => {
    if (n === 'shape') s.shape(move(a[0]), a[1], a[2]); else if (n === 'line') s.line(move(a[0]), a[1], Math.max(THIN, (a[2] ?? THIN) * .8), a[3])
    else if (n === 'rect') s.rect(a[0] * k, a[1] * k, a[2] * k, a[3] * k, a[4], a[5], (a[6] ?? 0) * k); else if (n === 'dot') s.dot(a[0] * k, a[1] * k, a[2] * k, a[3], a[4]); return m }; fn(m) })
  q.box = (a, b, h, w, d, t, more = {}) => { o.box(x + a * k, y + b * k, z + h * k, w * k, d * k, t * k, {...more, r: (more.r ?? 0) * k, front: f(more.front), side: f(more.side), top: f(more.top)}); return q }
  return q
}

/** What the author chooses from: name and meaning. */
export const OBJECTS = Object.fromEntries(Object.entries(O).map(([name, x]) => [name, x.say]))
/** If no word fits: calm things that suit almost everything, each used once. */
const ANY = ['folder', 'gear', 'puzzle', 'book', 'document', 'cabinet', 'toolbox', 'bulb']
/** Tried first, because a word such as "order" fits several objects. */
const FIRST = ['link', 'receipt', 'bankcard', 'till', 'shelf', 'ticket', 'key', 'shield', 'gate', 'mailbox', 'door', 'container', 'building', 'queue', 'padlock', 'truck', 'basket', 'switch', 'signpost', 'storefront', 'funnel', 'clock', 'monitor', 'magnifier', 'bell', 'code', 'visitor', 'chat', 'coins', 'checklist']

/** The object that fits a name, in English or Russian. `taken` are objects that are already in use. */
export function objectFor(name, taken = []) {
  const text = String(name ?? '').replace(/([a-zа-яё])([A-ZА-ЯЁ])/g, '$1 $2').replace(/([A-Z])([A-Z][a-z])/g, '$1 $2').replace(/[_./-]+/g, ' ')
  const order = [...FIRST, ...Object.keys(O).filter((n) => !FIRST.includes(n))]
  // \b does not know Cyrillic letters, so the start of a word is looked up by hand.
  const fits = (n) => { const re = new RegExp(O[n].words.source.replace(/^\\b/, '(?<![\\p{L}\\p{N}])').replace(/\\b/g, '(?![\\p{L}\\p{N}])'), 'iu'); return re.test(text) }
  return order.find((n) => !taken.includes(n) && fits(n)) ?? ANY.find((n) => !taken.includes(n)) ?? 'folder'
}

// ---------------------------------------------------------------- the stage

/** scale: how large the finished drawing shows a unit, known after a first try (see build). */
function stage(scale = 1) {
  const floor = [], groups = [], least = SMALL * 1.03 / scale
  const flat = (points, z = 0) => points.map(([x, y]) => project([x, y, z]))
  const s = {
    /** The size and the lines of the names, large enough in the finished drawing. */
    letters: (names, size, most) => lettering(names, Math.max(size, least), most, least),
    /** The plate everything stands on. */
    plate(w, d) { const p = pen('base', {z: -14}); p.box(0, 0, 0, w, d, 14, {t: 'base', r: 16}); floor.push(...p.solids.flatMap((q) => q.list)); return s },
    group(solids, name = '') {
      if (!solids.length) return s
      const lo = [0, 1, 2].map((i) => Math.min(...solids.map((q) => q.lo[i]))), hi = [0, 1, 2].map((i) => Math.max(...solids.map((q) => q.hi[i])))
      groups.push({name, list: sorted(solids).flatMap((q) => q.list), lo, hi}); return s
    },
    /** An object as large as its place [w, d, h] allows, in the middle of it. Returns where it stands. */
    put(name, tone, x, y, [w, d, h], {z = 0, turned = false, most = 1.35, back = false} = {}) {
      const obj = O[name] ?? O.folder, [a, b, c] = obj.size, [fw, fd] = turned ? [b, a] : [a, b], k = Math.min(w / fw, d / fd, h / c, most)
      const px = x + (w - fw * k) / 2, py = y + (d - fd * k) * (back ? 0 : .5), p = pen(tone, {x: px, y: py, z, k, turned, w: a})
      obj.draw(p); s.group(p.solids, name); return {x: px, y: py, w: fw * k, d: fd * k, h: c * k, k}
    },
    /** Own solids of a scene. */
    own(tone, fn, at = {}) { const p = pen(tone, at); fn(p); return s.group(p.solids) },
    /** A low stand with the name of a part on its front. */
    stand(x, y, w, d, name, tone, {letters, turned = false} = {}) {
      const wide = turned ? d : w, l = letters ?? s.letters([name], 19, wide - 18), h = l.lines > 1 ? 40 : 24, p = pen(tone, {x, y, turned, w: wide})
      p.box(0, 0, 0, wide, turned ? w : d, h, {t: 'g', r: 7, front: name ? (f) => { const rows = l.cut(name), step = l.size * 1.02, low = (h - rows.length * step) / 2 + step * .2; rows.forEach((t, i) => f.text(t, wide / 2, low + (rows.length - 1 - i) * step, l.size, wide - 14, tone === 'g' ? 'mute' : tone, true)) } : null})
      s.group(p.solids); return h
    },
    /** A footpath, square turns, with arrow heads that show the way. */
    road(points, wide = 30, arrows = true) {
      const h = wide / 2, side = (q) => points.map((p, i) => { const a = points[i - 1] ?? p, b = points[i + 1] ?? p, n = (m, k) => { const l = Math.hypot(k[0] - m[0], k[1] - m[1]); return l ? [-(k[1] - m[1]) / l, (k[0] - m[0]) / l] : [0, 0] }, [e, f] = [n(a, p), n(p, b)]; const both = i && i < points.length - 1 ? [e[0] + f[0], e[1] + f[1]] : [e[0] || f[0], e[1] || f[1]]; const c = i && i < points.length - 1 && Math.abs(e[0] * f[1] - e[1] * f[0]) < .1 ? e : both; return [p[0] + c[0] * h * q, p[1] + c[1] * h * q] })
      floor.push(poly([flat(soft([...side(1), ...side(-1).reverse()], 7))], 'panel', 'g5'))
      if (arrows) points.slice(1).forEach((b, i) => { const a = points[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), [dx, dy] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; const from = i ? h + 12 : 14, n = Math.floor((l - from - 8) / 26); for (let j = 0; j < n; j++) { const m = from + (l - from - 8 - (n - 1) * 26) / 2 + j * 26, c = [a[0] + dx * m, a[1] + dy * m]; floor.push(stroke(flat([[c[0] - dx * 4 - dy * 6, c[1] - dy * 4 + dx * 6], [c[0] + dx * 3, c[1] + dy * 3], [c[0] - dx * 4 + dy * 6, c[1] - dy * 4 - dx * 6]]), 'g5', 2)) } })
      return s
    },
    /** A cable on the floor with round turns. */
    cable(points, tone = 'g5', w = 3.5, z = 0) {
      const q = points.flatMap((p, i) => i && i < points.length - 1 ? soft([points[i - 1], p, points[i + 1]], 14).slice(7, 14) : [p])
      floor.push(stroke(flat(q, z), tone, w)); return s
    },
    ring(x, y, r, fill = 'panel', line = 'g5') { floor.push(poly([flat(circle(x, y, r))], fill, line)); return s },
    /** Everything in the order in which it is painted, where it lies and how large it gets. */
    frame() {
      const order = [{name: '', list: floor}, ...sorted(groups)], box = [Infinity, -Infinity, Infinity, -Infinity]
      for (const g of order) for (const q of g.list) for (const r of q.rings) for (const [x, y] of r) { if (x < box[0]) box[0] = x; if (x > box[1]) box[1] = x; if (y < box[2]) box[2] = y; if (y > box[3]) box[3] = y }
      return {order, box, k: Math.min(766 / (box[1] - box[0]), 660 / (box[3] - box[2]), 1.3)}
    },
    /** What is wrong with the drawing: [{kind, text}]. See inspect. */
    faults() {
      const {order, box: [x0, x1, y0, y1], k} = s.frame(), out = [], say = (kind, text) => out.push({kind, text})
      const inside = (rings, x, y) => { let odd = false; for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) odd = !odd; return odd }
      const all = order.flatMap((g) => g.list.map((q) => ({q, g})))
      all.forEach(({q}, at) => {
        if (q.text === undefined) return
        if (q.size * k < SMALL) say('small', `The name ${q.text} is ${(q.size * k).toFixed(1)} high, the least is ${SMALL}.`)
        if (/…$/.test(q.text)) say('shortened', `The name ${q.text} is cut off.`)
        // Fifteen points in the letters: is something painted over them later?
        const [a, b, c] = q.rings[0], later = all.slice(at + 1).filter((x) => x.q.closed && x.q.fill !== 'none')
        let hit = 0, by = ''
        for (let i = 0; i < 5; i++) for (const w of [.1, .4, .7]) { const u = .02 + i * .24, x = a[0] + (b[0] - a[0]) * u + (c[0] - a[0]) * w, y = a[1] + (b[1] - a[1]) * u + (c[1] - a[1]) * w, over = later.find((m) => inside(m.q.rings, x, y)); if (over) { hit++; by = over.g.name || 'the scenery' } }
        if (hit) say('hidden', `The name ${q.text} is hidden by ${by} (${hit} of 15 points).`)
      })
      order.slice(1).forEach((a, i) => order.slice(i + 2).forEach((b) => { if ([0, 1, 2].every((m) => Math.min(a.hi[m], b.hi[m]) - Math.max(a.lo[m], b.lo[m]) > .5)) say('cut', `${a.name || 'The scenery'} and ${b.name || 'the scenery'} cut into each other.`) }))
      // The outlines on a fine grid, from the front to the back: how much of each object is left, and is its middle seen?
      const cell = 4, w = Math.ceil((x1 - x0) / cell) + 1, taken = new Uint8Array(w * (Math.ceil((y1 - y0) / cell) + 1))
      for (const g of order.slice(1).reverse()) {
        const mine = new Set()
        for (const q of g.list) if (q.closed && q.fill !== 'none') {
          const ys = q.rings[0].map((p) => p[1]), low = Math.ceil((Math.min(...ys) - y0) / cell), high = Math.floor((Math.max(...ys) - y0) / cell)
          for (let row = low; row <= high; row++) {
            const y = y0 + row * cell, xs = []
            for (const r of q.rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y)) xs.push((r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0])
            xs.sort((a, b) => a - b)
            for (let i = 0; i < xs.length; i += 2) for (let c = Math.ceil((xs[i] - x0) / cell); c <= Math.floor((xs[i + 1] - x0) / cell); c++) mine.add(row * w + c)
          }
        }
        const cells = [...mine], seen = cells.filter((c) => !taken[c]).length / (cells.length || 1)
        if (g.name && cells.length) {
          const [cx, cy] = [cells.reduce((m, c) => m + c % w, 0) / cells.length, cells.reduce((m, c) => m + Math.floor(c / w), 0) / cells.length], reach = Math.sqrt(cells.length) / 4
          const core = cells.filter((c) => Math.hypot(c % w - cx, Math.floor(c / w) - cy) < reach), open = core.length ? core.filter((c) => !taken[c]).length / core.length : 1
          if (seen < .8 || open < .85) say('covered', `Only ${Math.round(seen * 100)}% of ${g.name} is seen, ${Math.round(open * 100)}% of its middle.`)
        }
        for (const c of cells) taken[c] = 1
      }
      return out
    },
    svg() {
      const {order, box: [x0, x1, y0, y1], k} = s.frame(), all = order.flatMap((g) => g.list), n = (m) => +m.toFixed(1), X = (x) => n(401 + (x - (x0 + x1) / 2) * k), Y = (y) => n(348 + (y - (y0 + y1) / 2) * k)
      // Points that lie on the line between their neighbours (closer than a tenth of a pixel) are left out: a small circle needs few.
      const thin = (r) => { const out = [r[0]]; for (let i = 1, from = 1; i < r.length - 1; i++) { const a = out.at(-1), b = r[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .01 || r.slice(from, i + 1).some((p) => Math.abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) / l * k > .1)) { out.push(r[i]); from = i + 1 } } return r.length > 1 ? [...out, r.at(-1)] : out }
      const path = (r) => { let x = 0, y = 0; return thin(r).map((p, i) => { const a = X(p[0]), b = Y(p[1]), t = i ? `l${n(a - x)} ${n(b - y)}` : `M${a} ${b}`; x = a; y = b; return t }).join('').replace(/ -/g, '-') }
      const draw = (q) => q.text !== undefined
        ? `<text transform="matrix(${q.m.map((m) => +(m * k).toFixed(4)).join(' ')} ${X(q.middle ? (q.rings[0][0][0] + q.rings[0][1][0]) / 2 : q.rings[0][0][0])} ${Y(q.middle ? (q.rings[0][0][1] + q.rings[0][1][1]) / 2 : q.rings[0][0][1])})"${q.middle ? ' text-anchor="middle"' : ''} font-family="var(--font)" font-weight="650" font-size="${n(q.size)}" fill="${v(q.fill)}">${esc(q.text)}</text>`
        : `<path d="${q.rings.map((r) => path(r) + (q.closed ? 'z' : '')).join('')}" fill="${v(q.fill)}"${q.rings.length > 1 ? ' fill-rule="evenodd"' : ''}${q.line === 'none' ? '' : ` stroke="${v(q.line)}"${q.w === THIN ? '' : ` stroke-width="${q.w}"`}`}${q.dash ? ` stroke-dasharray="${q.dash}"` : ''}/>`
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 802 696" fill="none" stroke-width="${THIN}" stroke-linejoin="round" stroke-linecap="round" role="img">\n${all.map(draw).join('\n')}\n</svg>\n`
    },
  }
  return s
}

// ---------------------------------------------------------------- the scenes

/** A sheet of paper lying or standing, the thing that travels through a run. */
const paper = (s, x, y, z, tone, more = {}) => s.own(tone, (o) => o.box(0, 0, 0, 58, 44, 3, {t: 'paper', top: (f) => { f.rows(8, 11, 10, [[0, 30, tone === 'g' ? 'g5' : tone], [0, 22], [0, 28]].slice(0, more.done ? 2 : 3)); if (more.done) f.dot(44, 28, 9, 'panel', tone).check(44, 28, .55, tone, 3) }}), {x, y, z})

/** The first of these objects that is not a part already. */
const other = (names, parts) => names.find((n) => !parts.some((p) => p.object === n)) ?? names[0]
/** No point twice in a row, so that a way has no piece without length. */
const way = (points) => points.filter((p, i) => !i || Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1]) > 1)

const SCENES = {
  /** The parts beside each other, each on its stand with its name. Somebody at a desk is connected with all of them. */
  cover(s, parts, hero) {
    const n = parts.length, wide = n < 2 ? 230 : n < 3 ? 190 : n < 4 ? 156 : 140, gap = n > 2 ? 28 : 20, W = Math.max(n * (wide + gap) + gap, 480), left = (W - n * (wide + gap) + gap) / 2, D = 404, turn = W * .5
    s.plate(W, D)
    s.road([[left + 6, 206], [W - left - 6, 206]], 34, false).road([[186, 350], [turn, 350], [turn, 224]], 34)
    const letters = s.letters(parts.map((p) => p.name), 19, wide - 16)
    parts.forEach((p, i) => {
      const x = left + i * (wide + gap), z = s.stand(x, 26, wide, 124, p.name, p.tone, {letters})
      s.cable([[x + wide / 2, 150], [x + wide / 2, 206]], p.tone).ring(x + wide / 2, 206, 8, p.tone + '1', p.tone)
      s.put(p.object, p.tone, x + 10, 34, [wide - 20, n > 3 ? 92 : 106, n < 3 ? 190 : n < 4 ? 150 : 128], {z})
    })
    s.put('person', 'g', 28, 282, [156, 100, 122])
    s.put(other([...hero ? [hero] : [], 'laptop', 'phone'], parts), 'g', W - 150, 296, [124, 92, 82])
  },

  /** What it is for: somebody comes with a request, the main object deals with it, and on the other side stands what he wanted. */
  purpose(s, parts, hero) {
    const first = parts[0], main = hero && parts.find((p) => p.object === hero) || (hero ? {object: hero, tone: first.tone} : first), rest = parts.filter((p) => p !== main), goal = rest.at(-1) ?? {object: 'flag', tone: main.tone}
    const more = rest.slice(0, -1).slice(-2), W = Math.max(480, 226 + more.length * 146), gx = W - 176, mx = more.length ? 26 : 56
    const letters = s.letters([main, goal, ...more].map((p) => p.name), 19, more.length ? 112 : 130)
    s.plate(W, 430)
    s.road([[92, 378], [92, 212], [gx + 74, 212], [gx + 74, 276]], 38)
    const z = s.stand(mx, 24, 180, 146, main.name, main.tone, {letters})
    s.put(main.object, main.tone, mx + 8, 30, [164, 134, 206], {z, most: 1.6})
    s.put('visitor', 'g', 54, 336, [76, 72, 126], {most: 1.2})
    // The parts between stand beside the main one, smaller.
    more.forEach((p, i) => { const x = 226 + i * 146, h = s.stand(x, 24, 128, 104, p.name, p.tone, {letters}); s.put(p.object, p.tone, x + 9, 30, [110, 84, 112], {z: h}) })
    s.stand(gx, 278, 150, 122, goal.name, goal.tone, {letters})
    s.put(goal.object, goal.tone, gx + 9, 284, [132, 108, 104], {z})
  },

  /** One real run: a sheet (or the object of the chapter) rides past the parts, each does something to it, at the end it is ready. */
  run(s, parts, hero) {
    const n = parts.length, step = n > 3 ? 148 : 156, L = Math.max(n * step + 34, 330), near = (L - n * step) / 2 + 7, list = parts
    s.plate(336, L)
    const letters = s.letters(list.map((p) => p.name), 19, step - 32)
    // The belt runs from the lower left to the upper right.
    list.forEach((p, i) => {
      const y = L - near - (i + 1) * step
      const z = s.stand(18, y + 7, 126, step - 14, p.name, p.tone, {turned: true, letters})
      s.put(p.object, p.tone, 28, y + (n > 3 ? 21 : 15), [n > 3 ? 98 : 106, step - (n > 3 ? 42 : 30), n > 3 ? 126 : 146], {z, turned: true})
      s.cable([[144, y + step / 2], [226, y + step / 2]], p.tone)
    })
    s.own('g', (o) => {
      for (const y of [44, L - 62]) o.box(12, y - 14, 0, 66, 16, 24)
      const g = [...arc(L - 48, 36, 12, -90, 90, 12), ...arc(14, 36, 12, 90, 270, 12)]
      o.along(g.map(([a, b]) => [a, b]), 0, 90, {t: 'g'})
    }, {x: 222, y: 6})
    s.own('g', (o) => { for (let y = 16; y < L - 46; y += 20) o.box(2, y, 0, 86, 1, .2, {t: 'base'}) }, {x: 222, y: 6, z: 48})
    list.forEach((p, i) => { const y = L - near - (i + 1) * step + step / 2 - 26; if (hero) s.put(hero, p.tone, 240, y - 6, [62, 66, 54], {z: 48.4, turned: true}); else paper(s, 236, y, 49, p.tone, {done: i === list.length - 1}) })
  },

  /** The ideas: an open book, and what it explains stands up from its pages. */
  ideas(s, parts, hero) {
    const list = hero && !parts.some((p) => p.object === hero) && parts.length < 4 ? [...parts, {object: hero, tone: 'g'}] : parts, half = list.length > 2 ? 250 : 212, D = 300
    const most = list.length < 3 ? half - 40 : (half - 24) / 2 - 12, letters = s.letters(list.map((p) => p.name), 24, most)
    s.plate(2 * half + 56, D + 44)
    s.own('g', (o) => o.box(0, 0, 0, 2 * half + 24, D + 12, 7, {t: parts[0].tone, r: 6}), {x: 16, y: 16})
    for (const side of [0, 1]) s.own('g', (o) => o.box(0, 0, 0, half, D, 15, {t: 'paper', front: (f) => { for (const z of [4, 7.5, 11]) f.line([[0, z], [half, z]], 'g4', 1.2) }, side: (f) => { for (const z of [4, 7.5, 11]) f.line([[0, z], [D, z]], 'g4', 1.2) }, top: (f) => {
      const mine = list.filter((_, i) => (list.length < 2 ? 0 : list.length === 2 ? i : list.length === 3 ? +(i > 1) : +(i > 1)) === side), w = (half - 24) / Math.max(mine.length, 1)
      mine.forEach((p, i) => { const u = 14 + i * w, m = w - 14; f.rect(u, 20, m, 104, p.tone === 'g' ? 'g1' : p.tone + '1', p.tone === 'g' ? 'g5' : p.tone, 5); if (p.name) letters.cut(p.name).forEach((t, j) => f.text(t, u, (letters.lines > 1 ? 150 : 158) + j * letters.size * 1.05, letters.size, m, p.tone)); else f.line([[u, 160], [u + m * .6, 160]], 'g5', 5); f.rows(u, 190, 17, [[0, m * .95], [0, m * .8], [0, m * .9], [0, m * .55]]) })
      if (!mine.length) f.rows(20, 30, 22, Array.from({length: 11}, (_, i) => [0, half - 50 - (i * 37) % 60]))
      f.line([[side ? half - 34 : 14, D - 18], [side ? half - 20 : 28, D - 18]], 'g5', 2.5)
    }}), {x: 28 + side * half, y: 20, z: 7})
    list.forEach((p, i) => { const right = list.length === 2 ? i : +(i > 1), mine = list.filter((_, j) => (list.length === 2 ? j : +(j > 1)) === right).length, at = list.length === 2 ? 0 : i - right * 2, w = (half - 24) / mine; s.put(p.object, p.tone, 28 + right * half + 14 + at * w + 3, 40, [w - 20, 96, list.length > 2 ? 128 : 150], {z: 22, most: 1.3}) })
    s.own(parts.at(-1).tone, (o) => o.box(half - 7, D + 8.5, 0, 14, 20, 1.5), {x: 28, y: 20, z: 0})
  },

  /** The building blocks: a tray with the parts along its two back sides, all wired to one distributor. The front stays free, so nothing is hidden. */
  blocks(s, parts, hero) {
    const n = parts.length, P = n < 3 ? 400 : 480, hub = P * (n < 3 ? .68 : .66), lights = []
    s.plate(P, P)
    for (const [x, y, w, d] of [[0, 0, P, 10], [0, 10, 10, P - 20], [P - 10, 10, 10, P - 20], [0, P - 10, P, 10]]) s.own('g', (o) => o.box(0, 0, 0, w, d, 20), {x, y})
    const letters = s.letters(parts.map((p) => p.name), 19, n < 3 ? 144 : 124), long = n < 3 ? 160 : 140, both = [166, 322], alone = n < 3 ? 176 : 240
    const left = parts.slice(0, n > 3 ? 2 : n > 1 ? 1 : 0), right = parts.slice(left.length)
    const spots = [...left.map((p, i) => ({p, turned: true, at: left.length > 1 ? both[1 - i] : alone})), ...right.map((p, i) => ({p, turned: false, at: n < 2 ? 120 : right.length > 1 ? both[i] : alone}))]
    for (const {p, turned, at} of spots) {
      const on = (a, b) => turned ? [b, a] : [a, b], mid = at + long / 2, last = hub - 40, off = Math.abs(mid - hub) < 24 ? mid - hub : mid < hub ? -16 : 16, bend = (136 + last) / 2
      s.cable(way([on(mid, 134), on(mid, bend), on(hub + off, bend), on(hub + off, last)]), p.tone, 4)
      lights.push({p, at: on(52 + off * 1.1, 17)})
      const z = s.stand(...on(at, 22), ...on(long, 114), p.name, p.tone, {turned, letters})
      s.put(p.object, p.tone, ...on(at + 10, 28), [...on(long - 20, 98), n < 3 ? 158 : 128], {z, turned})
    }
    s.own('g', (o) => o.box(0, 0, 0, 104, 104, 20, {r: 10, top: (f) => { if (!hero || parts.some((p) => p.object === hero)) f.dot(52, 52, 22, 'g1'); for (const l of lights) f.dot(...l.at, 8, l.p.tone + '1', l.p.tone) }}), {x: hub - 52, y: hub - 52})
    // The object of the chapter stands on the distributor. No other thing is added: it could be something the subject does not have.
    if (hero && !parts.some((p) => p.object === hero)) s.put(hero, 'g', hub - 38, hub - 38, [76, 76, 78], {z: 20})
  },

  /** Limits and failures: the cable between two parts is torn out, letters (or the object of the chapter) wait, the clock runs. */
  limits(s, parts, hero) {
    const a = parts[0], b = parts.length > 1 ? parts.at(-1) : hero && hero !== a.object ? {object: hero, tone: 'g'} : null
    const letters = s.letters([a.name, b?.name], 19, 134), ink = b && b.tone !== 'g' ? b.tone : 'g5'
    s.plate(480, 430)
    const z = s.stand(24, 26, 152, 128, a.name, a.tone, {letters}); s.put(a.object, a.tone, 34, 34, [132, 108, 156], {z})
    s.stand(304, 26, 152, 128, b?.name, b?.tone ?? 'g', {letters})
    // With one part the sign stands where the other side is missing.
    if (b) s.put(b.object, b.tone, 314, 34, [132, 108, 156], {z}); else s.put('warning', 'bad', 314, 34, [132, 108, 130], {z})
    s.cable([[100, 154], [100, 226], [150, 226]], a.tone, 5)
    s.cable([[380, 154], [380, 226], [318, 226]], ink, 5)
    s.own(a.tone, (o) => o.box(0, 0, 0, 40, 30, 22, {r: 6, front: (f) => { for (const x of [13, 20, 27]) f.line([[x, 6], [x, 16]]) }}).box(40, 5, 8, 17, 5, 5, {t: 'g'}).box(40, 20, 8, 17, 5, 5, {t: 'g'}), {x: 148, y: 211})
    s.own(b?.tone ?? 'g', (o) => o.box(0, 0, 0, 44, 34, 24, {r: 6, front: (f) => { for (const x of [15, 22, 29]) f.line([[x, 6], [x, 18]]) }}), {x: 276, y: 209})
    for (const [p, q] of [[[225, 208], [219, 194]], [[239, 206], [239, 188]], [[230, 244], [226, 258]], [[244, 246], [244, 264]], [[258, 244], [262, 258]]]) s.cable([p, q], 'bad', 4)
    if (b) s.put('warning', 'bad', 354, 344, [104, 60, 96])
    s.put(other(['clock', 'calendar'], parts), 'g', 214, 340, [90, 66, 82])
    s.put(other([...hero && b?.object !== hero ? [hero] : [], 'queue', 'envelope'], parts), a.tone, 30, 280, [130, 124, 84])
  },

  /** Real files: a laptop with the code, and beside it the folders it comes from. */
  files(s, parts) {
    s.plate(464, 396)
    const inks = parts.map((p) => p.tone)
    s.own('g', (o) => laptop(o, 0, 0, 1.62, (f, n) => {
      f.rect(n(7), n(56), n(142), n(11), inks[0] + '1', 'none')
      f.line([[n(28), n(16)], [n(28), n(100)]], 'g4')
      const rows = [[36, 78, inks[0]], [36, 104, 'g5'], [44, 116, 'g5'], [44, 132, inks[0]], [52, 100, inks[1 % inks.length]], [52, 122, 'g5'], [44, 86, inks.at(-1)], [36, 50, 'g5']]
      rows.forEach(([a, b, ink], i) => { const z = 92.5 - i * 10.4; f.line([[n(a), n(z)], [n(b), n(z)]], ink, 4.5); f.line([[n(15), n(z)], [n(20), n(z)]], 'g5', 2.5) })
    }), {x: 26, y: 26})
    const letters = s.letters(parts.map((p) => p.name), 17, 116)
    // The folders of the parts, one behind another, each a little to the side.
    parts.slice(0, 4).forEach((p, i, all) => {
      const w = 140, x = 304, y = 36 + i * (all.length > 3 ? 74 : 86)
      s.own(p.tone, (o) => {
        o.stand(rect(6, 0, w - 14, 90), 5, 3, {t: 'paper'})
        o.stand([[0, 0], [w, 0], [w, 76], [w - 4, 80], [0, 80]], 12, 6, {front: (f) => { f.rect(7, 41, w - 14, 32, 'panel', 'line', 3); if (p.name) { const rows = letters.cut(p.name), size = Math.min(letters.size, 17, rows.length > 1 ? 13 : 17); rows.forEach((t, j) => f.text(t, 13, 57 - size * .36 + ((rows.length - 1) / 2 - j) * size * 1.02, size, w - 24, p.tone)) } }})
        o.stand([[0, 0], [w, 0], [w, 86], [56, 86], [50, 96], [6, 96], [0, 90]], 0, 4)
      }, {x, y})
    })
    s.own(parts[0].tone, (o) => o.box(0, 0, 0, 96, 122, 3, {t: 'paper', top: (f) => { f.rows(12, 16, 15, [[0, 44, inks[0]], [0, 68], [0, 54], [0, 70], [0, 38], [0, 62], [0, 30]]) }}), {x: 64, y: 232})
    s.own(parts.at(-1).tone, (o) => { o.box(0, 0, 0, 74, 9, 7).lie([[74, 0], [90, 4.5], [74, 9]], 0, 7, {t: 'paper'}) }, {x: 184, y: 322})
  },

  /** Practice: a list with two ticks, tools beside it, and the object that is worked on. */
  practice(s, parts, hero) {
    const last = parts.at(-1), first = parts[0], work = hero && !['toolbox', 'checklist'].includes(hero) ? hero : last.object, on = parts.find((p) => p.object === work) ?? last, inks = [0, 1, 2].map((i) => parts[i % parts.length].tone)
    s.plate(446, 424)
    s.own(first.tone, (o) => o.box(0, 0, 0, 200, 262, 12, {r: 12}).box(14, 24, 12, 172, 224, 2, {t: 'paper', top: (f) => {
      for (let i = 0; i < 3; i++) { const y = 26 + i * 66; f.rect(14, y, 40, 40, inks[i] + '1', inks[i], 6); if (i < 2) f.check(34, y + 20, 1.5, inks[i], 6); f.rows(70, y + 11, 18, [[0, 84, inks[i]], [0, 58]], 4) }
    }}).box(66, 6, 14, 68, 26, 8, {t: 'g', r: 5}).box(84, 2, 22, 32, 18, 9, {t: 'g', r: 5}), {x: 26, y: 132})
    s.own(last.tone, (o) => o.box(0, 18, 0, 10, 116, 9).box(0, 134, 0, 10, 14, 9, {t: 'g'}).lie([[0, 18], [10, 18], [5, 0]], 0, 9, {t: 'paper'}), {x: 240, y: 232})
    s.put('toolbox', 'g', 36, 12, [140, 84, 114])
    const z = s.stand(272, 24, 150, 130, on.object === work ? on.name : '', on.tone)
    s.put(work, on.tone, 282, 32, [130, 108, 146], {z})
    s.cable([[341, 154], [341, 282]], on.tone)
    s.own('g', (o) => laptop(o, 0, 0, .78, (f, n) => codeRows(f, n(16), n(90), n(126), [on.tone, 'g5', on.tone, 'g5', 'g5'])), {x: 290, y: 284})
  },

  /** For a module seen from outside: a closed machine, a request goes in, an answer comes out. */
  outside(s, parts) {
    const a = parts[0], b = parts.at(-1)
    s.plate(396, 396)
    s.own('g', (o) => o.box(0, 0, 0, 190, 180, 14, {r: 6}), {x: 84, y: 60}).own(a.tone, (o) => {
      o.box(6, 6, 14, 178, 168, 160, {r: 12, front: (f) => {
        if (a.name) { const l = s.letters([a.name], 26, 154); l.cut(a.name).forEach((r, i, all) => f.text(r, 89, 120 - l.size * .3 + ((all.length - 1) / 2 - i) * l.size * 1.02, l.size, 156, a.tone, true)) }
        f.rect(34, 62, 110, 12, 'line', 'none', 3)
        parts.forEach((p, i) => f.dot(24 + i * 20, 24, 6, p.tone + '1', p.tone)); for (let i = 0; i < 6; i++) f.line([[112 + i * 9, 14], [112 + i * 9, 34]])
      }, side: (f) => { f.rect(30, 62, 108, 12, 'line', 'none', 3); for (let i = 0; i < 6; i++) f.line([[40, 100 + i * 8], [128, 100 + i * 8]]) }, top: (f) => { f.dot(89, 84, 52, '2', 'line').dot(89, 84, 14, 'panel', 'line'); for (let i = 0; i < 8; i++) { const t = i * Math.PI / 4; f.line([[89 + 14 * Math.cos(t), 84 + 14 * Math.sin(t)], [89 + 52 * Math.cos(t + .5), 84 + 52 * Math.sin(t + .5)]]) } }})
    }, {x: 84, y: 60})
    s.own('g', (o) => o.box(0, 0, 0, 86, 88, 2, {t: 'paper', top: (f) => f.rows(12, 28, 16, [[0, 58, a.tone], [0, 40], [0, 52]])}), {x: 136, y: 234, z: 80})
    s.own('g', (o) => o.box(0, 0, 0, 90, 84, 2, {t: 'paper', top: (f) => { f.rows(24, 18, 16, [[0, 48, b.tone], [0, 34]]); f.dot(66, 62, 12, b.tone + '1', b.tone).check(66, 62, .7, b.tone, 3) }}), {x: 268, y: 106, z: 80})
    s.road([[179, 384], [179, 246]], 34).road([[280, 148], [384, 148]], 34)
  },
}

/** Chapters about a topic of their own show three objects of that topic. Four ways to place them take turns, so that neighbouring chapters do not look alike. */
const TOPIC = [
  // One large object in the corner, two smaller ones at its sides, all three wired to one point in the open front.
  (s, [a, b, c]) => {
    s.plate(486, 440)
    s.cable([[140, 204], [140, 262], [262, 262]], a.tone, 4).cable([[176, 362], [262, 362], [262, 262]], b.tone, 4).cable([[392, 236], [392, 262], [262, 262]], c.tone, 4).ring(262, 262, 12, a.tone + '1', a.tone)
    const z = s.stand(24, 24, 220, 180, '', a.tone); s.put(a.object, a.tone, 34, 32, [200, 160, 214], {z, most: 1.9})
    for (const [p, x, y] of [[b, 26, 304], [c, 318, 118]]) { const h = s.stand(x, y, 148, 116, '', p.tone); s.put(p.object, p.tone, x + 8, y + 8, [132, 98, 112], {z: h}) }
  },
  // Somebody walks past the three of them.
  (s, [a, b, c]) => {
    s.plate(612, 330)
    s.road([[70, 246], [576, 246]], 40)
    ;[a, b, c].forEach((p, i) => { const x = 24 + i * 196, z = s.stand(x, 24, 172, 130, '', p.tone); s.put(p.object, p.tone, x + 12, 38, [148, 100, 160], {z, most: 1.5}); s.cable([[x + 86, 154], [x + 86, 226]], p.tone, 4) })
    s.put('visitor', 'g', 34, 212, [70, 66, 122], {most: 1.2})
  },
  // Three steps down, the highest at the back so that it hides nothing.
  (s, [a, b, c]) => {
    s.plate(606, 270)
    ;[[a, 24, 92], [b, 212, 56], [c, 400, 22]].forEach(([p, x, h]) => {
      s.own(p.tone, (o) => o.box(0, 0, 0, 182, 142, h, {t: 'g', r: 8, front: (f) => { for (let z = 11; z < h; z += 34) f.rect(14, z - 3, z < 12 ? 70 : 40, 6, z < 12 ? p.tone : 'g4', 'none', 3) }}), {x, y: 24})
      s.put(p.object, p.tone, x + 12, 42, [158, 104, 164], {z: h, most: 1.6})
    })
    s.road([[36, 220], [570, 220]], 34)
  },
  // Work at a large object, with two things at hand.
  (s, [a, b, c]) => {
    s.plate(506, 440)
    s.road([[118, 344], [118, 242], [360, 242], [360, 208]], 36)
    const z = s.stand(258, 24, 220, 178, '', a.tone); s.put(a.object, a.tone, 272, 34, [192, 152, 208], {z, most: 1.9})
    const h = s.stand(26, 24, 158, 124, '', b.tone); s.put(b.object, b.tone, 36, 32, [134, 100, 144], {z: h})
    s.put('person', 'g', 34, 314, [170, 108, 124])
    const l = s.stand(330, 300, 148, 116, '', c.tone); s.put(c.object, c.tone, 338, 308, [132, 98, 108], {z: l})
  },
]
/** A scene is drawn twice: only the finished drawing tells how large it gets, and with that the smallest letters. */
function build(fn) {
  const first = stage()
  fn(first)
  const s = stage(first.frame().k)
  fn(s)
  return s
}
function topic(objects, n = 0) {
  for (const x of objects) if (!O[x]) throw new Error(`There is no object ${x}. Choose one of: ${Object.keys(O).join(', ')}`)
  return build((s) => TOPIC[n % TOPIC.length](s, objects.slice(0, 3).map((object, i) => ({object, tone: 'abc'[(n + i) % 3]}))))
}
/** objects: three names from OBJECTS, the main one first. n: which topic it is, from 0. */
export function drawTopicArt(objects, n = 0) { return topic(objects, n).svg() }

/** The scenes of the seven chapters, in their order: purpose, one real run, ideas, building blocks, limits and failures, real files, practice. */
export const CHAPTER_SCENES = ['purpose', 'run', 'ideas', 'blocks', 'limits', 'files', 'practice']
/** The same for a document about code: purpose, one real run, the module from outside, ideas, limits, real files, practice. */
export const CODE_SCENES = ['purpose', 'run', 'outside', 'ideas', 'limits', 'files', 'practice']

/** The parts with an object for each: the one the author named, or one that fits the name. */
export function cast(parts) {
  const good = (parts?.length ? parts : [{name: '', tone: 'a'}]).slice(0, 4), used = good.map((p) => p.object).filter((x) => O[x])
  return good.map((p, i) => { const object = O[p.object] ? p.object : objectFor(p.name, used); used.push(object); return {name: p.name, tone: p.tone ?? 'abcd'[i], object} })
}

function scenery(scene, parts, more = {}) {
  if (!SCENES[scene]) throw new Error(`There is no scene ${scene}. Choose one of: ${Object.keys(SCENES).join(', ')}`)
  for (const x of [more.object, ...(parts ?? []).map((p) => p.object)]) if (x && !O[x]) throw new Error(`There is no object ${x}. Choose one of: ${Object.keys(O).join(', ')}`)
  const list = cast(parts)
  return build((s) => SCENES[scene](s, list, more.object))
}

/**
 * An illustration as SVG in the names of the palette.
 * scene: 'cover', one of CHAPTER_SCENES or 'outside'. parts: [{name, tone, object?}], object is a name from OBJECTS.
 * more.object: the object of this chapter, if it is not one of the parts.
 */
export function draw(scene, parts, more = {}) { return scenery(scene, parts, more).svg() }

/**
 * What is wrong with a drawing, an empty list if nothing: [{kind, text}].
 * Call it like draw(scene, parts, more), or for a topic like drawTopicArt(objects, n).
 * kind: 'hidden' a name something stands before, 'small' a name with too small letters, 'shortened' a name that ends with …,
 * 'cut' two things in one place, 'covered' an object that is hardly seen.
 */
export const inspect = (what, ...rest) => (Array.isArray(what) ? topic : scenery)(what, ...rest).faults()

/** One object alone, for a page that shows only it, and for the sheet of all objects. */
export function drawObject(name, tone = 'a', turned = false) { const s = stage(); s.put(name, tone, 0, 0, [400, 400, 400], {turned, most: 2.4}); return s.svg() }
