// Ready pages for the topics that every document has. The arrangement, the icons and the headings are fixed here,
// the content comes from pages.mjs. Everything else is built freely from the blocks of kit.mjs.
// Every ready page is called as: name('Title', {from, proof, id, sub}, {its data}).
import {skill} from './skill.mjs'

const NUMBERS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'].map((n) => 'number-circle-' + n)

/** How many more rows a line of code takes beside its notes, because it is too long for one. */
export const brokenRows = (line) => Math.floor(Math.max(0, line.trimEnd().length - 1) / 82)

export function makePatterns({blocks, words, project, take, count, problem, pages, claims, used, record, sign, source, look, binding, screenOf}) {
  const {page, tree, tile, list, panel, note, table, matrix, key, stat, bars, steps, tech, code, example, notes, endpoint, judge, ask} = blocks
  const parts = project.parts ?? {}
  const remark = (n) => n ? [[12, 1, note(...[].concat(n))]] : []
  /** [[icon, title, text, tone, status], ...] */
  const rows = (what, items, least, most, t) => list(count(what, items, least, most, 'items').map(([icon, title, text, own, status]) => [icon, {title, text, ...(status && {status})}, own ?? t]), {tone: t, even: true})
  const ready = (name, needed, optional, build) => (title, options, data) => {
    const d = Array.isArray(needed) ? take(name, data, needed, optional) : data
    // Reference pages have the same title in every document, so that the contents read like contents.
    let usual = words.titles?.[name]
    const chapter = pages.filter((p) => p.kind === 'opener').length
    if (usual && chapter && ['questions', 'assessment'].includes(name)) usual += `. ${words.chapter} ${chapter}`
    const again = pages.filter((p) => p.pattern === name && p.title.startsWith(usual)).length
    if (usual && again) usual += `, ${again + 1}`
    if (usual && title && title !== usual && !(title in (project.style ?? {}))) problem('style', `${name}: write null instead of "${title}", the usual title is "${usual}". If yours is better, give the reason in style of project.json`)
    // Nobody can look up what newcomers think, unless a source says it.
    const guessed = name === 'myths' && !d?.source ? {from: [...new Set(['idea', ...[].concat(options?.from ?? [])])]} : name === 'analogy' && {from: ['idea'], sub: `${words.likeIs}: ${d?.like ?? ''}`}
    page(title || usual || '', {...(words.leads?.[name] && {lead: words.leads[name]}), ...(name === 'meet' && {sub: words.madeUp, from: ['idea']}), ...options, ...guessed}, ...build(d))
    if (name === 'tree') pages.at(-1).id ??= 'tree'
    if (usual && !title) for (const t of pages.at(-1).texts) if (t.kind === 'title') t.fixed = true
    if (name === 'sheet') for (const t of pages.at(-1).texts) t.fixed = true
    // A wrong belief is quoted, not claimed.
    // Two columns that answer each other look like no other page.
    if (['myths', 'analogy'].includes(name)) pages.at(-1).kind = name
    const aside = (list, what) => { const own = new Set(list.map(String)); for (const t of pages.at(-1).texts) if (own.has(t.raw)) t.aside = what }
    if (name === 'myths') aside((Array.isArray(d.rows) ? d.rows : []).map((r) => r?.[0]), 'a wrong belief')
    // What a comparison says about the everyday thing cannot be looked up in the code. Where it ends is a claim like any other.
    if (name === 'analogy') aside([`${words.likeIs}: ${d.like}`, ...(Array.isArray(d.same) ? d.same : []).flatMap((x) => Array.isArray(x) ? x.slice(1, 3) : [])], 'a comparison')
    Object.assign(pages.at(-1), {pattern: name}, name === 'glossary' && {explains: [...pages.at(-1).explains, ...(d.words ?? []).map((w) => w[1])]}, name === 'meet' && {example: true, from: []})
  }

  /** A recorded screen is a proof by itself. */
  const seenBy = (names) => names.every((n) => screenOf(n)?.recorded && !screenOf(n).sketch) ? {from: ['run'], proof: names} : {from: ['read']}

  return {
    /** What the colours and marks mean. parts: {part: text}, grades: [good, better, change], origins: {run, read, plan, idea...: text}, note: [icon, text] */
    legend: ready('legend', ['parts', 'grades', 'origins'], ['note'], (d) => [
      [4, (record('parts', {names: Object.keys(d.parts ?? {})}), d.note ? 5 : 6), panel({icon: 'package', tone: 'none', title: words.parts}, rows('legend parts', Object.entries(d.parts ?? {}).map(([name, text]) => {
        if (!parts[name]) problem('parts', `legend: there is no part "${name}" in parts of project.json. Parts: ${Object.keys(parts).join(', ')}`)
        return [parts[name]?.icon ?? 'cube', name, text, parts[name]?.tone]
      }), 2, 5, 'none'))],
      [4, d.note ? 5 : 6, panel({icon: 'scales', tone: 'none', title: words.grades}, rows('legend grades', [['check-circle', words.good, d.grades?.[0], 'good'], ['wrench', words.better, d.grades?.[1], 'warn'], ['warning', words.change, d.grades?.[2], 'bad']], 3, 3, 'none'))],
      [4, d.note ? 5 : 6, panel({icon: 'fingerprint', tone: 'none', title: words.origins}, rows('legend origins', Object.entries(d.origins ?? {}).map(([name, text]) => [{run: 'flask', read: 'code', doc: 'file-text', plan: 'flag', idea: 'lightbulb'}[name] ?? name, (words[name] ?? name).replace(/^./u, (c) => c.toUpperCase()), text]), 3, 5, 'none'))],
      ...remark(d.note)]),

    /** The whole module on one page, the first one of the short document. Six texts: purpose, flow (how it works), start (where to read first),
        sure (what is guaranteed), breaks (the known problem), before (what to know before a change). Titles and icons are fixed. */
    essentials: ready('essentials', ['purpose', 'flow', 'start', 'sure', 'breaks', 'before'], [], (d) => [['purpose', 'compass'], ['flow', 'path'], ['start', 'folder-open'], ['sure', 'shield-check', 'good'], ['breaks', 'warning', 'bad'], ['before', 'wrench', 'warn']]
      .map(([k, icon, tone = 'none']) => [4, 3, tile({icon, tone, title: words[k] ?? k, text: d[k], ...(k === 'start' && {small: `[${words.where}](#${words.whereId ?? 'tree'})`})})])),

    /** What to keep at hand, on one page. start: the two commands, limits: up to 4, or none, fails: up to 3 things to do beside limits and 4 without them; each [[icon, title, text], ...].
        to: 'whatif' if the page of complaints is not there. Nothing new stands here: every text is one of an earlier page. */
    sheet: ready('sheet', ['start', 'fails'], ['limits', 'to'], (d) => {
      const flat = (x) => String(x).replace(/[`*]/g, '').replace(/\s+/g, ' ').trim().toLowerCase()
      const said = pages.flatMap((p) => [...p.texts.map((t) => t.raw), ...(p.data ?? []).filter((x) => x.kind === 'example').map((x) => x.text)]).map(flat)
      for (const x of [d.start, d.limits, d.fails].flatMap((list) => Array.isArray(list) ? list.flatMap((item) => Array.isArray(item) ? item.slice(1, 3) : []) : []))
        if (x && !said.some((y) => y.includes(flat(x)))) problem('sheet', `"${String(x).slice(0, 50)}" stands on no page before. The cheat sheet repeats what the document has said, it adds nothing`)
      // Each part leads to the page it is taken from, if that page can be found.
      const to = (title, find) => { const id = pages.find(find)?.id; return id ? `[${title}](#${id})` : title }
      const side = (title, icon, items, most) => panel({icon, tone: 'none', title}, rows('sheet', items, 2, most, 'none'))
      const wide = d.limits ? 4 : 6, help = d.to === 'whatif' ? 'whatIf' : 'complaints'
      return [[wide, 6, side(to(words.sheetStart, (p) => p.role === 'local'), 'terminal-window', d.start, 2)], ...(d.limits ? [[4, 6, side(to(words.sheetLimits, (p) => p.role === 'limits'), 'timer', d.limits, 4)]] : []),
        [wide, 6, side(to(words.sheetFails, (p) => p.pattern === help), 'warning-circle', d.fails, d.limits ? 3 : 4)]]
    }),

    /** What newcomers believe and what is true. rows: [[what they think, what is true, where it is seen, icon], ...], 2 to 4.
        source: where somebody says that people think so. Without it the beliefs are a suggestion of the author, and the page says so. */
    myths: ready('myths', ['rows'], ['source'], (d) => {
      const own = count('myths', d.rows, 2, 4, 'rows').filter((r) => Array.isArray(r)), tall = d.source ? 5 : 6
      return [[6, tall, panel({icon: 'x-circle', tone: 'warn', title: words.mythThink}, list(own.map((r) => [r[3] ?? null, String(r[0])]), {tone: 'none', even: true}))],
        [6, tall, panel({icon: 'check-circle', tone: 'good', title: words.mythFact}, list(own.map((r) => [r[3] ?? null, {title: r[1], text: r[2]}]), {tone: 'none', even: true}))], ...(d.source ? [[12, 1, note('file-text', d.source)]] : [])]
    }),

    /** A comparison with something everybody knows, and where it stops being true. like: the everyday thing, without a period;
        same and ends: [[icon, title, text], ...], 2 or 3 each. It is always a suggestion of the author, and a document has one at most. */
    analogy: ready('analogy', ['like', 'same', 'ends'], [], (d) => [
      [6, 6, panel({icon: 'lightbulb', tone: 'none', title: words.likeSame}, rows('analogy', d.same, 2, 3, 'none'))],
      [6, 6, panel({icon: 'warning', tone: 'warn', title: words.likeEnds}, rows('analogy', d.ends, 2, 3, 'none'))]]),

    /** The made-up example, introduced before its first use. who: 2-4 {icon, title, text}, every name from example of project.json;
        story: 3-5 steps, what happens to them in this document. */
    meet: ready('meet', ['who', 'story'], [], (d) => { const who = count('meet', d.who, 2, 4, 'people and things'); return [...who.map((x) => [12 / Math.max(2, Math.min(4, who.length)), 3, tile({tone: 'none', ...x})]), [12, 3, steps(d.story)]] }),

    /** Words with one meaning. head: [word, meaning], words: [[icon, word, meaning], ...] 5-8 */
    glossary: ready('glossary', ['words'], ['head'], (d) => [[12, 6, table(d.head ?? words.heads?.glossary ?? [], count('glossary', d.words, 3, 8, 'words').map(([icon, word, meaning, tone]) => [tone ? [icon, word, tone] : [icon, word], meaning]), [22, 78])]]),

    /** What it is built with: tools, libraries, and also the standards and approaches. 3, 4, 6, 8 or 9 items as in tech().
        More of them make a second page, for example standards and tools first, libraries after. */
    stack: ready('stack', null, [], (d) => {
      const size = {3: [12, 2], 4: [6, 3], 6: [4, 3], 8: [3, 3], 9: [4, 2]}[d?.length]
      if (!size) problem('count', `stack: ${d?.length ?? 0} items, allowed 3, 4, 6, 8 or 9`)
      used.stack = [...(used.stack ?? []), ...(Array.isArray(d) ? d : [])]
      return (Array.isArray(d) ? d : []).map((x) => [...(size ?? [4, 3]), tech(x)])
    }),

    /** How big it is. stats: four [icon, '{fact}', text, tone]; bars: {title, items} as in bars(); note: [icon, text] */
    size: ready('size', ['stats', 'bars', 'note'], [], (d) => [
      ...count('size', d.stats, 4, 4, 'numbers').map((s) => [3, 2, stat(...s)]),
      [12, 3, bars(d.bars?.title, d.bars?.items)], ...remark(d.note)]),

    /** The folders and files of the module, right after its size: the reader has not opened the code yet.
        notes: {'': 'what the main folder holds', 'folder': 'what it holds', ...}, every folder. The files come from the commit. */
    tree: ready('tree', ['notes'], [], (d) => [[12, 6, tree(d.notes)]]),

    /** Where to start reading. parts: {part: [[icon, '`File`', text], ...]}, every part of the module, two to four, up to ten files in all; note: [icon, text].
        Four parts stand in two rows with two files each, and there is no room for a note. */
    firstFiles: ready('firstFiles', ['parts'], ['note'], (d) => {
      const all = count('firstFiles', Object.entries(d.parts ?? {}), 2, 4, 'parts')
      record('parts', {names: all.map((x) => x[0])})
      count('firstFiles', all.flatMap((x) => x[1]), 4, 10, 'files')
      if (all.length === 4 && d.note) problem('count', 'firstFiles: four parts fill the page, leave out the note')
      if (all.length < 4 && !d.note) problem('options', 'firstFiles: "note" is missing')
      const stem = (x) => String(x[1]).replace(/`/g, '').replace(/\.\w+$/, '')
      record('start', {files: Object.fromEntries(all.flatMap(([name, files]) => (files ?? []).map((x) => [stem(x), parts[name]?.tone ?? 'accent'])))})
      return [...all.map(([name, files]) => {
        if (!parts[name]) problem('parts', `firstFiles: there is no part "${name}" in parts of project.json. Parts: ${Object.keys(parts).join(', ')}`)
        const {icon = 'cube', tone = 'none'} = parts[name] ?? {}
        return [...(all.length === 4 ? [6, 3] : [12 / all.length, 5]), panel({icon, tone, title: name}, rows('firstFiles', files, 2, all.length === 4 ? 2 : 5, tone))]
      }), ...remark(d.note)]
    }),

    /** Six findings, each {grade, title, text, todo, from, proof, at} */
    assessment: ready('assessment', null, [], (d) => count('assessment', d, 6, 6, 'findings').map((x) => [4, 3, judge(x)])),
    /** Three questions, each {icon, question, hint, answer: [short, why]} */
    questions: ready('questions', null, [], (d) => count('questions', d, 3, 3, 'questions').map((x) => [12, 2, ask(x)])),

    /** One endpoint. request and answer: JSON as text; status: 'the heading of the answer'; errors: 3-4 [icon, title, text, tone].
        note: [icon, text] for an answer of up to four lines, then with three errors */
    request: ready('request', ['method', 'route', 'when', 'request', 'status', 'answer', 'errors'], ['note'], (d) => [
      [12, 1, endpoint(d.method, d.route, d.when)],
      [6, 2, example({title: words.request, lang: 'json', text: d.request, given: true})],
      [6, d.note ? 4 : 5, panel({icon: 'warning-circle', tone: 'warn', title: words.errors}, rows('request errors', d.errors, 3, d.note ? 3 : 4, 'warn'))],
      [6, d.note ? 2 : 3, example({title: d.status, lang: 'json', text: d.answer})], ...remark(d.note)]),

    /** An answer and the screen that shows it: the component on the left, the JSON on the right, an arrow from every field to its place.
        screen: a record made with the command screen <name> <url> --select '...' --data 'GET /...'; alt: what it shows, in a sentence.
        component: the file that draws it. links: 1-6 {field: 'items[0].title', shows: 'the text on the screen', how: 'what the component does with it'}.
        shows may be left out if the screen shows the value itself. how is needed when it shows something else: true as "Paid".
        at: [left, top, width, height] in % instead of shows for a place without text. The answer is the recorded one, or answer: JSON as text. */
    screenData: (title, options, data) => {
      const d = take('screenData', data, ['method', 'route', 'when', 'screen', 'alt', 'links'], ['component', 'answer', 'status'])
      page(title, {...seenBy([d.screen]), ...options}, [12, 1, endpoint(d.method, d.route, d.when)], [12, 5, binding(d)])
      pages.at(-1).pattern = 'screenData'
    },

    /** A changed look: the component before and now. before, after: {screen, alt}, two records of the command screen, the first one made on the old code (--in).
        A skill that plans a change gives after as {sketch, alt}: a record made with --sketch of a screen that is not built yet. It is marked as a sketch.
        changes: 2-3 {title, text, before, after}: the text on the old and on the new screen that shows the change, or [left, top, width, height] in %. One of them is enough. */
    beforeAfter: (title, options, data) => {
      const d = take('beforeAfter', data, ['before', 'after', 'changes'])
      const old = take('beforeAfter before', d.before, ['screen', 'alt']), now = take('beforeAfter after', d.after, ['alt'], ['screen', 'sketch'])
      if (now.sketch && !skill.sketch) problem('options', 'beforeAfter: this document shows only screens that exist. Give after as screen: a record of the running app, and not as sketch')
      else if (!now.screen === !now.sketch) problem('options', `beforeAfter: after needs ${skill.sketch ? 'screen or sketch, one of them' : 'screen'}`)
      const planned = skill.sketch && !!now.sketch
      now.screen ??= now.sketch
      const [a, b] = [old, now].map((x) => screenOf(x.screen))
      const changes = count('beforeAfter', d.changes, 2, 3, 'changes').map((x) => take('beforeAfter change', x, ['title', 'text'], ['before', 'after']))
      changes.forEach((x, i) => { if (!x.before && !x.after) problem('options', `beforeAfter, change ${i + 1}: say in before or after where it is seen`) })
      if (a && b && a.bytes.equals(b.bytes)) problem('proof', `beforeAfter: "${old.screen}" and "${now.screen}" are the same picture. Record the old one on the code before the change: ${skill.name}.mjs screen ${old.screen} <url> --in <folder with the old code>`)
      const marks = (k) => changes.flatMap((x, i) => x[k] ? [[x[k], i + 1]] : [])
      const told = list(changes.map((x, i) => [NUMBERS[i], {title: x.title, text: x.text}]), {even: true})
      // High components stand beside the changes, wide ones above them.
      const high = [a, b].some((s) => s && s.height > s.width * .8)
      const looks = [look(old.screen, old.alt, words.lookBefore, marks('before')), look(now.screen, now.alt, planned ? words.lookPlanned ?? words.lookNow : words.lookNow, marks('after'), planned)]
      page(title, {...seenBy([now.screen]), ...options}, ...(high ? [...looks.map((x) => [4, 6, x]), [4, 6, panel({title: words.changes, icon: 'list-numbers', tone: 'none'}, told)]] : [...looks.map((x) => [6, changes.length > 2 ? 3 : 4, x]), [12, changes.length > 2 ? 3 : 2, told]]))
      pages.at(-1).pattern = 'beforeAfter'
    },

    /** Who changes what. head: ['Action', 'table', ...], rows: [[[icon, text, tone], 'write', '', 'read', 'remove', 'call'], ...]. The key appears by itself.
        code: for every row the place of its queries, 'File.java#method' or a list. The marks are compared with it. */
    operations: ready('operations', ['head', 'rows', 'code'], ['first'], (d) => {
      claims.operations(d)
      const all = {write: ['pencil-simple', 'accent', words.writes], read: ['eye', 'none', words.reads], remove: ['trash', 'bad', words.removes], call: ['paper-plane-tilt', 'warn', words.calls]}
      const marks = Object.fromEntries(Object.entries(all).filter(([name]) => (d.rows ?? []).some((r) => r.slice(1).includes(name))))
      return [[12, 5, matrix(d.head, d.rows, marks, d.first)], [12, 1, key(marks)]]
    }),

    /** What the module survives and where a person has to help. holds, hands: 3-6 [icon, what happens, what follows, tone].
        hands: [icon, what happens, what follows, status], because the reader asks for each one whether it is a problem or meant: 'problem', 'open', ['intended', 'docs/decisions.md:12'] */
    whatIf: ready('whatIf', ['holds', 'hands'], [], (d) => [
      [6, 6, panel({icon: 'check-circle', tone: 'good', title: words.holds}, rows('whatIf', d.holds, 3, 6, 'good'))],
      [6, 6, panel({icon: 'warning', tone: 'bad', title: words.hands}, rows('whatIf', (d.hands ?? []).map(([icon, title, text, status]) => [icon, title, text, 'bad', status]), 3, 6, 'bad'))]]),

    /** One failure in time. steps: 3-5 as in steps(); why, threat, fix: texts. The page needs a status: is it a problem of today, or meant? */
    failure: ready('failure', ['steps', 'why', 'threat', 'fix'], [], (d) => [
      [12, 3, steps(d.steps)],
      [4, 3, tile({icon: 'question', tone: 'none', title: words.why, text: d.why})],
      [4, 3, tile({icon: 'fire', tone: 'bad', title: words.threat, text: d.threat})],
      [4, 3, tile({icon: 'wrench', tone: 'good', title: words.fix, text: d.fix})]]),

    /** From a complaint to the repair. head: three words; rows: 4-6 [icon, complaint, where to look, what to do, tone]; note: [icon, text] */
    complaints: ready('complaints', ['rows', 'note'], ['head'], (d) => [
      [12, 5, table(d.head ?? words.heads?.complaints ?? [], count('complaints', d.rows, 4, 6, 'complaints').map(([icon, says, look, fix, tone = 'warn']) => [[icon, says, tone], look, fix]), [29, 38, 33])], ...remark(d.note)]),

    /** A method with its notes. file, lines as in code(); notes: 2-5 [line or [lines], title, text]: the note stands beside its first line.
        called: who calls it and when, for 9 to 16 lines of code. Without it the code has the whole page, 17 to 20 lines. */
    walkthrough: ready('walkthrough', ['file', 'lines', 'notes'], ['tone', 'called'], (d) => {
      const shown = [].concat(d.lines ?? []).reduce((n, part) => { const [a, b = a] = String(part).split('-').map(Number); return n + b - a + 2 + (source.read(d.file) ?? []).slice(a - 1, b).reduce((k, l) => k + brokenRows(l), 0) }, -1), high = d.called ? Math.min(5, Math.max(4, Math.ceil(shown / 4) + 1)) : 6
      if (d.called && shown > 16) problem('count', `walkthrough: ${shown} lines leave no room for called. Show at most 16, or leave called out`)
      const marks = {}, texts = count('walkthrough', d.notes, 2, 5, 'notes').map(([at, title, text, status], i) => {
        for (const n of [].concat(at)) marks[n] = i + 1
        return [title, text, status]
      })
      return [[8, high, code({file: d.file, lines: d.lines, marks, tone: d.tone ?? 'accent'})], [4, high, notes(texts, d.tone)],
        ...(!d.called ? [] : high === 5 ? [[12, 1, note('plugs-connected', d.called)]] : [[12, 2, tile({icon: 'plugs-connected', tone: 'none', title: words.calledBy, text: d.called, wide: true})]])]
    }),

    /** What to repair first. head: four words; rows: 4-8 [problem, harm, what to do, whose opinion, tone]. The numbers appear by themselves. */
    priorities: ready('priorities', ['rows'], ['head'], (d) => (record('ranks', {tones: (d.rows ?? []).map((x) => x[4] ?? 'warn')}), [
      [12, 6, table(d.head ?? words.heads?.priorities ?? [], count('priorities', d.rows, 4, 8, 'problems').map(([what, harm, fix, whose, tone = 'warn'], i) => [[NUMBERS[i] ?? NUMBERS[7], what, tone], harm, fix, whose]), [29, 27, 24, 20])]])),
  }
}
