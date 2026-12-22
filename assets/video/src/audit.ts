/** Looks at the drawn frame and reports what a viewer would see as broken. Runs only from check.mjs. */
import {AREA} from './views'

const visible = (el: Element) => {
  for (let e: Element | null = el; e; e = e.parentElement) if (Number(getComputedStyle(e).opacity) < 0.05) return false
  return true
}
/** The drawn letters, not the element around them: long words stick out of an element without making it wider. */
const letters = (el: Element) => {
  const range = document.createRange()
  range.selectNodeContents(el)
  return range.getBoundingClientRect()
}
const label = (el: Element) => (el.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 40)

export const audit = (): string[] => {
  const out: string[] = []
  const root = document.querySelector('[data-area]')
  if (!root) return ['no scene on screen']
  const zoom = root.getBoundingClientRect().width / AREA.width
  const area = root.getBoundingClientRect()
  const find = (s: string, from: ParentNode = root) => [...from.querySelectorAll(s)].filter(visible)

  for (const el of document.querySelectorAll('[data-text]')) {
    if (!visible(el) || !label(el)) continue
    const r = letters(el)
    const size = parseFloat(getComputedStyle(el).fontSize)
    if (size < 24) out.push(`text ${size}px is too small: "${label(el)}"`)
    const holder = (el.closest('[data-box]') ?? el.closest('[data-title]') ?? root).getBoundingClientRect()
    if (r.left < holder.left - 2 || r.right > holder.right + 2 || r.top < holder.top - 2 || r.bottom > holder.bottom + 2) out.push(`text leaves its box: "${label(el)}"`)
  }
  const boxes = find('[data-box]')
  boxes.forEach((a, i) => {
    const r = a.getBoundingClientRect()
    if (r.left < area.left - 2 || r.right > area.right + 2 || r.top < area.top - 2 || r.bottom > area.bottom + 2) out.push(`box leaves the scene: "${label(a)}"`)
    boxes.slice(i + 1).forEach((b) => {
      const q = b.getBoundingClientRect()
      if (!a.contains(b) && r.left < q.right - 2 && q.left < r.right - 2 && r.top < q.bottom - 2 && q.top < r.bottom - 2) out.push(`boxes overlap: "${label(a)}" and "${label(b)}"`)
    })
  })
  const texts = find('svg text[data-text]')
  texts.forEach((a, i) => {
    const r = a.getBoundingClientRect()
    for (const b of [...texts.slice(i + 1), ...boxes]) {
      const q = b.getBoundingClientRect()
      if (r.left < q.right - 1 && q.left < r.right - 1 && r.top < q.bottom - 1 && q.top < r.bottom - 1) out.push(`label "${label(a)}" runs into "${label(b)}"`)
    }
  })
  const drawn = [...boxes, ...find('[data-text]')].map((x) => x.getBoundingClientRect())
  if (drawn.length) {
    const top = Math.min(...drawn.map((r) => r.top))
    const bottom = Math.max(...drawn.map((r) => r.bottom))
    if ((bottom - top) / zoom < 150) out.push(`only ${Math.round((bottom - top) / zoom)}px of the scene is used: make it larger or merge it with another scene`)
  }
  return out
}
