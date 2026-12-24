// Runs inside the finished HTML document, in a frame with the rules of a preview or in a plain browser window.
// Goes through every page the way a reader does and reports what does not work.
(async () => {
  const found = [], say = (text) => found.push(text), kt = document.querySelector('.kt')
  const all = (s, from = kt) => [...from.querySelectorAll(s)], seen = (e) => e.getClientRects().length > 0
  const tick = () => new Promise((done) => setTimeout(done, MODE === 'preview' ? 0 : 20))
  const words = (e) => e.textContent.trim().replace(/\s+/g, ' ').slice(0, 40)
  const key = (k, on = kt) => on.dispatchEvent(new KeyboardEvent('keydown', {key: k, bubbles: true, cancelable: true}))
  let count = 0
  try {
    await document.fonts.ready
    const ids = new Set([...document.querySelectorAll('[id]')].map((e) => e.id))
    if (ids.size !== document.querySelectorAll('[id]').length - document.querySelectorAll('defs [id^="to-"]').length + new Set([...document.querySelectorAll('defs [id^="to-"]')].map((e) => e.id)).size) say('two things in the document have the same id')
    for (const a of all('a[href^="#"]')) if (!ids.has(a.getAttribute('href').slice(1))) say(`a link leads nowhere: "${words(a)}" to ${a.getAttribute('href')}`)
    if (all('.page').filter(seen).length !== 1) say(`${all('.page').filter(seen).length} pages are shown at the start instead of one`)
    for (const doc of all('.doc')) {
      const pages = all('.page', doc), first = all('.which a').find((a) => a.getAttribute('href') === '#' + pages[0].id && seen(a))
      if (first) { first.click(); await tick() }
      for (const [i, page] of pages.entries()) {
        count++
        const shown = all('.page').filter(seen), where = `${doc.dataset.version}, page ${i + 1} (${words(page.querySelector('h1'))})`
        if (shown.length !== 1 || shown[0] !== page) { say(`${where}: "next" does not lead to it`); break }
        const main = page.closest('.main'), current = all('.side a', doc).filter((a) => getComputedStyle(a).fontWeight === '600')
        if (all(`.side a[href="#${page.id}"]:not(.ch)`, doc).length && current.length !== 1) say(`${where}: ${current.length} places are marked in the contents instead of one`)
        const bar = doc.querySelector('.bar'), arrow = all('.step', doc).find(seen)
        if (!arrow || arrow.getBoundingClientRect().right > bar.getBoundingClientRect().right + 1) say(`${where}: the bar above the page is too long, the arrows do not fit`)
        // The document has its own type around the pages. None of it may get into them.
        const small = all('section :is(p, b, small, li, td, th, h2, div, span)', page).find((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && !e.closest('svg, .code, .dot, code') && parseFloat(getComputedStyle(e).fontSize) < 16.9)
        if (small) say(`${where}: text of ${getComputedStyle(small).fontSize}: "${words(small)}"`)
        if (main.scrollWidth > main.clientWidth + 1) say(`${where}: ${main.scrollWidth - main.clientWidth}px stick out to the right`)
        // The pages were checked before they came into the document. Here a text may only be wider than its block if a style around the page got into it.
        if (MODE !== 'phone') for (const b of all('.body > .block', page)) {
          const own = b.getBoundingClientRect(), walk = document.createTreeWalker(b, NodeFilter.SHOW_TEXT), range = document.createRange()
          while (walk.nextNode()) {
            if (!walk.currentNode.data.trim() || walk.currentNode.parentElement.closest('svg, details:not([open]) > div')) continue
            range.selectNodeContents(walk.currentNode)
            const r = range.getBoundingClientRect()
            if (r.width && (r.right > own.right + 2 || r.bottom > own.bottom + 2)) { say(`${where}: text leaves its block: "${walk.currentNode.data.trim().slice(0, 40)}"`); break }
          }
        }
        if (MODE !== 'phone') {
          const sheet = page.querySelector('section').getBoundingClientRect(), fit = page.querySelector('.fit').getBoundingClientRect(), scale = sheet.width / 1536
          if (!(scale > .69)) say(`${where}: the page is drawn at ${scale.toFixed(2)} of its size`)
          // The margins of the PDF, 72 of 1536, are there on every side.
          if (['left', 'top', 'right', 'bottom'].some((s) => Math.abs(sheet[s] - fit[s]) > 1)) say(`${where}: the margins of the page are cut`)
        } else {
          const blocks = all('.body > .block', page).map((e) => e.getBoundingClientRect())
          if (blocks.some((b, n) => n && b.top < blocks[n - 1].bottom - 1)) say(`${where}: blocks cover each other on a phone`)
          for (const b of all('.body > .block', page)) {
            const own = b.getBoundingClientRect(), walk = document.createTreeWalker(b, NodeFilter.SHOW_TEXT), range = document.createRange()
            while (walk.nextNode()) {
              if (!walk.currentNode.data.trim() || walk.currentNode.parentElement.closest('svg, details:not([open]) > div')) continue
              range.selectNodeContents(walk.currentNode)
              const r = range.getBoundingClientRect()
              if (r.width && (r.bottom > own.bottom + 1 || r.right > own.left + b.scrollWidth + 1)) { say(`${where}: text leaves its block on a phone: "${walk.currentNode.data.trim().slice(0, 40)}"`); break }
            }
          }
        }
        const logo = page.querySelector('img.logo'), side = logo?.getBoundingClientRect()
        if (logo?.naturalHeight && Math.abs(side.width / side.height / (logo.naturalWidth / logo.naturalHeight) - 1) > .03) say(`${where}: the logo is stretched`)
        for (const d of all('.told', page)) {
          d.querySelector('summary').click()
          const panel = d.closest('.ask').getBoundingClientRect(), text = d.querySelector('div')
          if (!d.open || !seen(text)) say(`${where}: an answer does not open`)
          else if (text.scrollHeight > text.clientHeight + 1 || text.getBoundingClientRect().bottom > panel.bottom + 1) say(`${where}: the answer is too long for its place: "${words(text)}"`)
          d.open = false
        }
        if (i < pages.length - 1) { i % 2 ? key('ArrowRight') : all('.step a[rel=next]', doc).find(seen)?.click(); await tick() }
      }
      key('ArrowLeft'); await tick()
      if (pages.length > 1 && !seen(pages.at(-2))) say(`${doc.dataset.version}: the left arrow key does not lead back`)
      const field = doc.querySelector('.side input'), links = all('.side a', doc), last = links.at(-1), left = () => links.filter((a) => !a.hidden).length
      const ask = async (text) => { field.value = text; field.dispatchEvent(new Event('input', {bubbles: true})); await tick() }
      await ask(words(last.querySelector('span')).slice(0, 30))
      if (last.hidden || left() === links.length) say(`${doc.dataset.version}: the search does not find "${words(last.querySelector('span'))}"`)
      await ask('zzqx')
      if (left() || doc.querySelector('.side p').hidden) say(`${doc.dataset.version}: the search does not say that nothing was found`)
      await ask('')
      if (left() !== links.length) say(`${doc.dataset.version}: the contents stay cut after the search`)
    }
    const out = all('a[href^="https:"]')[0]
    if (out && MODE === 'preview') {
      out.click(); await tick()
      if (kt.querySelector('.away').hidden || kt.querySelector('.away input').value !== out.getAttribute('href')) say('a link to another site shows no address in a preview')
    }
    // A font that no page uses is never asked for, so it is asked for here: a short document may have no code.
    await Promise.allSettled([...document.fonts].map((f) => f.load()))
    for (const name of new Set([...document.fonts].map((f) => f.family.replace(/["']/g, '')))) if (![...document.fonts].some((f) => f.family.replace(/["']/g, '') === name && f.status === 'loaded')) say(`the font ${name} does not load`)
    for (const e of all('img')) if (!e.naturalWidth) say(`a picture does not load: ${e.alt.slice(0, 40)}`)
  } catch (e) { say(`the check stopped: ${e.message}`) }
  const result = {mode: MODE, count, found: [...new Set([...found, ...window.broken])]}
  document.getElementById('audit').textContent = JSON.stringify(result)
  if (MODE === 'phone') parent.document.getElementById('audit').textContent = JSON.stringify(result)
})()
