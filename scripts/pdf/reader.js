// What the HTML document does by itself. reader.mjs puts these parts into onclick, onkeydown and oninput of the whole document,
// because a preview like the one of GitHub does not run <script>. So: no functions shared through a script, no other files, and
// everything important (the pages, the contents, the answers) also works without any of this.

// == shared
const kt = this, all = (s, from = kt) => [...from.querySelectorAll(s)], seen = (e) => e.getClientRects().length > 0
// A sandbox without an origin does not keep an address, so there the page is marked instead.
const boxed = self.origin === 'null' && location.protocol !== 'file:'
const doc = all('.doc').find(seen)
const go = (id) => {
  const goal = document.getElementById(id), page = goal && goal.closest('.page')
  if (!page) return
  if (boxed) { all('.page.shown').forEach((e) => e.classList.remove('shown')); page.classList.add('shown') } else location.hash = id
  for (const e of all('.fold')) if (matchMedia('(max-width: 1359px)').matches) e.checked = false
  all('.main').forEach((e) => { e.scrollTop = 0 })
}

// == click
const away = kt.querySelector('.away'), link = event.target.closest('a[href]')
if (!event.target.closest('.away')) away.hidden = true
if (link) {
  const to = link.getAttribute('href')
  if (to[0] === '#') { event.preventDefault(); go(to.slice(1)); kt.focus({preventScroll: true}) }
  else if (boxed) { event.preventDefault(); away.hidden = false; const box = away.querySelector('input'); box.value = to; box.select() }
}

// == key
if (event.ctrlKey || event.metaKey || event.altKey) return
const field = doc.querySelector('.side input'), step = all('.step', doc).find(seen), typing = event.target.matches('input:not(.fold)')
const press = (rel) => { const a = step.querySelector('a[rel=' + rel + ']:not([aria-disabled])'); if (a) { event.preventDefault(); go(a.getAttribute('href').slice(1)) } }
if (event.key === 'Escape') { kt.querySelector('.away').hidden = true; field.value = ''; field.dispatchEvent(new Event('input', {bubbles: true})); kt.focus() }
else if (typing) { if (event.key === 'Enter') { const a = all('.side a', doc).find(seen); if (a) { go(a.getAttribute('href').slice(1)); kt.focus() } } }
else if (event.key === 'ArrowRight' || event.key === 'PageDown') press('next')
else if (event.key === 'ArrowLeft' || event.key === 'PageUp') press('prev')
else if (event.key === '/') {
  event.preventDefault()
  if (!seen(field)) { const fold = doc.querySelector('.fold'); fold.checked = !fold.checked }
  field.focus()
}

// == input
if (!event.target.matches('.side input')) return
const flat = (s) => s.toLowerCase().replace(/\s+/g, ' ').replace(/ё/g, 'е')
const asked = flat(event.target.value).trim()
let found = 0
for (const a of all('.side a', doc)) {
  a.querySelector('small')?.remove()
  const page = document.getElementById(a.getAttribute('href').slice(1))
  // Icons and drawings have no words to find.
  if (!page.words) {
    const texts = [], walk = document.createTreeWalker(page.querySelector('section'), NodeFilter.SHOW_TEXT)
    while (walk.nextNode()) if (!walk.currentNode.parentElement.closest('svg, footer, details')) texts.push(walk.currentNode.data)
    page.words = texts.join(' ').replace(/\s+/g, ' ').trim()
  }
  const at = asked ? flat(page.words).indexOf(asked) : -1
  a.hidden = Boolean(asked) && at < 0
  if (at < 0) continue
  found++
  // The title stands above already.
  if (at < a.querySelector('span').textContent.length) continue
  const quote = document.createElement('small')
  quote.textContent = (at > 24 ? '…' : '') + page.words.slice(Math.max(0, at - 24), at + asked.length + 40).trim() + '…'
  a.append(quote)
}
doc.querySelector('.side p').hidden = !asked || found > 0
