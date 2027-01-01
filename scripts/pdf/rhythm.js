// Runs in the browser before the check and the print. Puts every row, box and baseline on the 4 px lines.
const LINE = 4, BEAT = 24
const top0 = (e) => e.closest('section').getBoundingClientRect().top
const off = (y, step = LINE) => y - Math.round(y / step) * step
// Labels centred in their own small shape: a number in a circle, a badge.
const LABELS = '.dot, .tag, .method, .judge header, .next, .stamp'

/** Every block that holds a line of text, once. */
function runs(root) {
  const found = new Set()
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  const texts = []
  while (walk.nextNode()) if (walk.currentNode.nodeValue.trim() && !walk.currentNode.parentElement.closest('svg, script')) texts.push(walk.currentNode)
  for (const text of texts) {
    let e = text.parentElement
    if (e.closest(LABELS)) continue
    while (getComputedStyle(e).display.startsWith('inline') && !getComputedStyle(e).display.endsWith('flex')) e = e.parentElement
    const css = getComputedStyle(e)
    // Text right inside a flex or painted box gets a box of its own, so that only the text moves.
    if (/flex|grid/.test(css.display) || css.backgroundImage !== 'none') {
      let inner = text
      while (inner.parentElement !== e) inner = inner.parentElement
      if (inner === text || css.backgroundImage !== 'none') {
        const wrap = document.createElement('span')
        wrap.style.display = 'block'
        if (css.backgroundImage !== 'none') { while (e.firstChild) wrap.append(e.firstChild); e.append(wrap) }
        else { inner.replaceWith(wrap); wrap.append(inner) }
        e = wrap
      } else e = inner
    }
    found.add(e)
  }
  return [...found]
}

/** The baseline of the first line, from the top of the page. */
function baseline(e) {
  const probe = document.createElement('i')
  probe.style.cssText = 'display:inline-block;width:0;height:0'
  e.prepend(probe)
  const y = probe.getBoundingClientRect().bottom - top0(e)
  probe.remove()
  return y
}

/** A row of tiles in which the text of one takes the lower margin gets its sign beside the title, all of them, so that their titles stay on one line. */
function tighten() {
  document.querySelectorAll('.body').forEach((body) => {
    const rows = {}
    body.querySelectorAll('.tile:not(.wide), .steps > li').forEach((e) => (rows[Math.round(e.getBoundingClientRect().top)] ??= []).push(e))
    for (const row of Object.values(rows)) if (row.some((e) => {
      const inner = e.querySelector(':scope > .in')?.getBoundingClientRect(), css = getComputedStyle(e)
      return inner && inner.bottom + parseFloat(css.paddingBottom) + parseFloat(css.borderBottomWidth) > e.closest('.block').getBoundingClientRect().bottom + 1
    })) row.forEach((e) => e.classList.add('tight'))
  })
}

function setRhythm() {
  tighten()
  // Equal rows, whole steps of 8, so that what is centred in them stays on a line of 4.
  const fill = (e, free, count) => e.style.setProperty('--row', Math.max(BEAT, Math.floor(free / count / 8) * 8) + 'px')
  document.querySelectorAll('.list.even').forEach((e) => fill(e, e.clientHeight, e.children.length))
  document.querySelectorAll('.sheet table').forEach((e) => fill(e, e.parentElement.clientHeight - 14 - 48, e.rows.length - 1))
  document.querySelectorAll('.bars').forEach((e) => fill(e, e.clientHeight, e.querySelectorAll('i').length))

  // Notes stand next to their lines of code.
  document.querySelectorAll('.notes').forEach((notes) => {
    const box = (e) => e.getBoundingClientRect(), all = [...notes.children]
    let free = 0
    for (const li of all) {
      const line = notes.closest('.body').querySelector(`.code [data-mark="${li.dataset.note}"]`)
      const top = Math.max(free, line ? box(line).top - box(notes).top : 0)
      li.style.top = top + 'px'
      free = top + box(li).height + 8
    }
    let floor = box(notes).height
    for (const li of all.reverse()) {
      li.style.top = Math.min(parseFloat(li.style.top), floor - box(li).height) + 'px'
      floor = parseFloat(li.style.top) - 8
    }
  })

  const move = (e, d) => { if (Math.abs(d) > .01) e.style.translate = `0 ${-d}px` }
  document.querySelectorAll('section :is(.chip, svg.i, .bars i)').forEach((e) => {
    if (!e.closest('.brand') && !e.parentElement.closest('.chip, ' + LABELS)) move(e, off(e.getBoundingClientRect().top - top0(e)))
  })
  const texts = [...document.querySelectorAll('section')].flatMap(runs)
  const shifts = texts.map((e) => off(baseline(e)))
  texts.forEach((e, i) => move(e, shifts[i]))
}

/** npm run grid: the 4 px lines, the 24 px beat and the columns over every page. */
function drawRhythm() {
  const lines = (step) => Array.from({length: Math.floor(960 / step)}, (_, i) => i * step).map((y) => `M0 ${y + .5}H1536`).join('')
  const svg = `<svg class="rhythm" width="1536" height="960">${Array.from({length: 12}, (_, i) => `<rect x="${72 + i * 118}" width="94" height="960" fill="#e11d48" opacity=".07"/>`).join('')}<path d="${lines(LINE)}" stroke="#e11d48" opacity=".13"/><path d="${lines(BEAT)}" stroke="#e11d48" opacity=".5"/></svg>`
  document.querySelectorAll('section').forEach((page) => page.insertAdjacentHTML('beforeend', svg))
}
