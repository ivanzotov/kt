// Is the page logical? Only what can be proved from the page itself, the settings and the code.
// Every rule here has an answer to "why is it wrong", and the message says it.

import {hasWords, iconsFor} from './signs.mjs'
import {skill} from './skill.mjs'

const PARTS = ['a', 'b', 'c', 'd'], STATUS = ['good', 'warn', 'bad']
const VERDICT = ['check-circle', 'warning', 'warning-circle', 'x-circle']
const SHARES = {
  half: [[/почти половин|(almost|nearly) half/iu, .4, .5], [/больше половин|более половин|more than half|over half/iu, .5, 1], [/половин|\bhalf\b/iu, .42, .58]],
  third: [[/треть|\bthird\b/iu, .28, .39]], quarter: [[/четверт|\bquarter\b/iu, .2, .3]],
}
const RULES = {
  colour: 'a colour of a part means only this part', icon: 'an icon of a part means only this part', number: 'an icon shows what a title names, a number does not', parts: 'an overview shows every part', order: 'the parts stand in one order everywhere',
  reply: 'an answer returns to the one who asked', sum: 'numbers of one chart add up', count: 'one name means one number', failure: 'a failure page shows a failure, in the order of time',
  rank: 'a ranked list goes from the worst down', story: 'the reader sees the whole before the details and the usual path before the failure', cross: 'arrows do not cross', status: 'the reader must see whether something bad is a problem to repair or meant this way', sign: 'an icon is read together with the title above the text', twins: 'different things on a page have different icons',
}

/** Two arrows that cross or lie on each other, unless they leave or enter the same node. */
export function crossings(lines) {
  const parts = (l) => l.points.slice(1).map((q, i) => [l.points[i], q])
  const found = []
  lines.forEach((p, i) => lines.slice(i + 1).forEach((q) => {
    if (p.from === q.from || p.to === q.to) return
    const hit = parts(p).some(([a, b]) => parts(q).some(([c, d]) => {
      const x = [Math.max(Math.min(a[0], b[0]), Math.min(c[0], d[0])), Math.min(Math.max(a[0], b[0]), Math.max(c[0], d[0]))]
      const y = [Math.max(Math.min(a[1], b[1]), Math.min(c[1], d[1])), Math.min(Math.max(a[1], b[1]), Math.max(c[1], d[1]))]
      return x[0] <= x[1] && y[0] <= y[1]
    }))
    if (hit) found.push([p, q])
  }))
  return found
}

/** advise: for what could be better and deceives nobody, like an icon that is not the best one.
    pages: with data, what the blocks noted while they were drawn. Returns the rules that were really tested, with the number of tests. */
export function checkLogic({pages, project, found, say, advise = () => {}, plain, strict}) {
  const parts = Object.entries(project.parts ?? {}), tones = parts.map(([, x]) => x.tone), tested = {}
  const low = (s) => String(s ?? '').replace(/[`*]/g, '').toLowerCase()
  const nameOf = (tone) => parts.find(([, x]) => x.tone === tone)?.[0]
  const first = {}
  for (const p of pages) {
    const title = p.texts?.find((t) => t.kind === 'title')?.raw ?? p.title
    const wrong = (rule, text) => { if (!(title in (project.style ?? {}))) say('logic', `page ${p.number} (${plain(p.title).slice(0, 40)}): ${text}. Why: ${RULES[rule]}. If the page is right this way, give the reason in style of project.json under the title of the page`) }
    const test = (rule, ok, text) => { tested[rule] = (tested[rule] ?? 0) + 1; if (!ok) wrong(rule, text) }
    const better = (rule, ok, text) => { tested[rule] = (tested[rule] ?? 0) + 1; if (!ok && !(title in (project.style ?? {}))) advise(`page ${p.number} (${plain(p.title).slice(0, 40)}): ${text}`) }
    const all = (kind) => (p.data ?? []).filter((x) => x.kind === kind)

    for (const {icon, tone} of all('chip')) {
      // A number says nothing about a thing. It may only be a rank, or a mark that is found again on a screen.
      if (icon?.startsWith?.('number-circle')) test('number', ['priorities', 'beforeAfter'].includes(p.pattern), 'a number stands in the place of an icon. Take an icon that shows what the title names')
      if (PARTS.includes(tone)) test('colour', tones.includes(tone), `the tone "${tone}" is the colour of no part in project.json. Use none, or good, warn, bad for a verdict`)
      const owner = parts.find(([, x]) => x.icon === icon)
      if (owner) test('icon', tone === owner[1].tone || STATUS.includes(tone), `the icon "${icon}" belongs to the part "${owner[0]}", here it stands for something else. Take another icon, or the tone "${owner[1].tone}" if it is about this part`)
    }
    // The icon and the title say the same.
    if (!p.id?.startsWith('answers')) for (const {title: head, icon, text, tone} of all('sign')) {
      const brand = icon.startsWith('logo:') && icon.slice(5), owner = parts.find(([n]) => low(n) === low(head))
      // A number, the user of the example and the sign of a verdict stand for themselves.
      // The sign of a wrong belief stands beside the truth too. Or somebody chose it for this title, it is the sign of a danger that stands beside its answer too, or the title is only a value like "5 minutes".
      if (p.pattern === 'myths' || project.signs?.[head] === icon || /^\d/.test(plain(head)) || p.id === 'safety' && all('sign').some((x) => x.title !== head && x.icon === icon && (project.signs?.[x.title] === icon || iconsFor(x.title, project.language, project.icons).includes(icon)))) continue
      if (owner || icon.startsWith('number-circle') || icon === 'user' && Object.keys(project.example ?? {}).some((n) => head.includes(n)) || VERDICT.includes(icon) && STATUS.includes(tone)) continue
      const fit = iconsFor(head, project.language, project.icons), name = plain(head)
      if (brand) test('sign', low(head).includes(low(brand)), `the title "${name}" stands beside the logo of ${brand} and does not name it. Name it in the title, or write null instead of the icon`)
      else if (fit.length) better('sign', fit.includes(icon), `the title "${name}" stands beside the icon "${icon}". Icons that fit this title: ${fit.slice(0, 4).join(', ')}. Write null and the skill takes the first`)
      else if (hasWords(icon)) better('sign', !iconsFor(text, project.language).includes(icon), `the icon "${icon}" fits the text, but not the title "${name}". Name the same thing in the title, or take an icon for the title`)
    }
    // The usual pages with a meaning of their own: the marks, the assessment, the codes of an answer, "Known problem" at a glance.
    if (!['legend', 'assessment', 'request', 'essentials', 'operations', 'meet'].includes(p.pattern) && !p.id?.startsWith('answers')) {
      const how = "Write status: 'problem' (it is so today and should be repaired), 'open' (nobody has said whether it is meant), ['intended', 'docs/decisions.md:12'] (where it was decided) or 'solved' (it was so before)"
      if (p.pattern === 'failure' || all('steps').some((s) => s.steps.some((x) => x?.tone === 'bad'))) test('status', p.status, `the page shows something going wrong and does not say whether that is a problem or meant. ${how} in the options of the page`)
      else if (!p.status && all('bare').length) test('status', false, `${all('bare').map((x) => `"${plain(x.title).slice(0, 40)}"`).join(', ')}: marked as bad, but the reader cannot see whether it is a problem or meant. ${how}, for each item, for the panel or for the whole page`)
      else if (p.status) test('status', true)
    }
    const tiles = all('tile')
    // An icon that is still open, null, is asked for by its card.
    if (tiles.length > 1) for (const [i, t] of tiles.filter((x) => x.icon !== 'null').entries()) { const twin = tiles.filter((x) => x.icon !== 'null').slice(0, i).find((x) => x.icon === t.icon && !x.icon.startsWith('logo:')); test('twins', !twin, `"${plain(twin?.title ?? '')}" and "${plain(t.title)}" have the same icon`) }

    for (const m of all('map')) {
      const shown = tones.filter((t) => m.nodes.some((n) => n.tone === t)), missing = tones.filter((t) => !shown.includes(t))
      // A map that shows most of the parts looks like the whole module.
      if (tones.length > 1 && (!first.map || shown.length > tones.length / 2)) test('parts', !missing.length, `the map leaves out ${missing.map((t) => `"${nameOf(t)}"`).join(', ')}`)
      const pairs = crossings(m.lines)
      test('cross', !pairs.length, pairs.length ? `the arrows ${pairs[0].map((l) => `${l.from} → ${l.to}`).join(' and ')} cross or lie on each other. Move a node` : '')
      first.map ??= p
    }
    for (const s of all('sequence')) {
      const open = []
      s.calls.forEach(([from, to, words, back], i) => {
        if (back === 'event') return
        if (!back) return open.push([from, to])
        const at = open.findLastIndex(([a, b]) => a === to && b === from)
        test('reply', at >= 0, `call ${i + 1} ("${plain(String(words))}") returns from ${from} to ${to}, but ${to} never asked ${from}. If it is a notification and not an answer, write 'event' instead of 'back'`)
        if (at >= 0) open.splice(at, 1)
      })
      const met = [...new Set(s.calls.flatMap(([a, b]) => [a, b]))], people = s.people.filter((x) => met.includes(x))
      test('reply', people[0] === s.calls[0]?.[0], `the first call comes from "${s.calls[0]?.[0]}", so its column stands on the left`)
      first.path ??= p
    }
    for (const b of all('bars')) {
      const values = b.items.map((x) => x.value), sum = values.reduce((x, y) => x + y, 0), most = Math.max(...values)
      const claimed = b.total.filter((n) => n > most)
      for (const n of claimed) test('sum', Math.abs(n - sum) <= Math.max(1, n * .005), `the title names ${n}, but the bars add up to ${sum}. Add the missing part, or name what the bars show`)
      const marked = b.items.filter((x) => PARTS.includes(x.tone)).map((x) => tones.indexOf(x.tone)), falling = values.every((v, i) => !i || v <= values[i - 1])
      if (marked.length > 1) test('order', falling || marked.every((v, i) => !i || v >= marked[i - 1]), 'the bars follow neither their size nor the order of parts in project.json')
      const claim = Object.values(SHARES).flatMap((list) => list.filter(([re]) => re.test(plain(p.title))).slice(0, 1))
      for (const [re, from, to] of claim) if (sum) test('sum', values.some((v) => v / sum >= from && v / sum <= to), `the title says "${plain(p.title).match(re)[0]}", but the shares are ${values.map((v) => Math.round(v / sum * 100) + '%').join(', ')}`)
    }
    for (const f of all('parts')) {
      const at = f.names.map((n) => parts.findIndex(([name]) => low(name) === low(n)))
      test('parts', parts.every((_, i) => at.includes(i)), `${parts.filter((_, i) => !at.includes(i)).map(([n]) => `"${n}"`).join(', ')} is missing`)
      test('order', at.every((v, i) => !i || v > at[i - 1]), `the parts stand in another order than in project.json: ${parts.map(([n]) => n).join(', ')}`)
    }
    if (p.pattern === 'failure') for (const s of all('steps')) {
      test('failure', s.steps.some((x) => ['bad', 'warn'].includes(x.tone)), 'no step of the failure has the tone bad or warn, so nothing fails')
      const times = s.steps.map((x) => String(x.when ?? '').match(/^\d{1,2}:\d{2}(:\d{2})?$/)?.[0]?.padStart(8, '0')).filter(Boolean)
      if (times.length > 1) test('failure', times.every((t, i) => !i || t >= times[i - 1]), 'the times of the steps go back')
      first.failure ??= p
    }
    for (const r of all('ranks')) { const n = r.tones.map((t) => ({bad: 0, warn: 1}[t] ?? 2)); test('rank', n.every((v, i) => !i || v >= n[i - 1]), 'a less serious problem stands above a more serious one') }
    if (p.pattern === 'tree') first.tree ??= p
    if (p.pattern === 'firstFiles' || (p.kinds?.includes('code') && !skill.early?.(p))) first.file ??= p
    if (p.pattern === 'size') first.size ??= p
    // The usual path is told by code, or by a step of the run.
    if (p.kinds?.includes('code') || skill.early?.(p)) first.path ??= p
    if (p.kinds?.includes('code') || p.kinds?.includes('sequence')) first.detail ??= p
    if (p.pattern === 'glossary') first.glossary ??= p
    if (p.pattern === 'priorities') first.priorities ??= p
  }
  const before = (a, b, text) => {
    if (!first[a] || !first[b]) return
    tested.story = (tested.story ?? 0) + 1
    if (first[a].number > first[b].number && !(plain(first[b].title) in (project.style ?? {}))) say('logic', `page ${first[b].number} (${plain(first[b].title).slice(0, 40)}) stands before page ${first[a].number} (${plain(first[a].title).slice(0, 40)}): ${text}. Why: ${RULES.story}`)
  }
  if (strict) {
    before('map', 'detail', 'show who takes part before the details'); before('size', 'tree', 'say how big the module is, then show its files'); before('tree', 'file', 'show where the files are before a file is named to read'); before('glossary', 'detail', 'explain the words before the details')
    before('path', 'failure', 'show how it works before how it fails'); before('failure', 'priorities', 'show the failure before the list of repairs')
  }
  // The survey and a fact of the same name are two answers to one question.
  for (const [name, value] of Object.entries({files: found.files, lines: found.lines, endpoints: found.endpoints.length, tables: found.tables.length})) if (name in (project.facts ?? {})) {
    const mine = Number(String(found.own?.[name] ?? '').replace(/[^\d]/g, ''))
    tested.count = (tested.count ?? 0) + 1
    if (mine !== value) say('logic', `the fact {${name}} counts ${mine}, the survey counts ${value} for the whole module. Remove the fact, or name what it really counts, like {board_${name}}. Why: ${RULES.count}`)
  }
  return Object.entries(tested).map(([rule, n]) => `${RULES[rule]}: ${n}`)
}
