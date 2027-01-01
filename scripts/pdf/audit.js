// Runs in the browser after rhythm.js. Looks for pages that break the grid or the rhythm, or say nothing at a glance.
document.fonts.ready.then(() => {
  const found = []
  const round = Math.round
  const box = (e) => e.getBoundingClientRect()
  const words = (e) => e.textContent.trim().replace(/\s+/g, ' ').slice(0, 40)
  // The space really taken by letters, icons and pictures, not by the boxes around them.
  const inked = (root) => {
    const rects = []
    const skip = (e) => e.closest('.next')
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
    while (walk.nextNode()) {
      if (!walk.currentNode.nodeValue.trim() || skip(walk.currentNode.parentElement)) continue
      const range = document.createRange()
      range.selectNodeContents(walk.currentNode)
      rects.push(...range.getClientRects())
    }
    root.querySelectorAll('svg, img, .bars i').forEach((e) => skip(e) || rects.push(box(e)))
    return rects.filter((r) => r.width && r.height)
  }

  setRhythm()
  document.querySelectorAll('.notes li').forEach((li) => {
    if (!li.closest('.body').querySelector(`.code [data-mark="${li.dataset.note}"]`)) found.push(`page ${[...document.querySelectorAll('section')].indexOf(li.closest('section')) + 1}: note ${li.dataset.note} has no line in the code`)
  })

  const stats = []
  document.querySelectorAll('section').forEach((page, i) => {
    const say = (text) => found.push(`page ${i + 1} (${words(page.querySelector('h1'))}): ${text}`)
    const at = box(page)
    page.querySelectorAll('*').forEach((e) => {
      const own = [...e.childNodes].some((n) => n.nodeType === 3 && n.nodeValue.trim())
      if (!own || e.closest('svg, .stamp')) return
      const size = parseFloat(getComputedStyle(e).fontSize)
      if (size < 16.9 && !e.closest('code, .code, .dot') || size < 15) say(`text of ${size}px: "${words(e)}"`)
    })
    // Names break only between their words.
    page.querySelectorAll('code').forEach((e) => {
      if (e.closest('pre')) return
      for (const part of e.childNodes) {
        if (part.nodeType !== 3 || /\s/.test(part.data)) continue
        const range = document.createRange(); range.selectNode(part)
        if (new Set([...range.getClientRects()].map((b) => round(b.top))).size > 1) say(`the name is torn in the middle: "${e.textContent}". Give it a wider block or say it in words`)
      }
    })
    page.querySelectorAll('.drawing svg').forEach((svg) => {
      const f = box(svg), v = svg.viewBox.baseVal
      if (!v.width || Math.abs(v.width - f.width) > 1 || Math.abs(v.height - f.height) > 1) say(`the drawing must have the viewBox 0 0 ${round(f.width)} ${round(f.height)}`)
      svg.querySelectorAll('text').forEach((t) => {
        if (parseFloat(getComputedStyle(t).fontSize) < 16.9) say(`text of ${getComputedStyle(t).fontSize} in a drawing: "${words(t)}"`)
        const b = box(t)
        if (b.left < f.left - 1 || b.right > f.right + 1 || b.top < f.top - 1 || b.bottom > f.bottom + 1) say(`text runs out of the drawing: "${words(t)}"`)
      })
    })
    // The rhythm: line heights and boxes on 4, baselines on 4, blocks on 24.
    const lost = (y, step = LINE) => Math.abs(off(y - at.top, step)) > .3
    for (const e of runs(page)) {
      const leading = parseFloat(getComputedStyle(e).lineHeight)
      if (off(leading)) say(`a line height of ${leading}px is not a multiple of 4: "${words(e)}"`)
      if (Math.abs(off(baseline(e))) > .3) say(`the baseline is ${Math.abs(off(baseline(e))).toFixed(1)}px off the 4 px line: "${words(e)}"`)
      const lines = Math.round(e.clientHeight / leading)
      if (e.clientHeight && !e.querySelector('h2, p, small, b, div') && Math.abs(e.clientHeight - lines * leading) > .6) say(`something makes a line higher than ${leading}px: "${words(e)}"`)
    }
    // Texts of one size side by side share a baseline.
    const side = runs(page).filter((e) => e.clientHeight < 40).map((e) => ({e, b: box(e), y: baseline(e), size: parseFloat(getComputedStyle(e).fontSize)}))
    side.forEach((a, n) => side.slice(n + 1).forEach((c) => {
      const gap = Math.abs(a.y - c.y)
      if (a.e.parentElement === c.e.parentElement && a.size === c.size && gap > .5 && gap < 9 && (a.b.right <= c.b.left || c.b.right <= a.b.left)) say(`"${words(a.e)}" and "${words(c.e)}" stand side by side on different baselines`)
    }))
    page.querySelectorAll('.notes li').forEach((li) => {
      const line = page.querySelector(`.code [data-mark="${li.dataset.note}"]`)
      if (line && Math.abs(box(line).top - box(li).top) > 72) say(`note ${li.dataset.note} is ${round(Math.abs(box(line).top - box(li).top) / 24)} lines away from its code: shorten the note above it, or mark a line further down`)
    })
    page.querySelectorAll('.panel, .sheet, .note, .endpoint, .code, .node, .who, .shot > div, .view, .chip, .list.even li, .body tr, .bars i').forEach((e) => {
      const b = box(e)
      if (lost(b.top) || lost(b.bottom)) say(`a box is off the 4 px lines: "${words(e) || e.className}"`)
    })
    page.querySelectorAll('.block').forEach((e) => (lost(box(e).top, BEAT) || lost(box(e).bottom, BEAT)) && say(`block ${e.dataset.size} is off the 24 px beat: "${words(e)}"`))
    // An icon or a logo stands in the middle of its square. Its box is measured, not its ink: a play triangle is heavier on one side on purpose.
    const astray = [...page.querySelectorAll('.chip')].flatMap((e) => {
      const b = box(e), sign = e.querySelector(':scope > svg, :scope > img'), i = sign && box(sign), row = e.closest('li, td, .panel, .node, .who, .note') ?? e.parentElement, of = `"${words(row.querySelector('h1, h2, h3, b, .with span') ?? row)}"`
      if (e.children.length !== 1 || !i?.width || !i.height) return [`beside ${of} there is a square without its icon`]
      const x = (i.left + i.right - b.left - b.right) / 2, y = (i.top + i.bottom - b.top - b.bottom) / 2, far = [Math.abs(x) > 1.5 && `${Math.abs(x).toFixed(1)}px too far ${x < 0 ? 'left' : 'right'}`, Math.abs(y) > 1.5 && `${Math.abs(y).toFixed(1)}px too ${y < 0 ? 'high' : 'low'}`].filter(Boolean)
      return far.length ? [`the icon "${sign.dataset.icon ?? 'logo'}" beside ${of} is not in the middle of its square, but ${far.join(' and ')}`] : []
    })
    if (astray.length) say(astray[0] + (astray.length > 1 ? `. ${astray.length} icons of this page stand like this` : ''))
    const title = page.querySelector('h1')
    if (title.scrollWidth > title.clientWidth + 1) say('the title does not fit on one line')
    const sub = page.querySelector('.sub')
    if (sub && sub.scrollWidth > sub.clientWidth + 1) say('the line under the title does not fit')

    for (const e of page.querySelectorAll('.who')) { const b = box(e), s = [...e.children].map(box); if (Math.min(...s.map((x) => x.left)) - b.left < 8 || b.right - Math.max(...s.map((x) => x.right)) < 8) say(`the name touches its frame, take a shorter one: "${words(e)}"`) }
    const foot = page.querySelector('footer')
    if (foot) { const f = box(foot), out = [...foot.children].find((e) => { const b = box(e); return b.width && (b.right > f.right + 1 || b.height > f.height + 8 || e.scrollWidth > e.clientWidth + 1 && e !== foot.firstElementChild) }); if (out) say(`the line at the bottom does not fit: "${words(out) || out.className}"`) }

    if (page.matches('.cover, .opener')) {
      const w = box(page.querySelector('.words'))
      if (inked(page.querySelector('.words')).some((r) => r.bottom > w.bottom + 1 || r.top < w.top - 1)) say('too much text beside the illustration')
      const art = page.querySelector('.art svg'), a = art.getBBox(), v = art.viewBox.baseVal
      if (v.width && (a.x < v.x - 1 || a.y < v.y - 1 || a.x + a.width > v.x + v.width + 1 || a.y + a.height > v.y + v.height + 1)) say('the illustration is cut off at its edge')
      return
    }
    // Nothing touches or covers anything else: frames and icons keep a distance, texts keep off texts and icons.
    // Only the round arrow between two steps stands on their edges on purpose.
    const frames = [...page.querySelectorAll('.chip, .panel, .sheet, .note, .endpoint, .code, .node, .who, .tag, .shot > div, .view, .dot, .method, .bars i')].filter((e) => !e.closest('.next')).map((e) => ({e, b: box(e)}))
    const lines = []
    const walk = document.createTreeWalker(page.querySelector('.body') ?? page, NodeFilter.SHOW_TEXT)
    while (walk.nextNode()) {
      const n = walk.currentNode, e = n.parentElement
      if (!n.nodeValue.trim() || e.closest('svg, .stamp, .next')) continue
      let home = e
      while (getComputedStyle(home).display.startsWith('inline') && home.parentElement !== page) home = home.parentElement
      const range = document.createRange()
      range.selectNodeContents(n)
      for (const b of range.getClientRects()) if (b.width > 1) lines.push({e, home, b})
    }
    const told = new Set()
    const tell = (a, c, how) => { const key = [a, c].map(words).sort().join() + how; if (!told.has(key)) { told.add(key); say(`${how}: "${words(a) || a.className}" and "${words(c) || c.className}"`) } }
    const near = (a, c) => [Math.max(c.left - a.right, a.left - c.right), Math.max(c.top - a.bottom, a.top - c.bottom)]
    frames.forEach((a, n) => frames.slice(n + 1).forEach((c) => {
      if (a.e.contains(c.e) || c.e.contains(a.e)) return
      const [dx, dy] = near(a.b, c.b), space = Math.max(dx, dy)
      if (space < -.5) tell(a.e, c.e, 'two frames cover each other')
      // Numbers on neighbouring lines of code: the line is 24 px high.
      else if (space < (a.e.matches('.dot') && c.e.matches('.dot') ? 3.5 : 5.5)) tell(a.e, c.e, `two frames stand ${Math.max(0, round(space))}px apart and look glued together, at least 6 are needed`)
    }))
    // The box of a line is higher than its letters, so a quarter of it above and below may meet.
    const letters_ = ({b}) => ({left: b.left, right: b.right, top: b.top + b.height * .25, bottom: b.bottom - b.height * .22})
    lines.forEach((a, n) => lines.slice(n + 1).forEach((c) => {
      if (a.home === c.home) return
      const [dx, dy] = near(letters_(a), letters_(c))
      if (dx < -1 && dy < -1) tell(a.home, c.home, 'two texts cover each other')
    }))
    const signs = [...page.querySelectorAll('.body svg.i')].filter((e) => !e.closest('.next')).map((e) => ({e, b: box(e)}))
    signs.forEach((s) => lines.forEach((l) => { const [dx, dy] = near(s.b, letters_(l)); if (dx < -1 && dy < -1) tell(s.e.parentElement, l.home, 'an icon and a text cover each other') }))
    const listed = page.matches('.contents, .index'), answers = page.dataset.kind === 'answers'
    const body = page.querySelector('.body')
    const area = box(body)
    let taken = 0
    // Programs read the blocks in the order of pages.mjs, so the eye must meet them in the same order.
    const order = [...body.querySelectorAll(':scope > .block')]
    order.slice(1).forEach((b, n) => {
      const a = box(order[n]), c = box(b)
      if (c.top < a.top - 1 || Math.abs(c.top - a.top) < 1 && c.left < a.left) say(`the block "${words(b)}" stands before "${words(order[n])}" but is read after it. Change their order`)
    })
    const levels = [...page.querySelectorAll('h1, h2, h3')].map((h) => Number(h.tagName[1]))
    if (levels[0] !== 1 || levels.some((l, n) => n && (l === 1 || l > levels[n - 1] + 1))) say('the levels of the headings are broken')
    body.querySelectorAll(':scope > *').forEach((block) => {
      const b = box(block), size = block.dataset.size
      const [w, h] = size ? size.split('x').map(Number) : [0, 0]
      taken += w * h
      const left = (b.left - area.left) / 118, top = (b.top - area.top) / 96
      if (!size) say(`a block without a size: "${words(block)}"`)
      if (Math.abs(left - round(left)) > .02 || Math.abs(top - round(top)) > .02 || Math.abs(b.width - (w * 118 - 24)) > 1 || Math.abs(b.height - (h * 96 - 24)) > 1 || b.bottom > area.bottom + 1 || b.right > area.right + 1) say(`block ${size} is off the grid: "${words(block)}"`)
      const ink = inked(block)
      if (!ink.length) return listed || say(`block ${size} is empty`)
      const over = Math.max(...ink.map((r) => r.bottom)) - b.bottom, wide = Math.max(...ink.map((r) => r.right)) - b.right
      if (over > 1) say(`block ${size} is ${round(over)}px too full: "${words(block)}"`)
      else if (wide > 1) say(`block ${size} is ${round(wide)}px too wide: "${words(block)}"`)
      block.querySelectorAll('.panel, .sheet, .note, .endpoint').forEach((frame) => {
        const f = box(frame), inside = inked(frame)
        if (!inside.length) return
        const low = f.bottom - Math.max(...inside.map((r) => r.bottom)), side = f.right - Math.max(...inside.map((r) => r.right))
        if (over <= 1 && low < 6) say(`text touches the lower edge of its frame: "${words(frame)}"`)
        if (side < 6) say(`text touches the right edge of its frame: "${words(frame)}"`)
        // In a row of tiles the longest text decides.
        if (frame.matches('.panel:not(.tight)') && low > 96 && low > f.height * .4) say(`a panel is ${round(low / f.height * 100)}% empty, take fewer rows: "${words(frame)}"`)
      })
      // On paper a frame grows with its text and comes too close to the one below. On a screen it stays, and the text takes its lower margin. One line of the rhythm, 4 px, is not seen.
      block.querySelectorAll('.panel, .sheet, .note, .code').forEach((frame) => {
        const f = box(frame), look = getComputedStyle(frame), inside = [...frame.children].filter((e) => getComputedStyle(e).position !== 'absolute').map((e) => box(e).bottom)
        const more = Math.max(f.bottom, frame.matches('.panel') && inside.length ? Math.max(...inside) + parseFloat(look.paddingBottom) + parseFloat(look.borderBottomWidth) : 0) - b.bottom
        if (more > 4) say(`a frame is ${round(more)}px higher than its block ${size}: "${words(frame)}"`)
      })
      const code = block.querySelector('.code:not(.linked .code)')
      if (code) {
        const low = b.bottom - Math.max(...ink.map((r) => r.bottom))
        // Two pieces of data side by side are as high as the longer one.
        const beside = [...page.querySelectorAll('.block')].some((o) => o !== block && o.querySelector('.code') && Math.abs(box(o).top - b.top) < 2 && Math.abs(box(o).bottom - b.bottom) < 2 && box(o).bottom - Math.max(...inked(o).map((r) => r.bottom)) <= 108)
        // Three lines under a short caption need the third row, although they do not fill it.
        const spare = block.querySelector('figcaption.says') ? 132 : 108
        if (low > spare && !beside) say(`the code leaves ${round(low)}px empty: take ${Math.floor(low / 96)} rows less, or on a ready page show ${Math.floor(low / 24) - 1} more lines of the file`)
      }
      if (!block.querySelector('.panel, .sheet, .note, .endpoint, .map, .seq, .shot, .view, .code, .notes') && h > 1 && !listed) {
        const low = b.bottom - Math.max(...ink.map((r) => r.bottom))
        if (low > 96) say(`block ${size} leaves ${Math.floor(low / 96)} rows empty: "${words(block)}"`)
      }
      block.querySelectorAll('td, .node, .who').forEach((c) => {
        const f = box(c)
        if (inked(c).some((r) => r.right > f.right + 1 || r.bottom > f.bottom + 1 || r.top < f.top - 1)) say(`text leaves its box: "${words(c)}"`)
      })
      block.querySelectorAll('.list.even li, table tr:not(:first-child)').forEach((li) => {
        const f = box(li), r = inked(li)
        if (r.length && Math.min(Math.min(...r.map((x) => x.top)) - f.top, f.bottom - Math.max(...r.map((x) => x.bottom))) < 6) say(`a row is squeezed, take fewer items or shorter text: "${words(li)}"`)
      })
      block.querySelectorAll('.shot img').forEach((img) => {
        const f = box(img), [x, y, w, h] = JSON.parse(img.dataset.crop)
        const iw = img.naturalWidth * w / 100, ih = img.naturalHeight * h / 100
        if (!iw) return say(`no picture ${img.getAttribute('src')}`)
        const scale = Math.min(f.width / iw, f.height / ih)
        if (iw * scale < f.width * .9 || ih * scale < f.height * .9) say(`the screenshot leaves empty edges: crop it to ${(f.width / f.height).toFixed(2)} (width to height), now ${(iw / ih).toFixed(2)}`)
        // An edge of the crop that crosses text or a button has many jumps of brightness along it.
        const canvas = document.createElement('canvas'), pen = canvas.getContext('2d', {willReadFrequently: true})
        canvas.width = img.naturalWidth; canvas.height = img.naturalHeight
        pen.drawImage(img, 0, 0)
        const jumps = (level, flat) => {
          const [a, z] = flat ? [x, x + w].map((v) => round(v / 100 * canvas.width)) : [y, y + h].map((v) => round(v / 100 * canvas.height))
          const {data} = flat ? pen.getImageData(a, level, z - a, 1) : pen.getImageData(level, a, 1, z - a)
          let count = 0
          for (let i = 4; i < data.length; i += 4) if (Math.abs(data[i] + data[i + 1] + data[i + 2] - data[i - 4] - data[i - 3] - data[i - 2]) > 90) count++
          return count
        }
        for (const [name, part, flat] of [['upper', y, true], ['lower', y + h, true], ['left', x, false], ['right', x + w, false]]) {
          const size = flat ? canvas.height : canvas.width, at = Math.min(size - 1, round(part / 100 * size))
          if (part < .5 || part > 99.5 || jumps(at, flat) <= 6) continue
          const clean = (step) => { for (let q = at; q > 0 && q < size; q += step) if (jumps(q, flat) <= 6 && jumps(Math.max(0, Math.min(size - 1, q + 4 * step)), flat) <= 6) return `${((q + 2 * step) / size * 100).toFixed(1)}%`; return null }
          say(`the ${name} edge of the screenshot cuts through text at ${part.toFixed(1)}%. Clean edges: ${[clean(-1), clean(1)].filter(Boolean).join(' or ')}`)
        }
        if (iw / f.width > 2.8) say('the screenshot is too small to read: crop it to the part that matters')
      })
      const labels = [...block.querySelectorAll('.on')], boxes = [...block.querySelectorAll('.node, .who')]
      const meet = (a, c) => a.left < c.right - 1 && a.right > c.left + 1 && a.top < c.bottom - 1 && a.bottom > c.top + 1
      labels.forEach((l, n) => [...boxes, ...labels.slice(n + 1)].forEach((o) => meet(box(l), box(o)) && say(`"${words(l)}" covers "${words(o)}"`)))
      block.querySelectorAll('.map .wire').forEach((w) => {
        const base = box(w.ownerSVGElement), length = w.getTotalLength()
        for (let t = 8; t < length - 10; t += 6) {
          const q = w.getPointAtLength(t), hit = boxes.find((n) => { const r = box(n); return q.x + base.left > r.left + 1 && q.x + base.left < r.right - 1 && q.y + base.top > r.top + 1 && q.y + base.top < r.bottom - 1 })
          if (hit) { say(`an arrow runs through "${words(hit)}"`); break }
        }
      })
      // A label has the background of the page, so it hides every arrow it lies on.
      labels.forEach((l) => {
        const f = box(l)
        const hidden = [...block.querySelectorAll('.map .wire')].find((w) => {
          const base = box(w.ownerSVGElement), length = w.getTotalLength()
          for (let t = 0; t <= length; t += 4) { const q = w.getPointAtLength(t); if (q.x + base.left > f.left + 1 && q.x + base.left < f.right - 1 && q.y + base.top > f.top + 1 && q.y + base.top < f.bottom - 1) return true }
        })
        if (hidden) say(`the words "${words(l)}" cover an arrow`)
      })
      const items = [...block.querySelectorAll('.notes li')]
      if (items.length && box(items[0]).top < b.top - 4) say('the notes do not fit beside the code')
      const rows = Number(block.querySelector('table')?.dataset.rows ?? 0)
      if (rows > 8) say(`a table with ${rows} rows: split it or keep the 8 that matter`)
    })
    if (taken !== 72) say(taken < 72 ? `${72 - taken} of 72 modules are empty` : `the blocks need ${taken} modules, the page has 72`)

    if (listed) return
    const visual = !!page.querySelector('[data-visual]')
    const icons = page.querySelectorAll('.body svg.i').length
    const letters = [...body.querySelectorAll('.block')].filter((b) => !b.querySelector('.code')).reduce((n, b) => n + b.textContent.trim().length, 0)
    if (!visual && icons < 3) say(`text only: ${icons} icons and no picture. Use tiles, steps, a map or a screenshot`)
    if (letters > 1500) say(`${letters} characters are too much for one page: split it`)
    if (!answers) stats.push({n: i + 1, looks: order.map((b) => `${b.dataset.size} ${b.firstElementChild?.className ?? ''}`).join(', '), kind: page.dataset.kind, series: page.dataset.series, visual, code: !!page.querySelector('.code'), asks: !!page.querySelector('.ask'), table: !!page.querySelector('.sheet:not(.matrix)')})
  })

  // Pages of one series show one thing after another, so they may look alike.
  const together = (a, b) => a.series && a.series === b.series
  const rows = []
  for (const s of stats) { const last = rows.at(-1); if (last && last.end === s.n - 1 && together(s, last)) last.end = s.n; else rows.push({...s, end: s.n}) }
  rows.forEach((s, i) => {
    // Pages that show another piece of code each do not look alike, unless everything stands in the same place.
    const three = [rows[i - 2], rows[i - 1], s]
    if (i > 1 && s.kind !== 'code' && !(three.every((x) => x.code) && new Set(three.map((x) => x.looks)).size > 1) && three.every((x) => x.kind === s.kind) && three[1].n === three[0].end + 1 && s.n === three[1].end + 1) found.push(`pages ${three[0].n} to ${s.end}: three pages of the kind "${s.kind}" in a row`)
  })
  // A table that goes on over three pages is one table. Questions come with every chapter and are never a picture.
  const told = stats.filter((s, i) => !s.asks && !(i && (s.table || !s.visual) && together(s, stats[i - 1]))), tables = told.filter((s) => s.table).length, plain = told.filter((s) => !s.visual).length
  if (told.length > 9 && tables > told.length / 4) found.push(`${tables} of ${told.length} pages are tables. Keep it under a quarter: show the rest as tiles, steps, a matrix or a map`)
  if (told.length > 9 && plain > told.length / 2) found.push(`${plain} of ${told.length} pages have no diagram, picture, code or number. Keep it under a half`)
  const out = document.createElement('pre')
  out.id = 'audit'
  out.hidden = true
  out.textContent = JSON.stringify({found, summary: `${stats.length} pages with content: ${stats.length - plain} with a picture, diagram, code or number, ${tables} with a table`})
  document.body.append(out)
  if (document.body.matches('.show-grid')) drawRhythm()
})
