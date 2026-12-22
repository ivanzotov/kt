// Ready pages for the topics that every PDF has. The arrangement, the icons and the headings are fixed here,
// the content comes from pages.mjs. Everything else is built freely from the blocks of kit.mjs.
// Every ready page is called as: name('Title', {from, proof, id, sub}, {its data}).

/** The short PDF: what it needs, as ready pages or kinds of blocks, and why. */
export const SHORT = [
  [['map'], 'who talks to whom'], [['sequence', 'steps'], 'the main path in order'], [['code'], 'the one function to know'],
  [['failure', 'complaints', 'whatIf'], 'what breaks and what to do'], [['ask'], 'three questions'],
]

/** Topics the strict check wants to see made by a ready page, or explained in ownDesign of project.json. */
export const EXPECTED = ['legend', 'glossary', 'stack', 'size', 'firstFiles', 'assessment', 'questions', 'request', 'operations', 'whatIf', 'failure', 'complaints', 'walkthrough', 'priorities']

const NUMBERS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'].map((n) => 'number-circle-' + n)

export function makePatterns({blocks, words, project, take, count, problem, pages, claims, used}) {
  const {page, tile, list, panel, note, table, matrix, key, stat, bars, steps, tech, code, example, notes, endpoint, judge, ask} = blocks
  const parts = project.parts ?? {}
  const remark = (n) => n ? [[12, 1, note(...[].concat(n))]] : []
  /** [[icon, title, text, tone], ...] */
  const rows = (what, items, least, most, t) => list(count(what, items, least, most, 'items').map(([icon, title, text, own]) => [icon, {title, text}, own ?? t]), {tone: t, even: true})
  const ready = (name, needed, optional, build) => (title, options, data) => {
    const d = Array.isArray(needed) ? take(name, data, needed, optional) : data
    page(title, options ?? {}, ...build(d))
    Object.assign(pages.at(-1), {pattern: name}, name === 'glossary' && {explains: (d.words ?? []).map((w) => w[1])})
  }

  return {
    /** What the colours and marks mean. parts: {part: text}, grades: [good, better, change], origins: {run, read, plan, idea...: text}, note: [icon, text] */
    legend: ready('legend', ['parts', 'grades', 'origins'], ['note'], (d) => [
      [4, d.note ? 5 : 6, panel({icon: 'package', tone: 'none', title: words.parts}, rows('legend parts', Object.entries(d.parts ?? {}).map(([name, text]) => {
        if (!parts[name]) problem('parts', `legend: there is no part "${name}" in parts of project.json. Parts: ${Object.keys(parts).join(', ')}`)
        return [parts[name]?.icon ?? 'cube', name, text, parts[name]?.tone]
      }), 2, 5, 'none'))],
      [4, d.note ? 5 : 6, panel({icon: 'scales', tone: 'none', title: words.grades}, rows('legend grades', [['check-circle', words.good, d.grades?.[0], 'good'], ['wrench', words.better, d.grades?.[1], 'warn'], ['warning', words.change, d.grades?.[2], 'bad']], 3, 3, 'none'))],
      [4, d.note ? 5 : 6, panel({icon: 'fingerprint', tone: 'none', title: words.origins}, rows('legend origins', Object.entries(d.origins ?? {}).map(([name, text]) => [{run: 'flask', read: 'code', doc: 'file-text', plan: 'flag', idea: 'lightbulb'}[name] ?? name, (words[name] ?? name).replace(/^./u, (c) => c.toUpperCase()), text]), 3, 5, 'none'))],
      ...remark(d.note)]),

    /** The whole module on one page, the first one of the short PDF. Six {icon, title, text, tone}: what it is for, how it goes,
        where to start, what holds, what breaks, what to know before a change. */
    essentials: ready('essentials', null, [], (d) => count('essentials', d, 6, 6, 'thoughts').map((x) => [4, 3, tile(x)])),

    /** Words with one meaning. head: [word, meaning], words: [[icon, word, meaning], ...] 5-8 */
    glossary: ready('glossary', ['head', 'words'], [], (d) => [[12, 6, table(d.head, count('glossary', d.words, 5, 8, 'words').map(([icon, word, meaning]) => [[icon, word], meaning]), [22, 78])]]),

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

    /** Where to start reading. parts: {part: [[icon, '`File`', text], ...]}, three parts, up to ten files in all; note: [icon, text] */
    firstFiles: ready('firstFiles', ['parts', 'note'], [], (d) => {
      const all = count('firstFiles', Object.entries(d.parts ?? {}), 2, 3, 'parts')
      count('firstFiles', all.flatMap((x) => x[1]), 4, 10, 'files')
      return [...all.map(([name, files]) => {
        if (!parts[name]) problem('parts', `firstFiles: there is no part "${name}" in parts of project.json. Parts: ${Object.keys(parts).join(', ')}`)
        const {icon = 'cube', tone = 'none'} = parts[name] ?? {}
        return [12 / all.length, 5, panel({icon, tone, title: name}, rows('firstFiles', files, 2, 5, tone))]
      }), ...remark(d.note)]
    }),

    /** Six findings, each {grade, title, text, todo, from, proof, at} */
    assessment: ready('assessment', null, [], (d) => count('assessment', d, 6, 6, 'findings').map((x) => [4, 3, judge(x)])),
    /** Three questions, each {icon, question, hint, answer: [short, why]} */
    questions: ready('questions', null, [], (d) => count('questions', d, 3, 3, 'questions').map((x) => [12, 2, ask(x)])),

    /** One endpoint. request and answer: JSON as text; status: 'the heading of the answer'; errors: 3-4 [icon, title, text, tone] */
    request: ready('request', ['method', 'route', 'when', 'request', 'status', 'answer', 'errors'], [], (d) => [
      [12, 1, endpoint(d.method, d.route, d.when)],
      [6, 2, example({title: words.request, lang: 'json', text: d.request})],
      [6, 5, panel({icon: 'warning-circle', tone: 'warn', title: words.errors}, rows('request errors', d.errors, 3, 4, 'warn'))],
      [6, 3, example({title: d.status, lang: 'json', text: d.answer})]]),

    /** Who changes what. head: ['Action', 'table', ...], rows: [[[icon, text, tone], 'write', '', 'read', 'remove', 'call'], ...]. The key appears by itself.
        code: for every row the place of its queries, 'File.java#method' or a list. The marks are compared with it. */
    operations: ready('operations', ['head', 'rows', 'code'], ['first'], (d) => {
      claims.operations(d)
      const all = {write: ['pencil-simple', 'accent', words.writes], read: ['eye', 'none', words.reads], remove: ['trash', 'bad', words.removes], call: ['paper-plane-tilt', 'warn', words.calls]}
      const marks = Object.fromEntries(Object.entries(all).filter(([name]) => (d.rows ?? []).some((r) => r.slice(1).includes(name))))
      return [[12, 5, matrix(d.head, d.rows, marks, d.first)], [12, 1, key(marks)]]
    }),

    /** What the module survives and where a person has to help. holds, hands: 3-6 [icon, what happens, what follows, tone] */
    whatIf: ready('whatIf', ['holds', 'hands'], [], (d) => [
      [6, 6, panel({icon: 'check-circle', tone: 'good', title: words.holds}, rows('whatIf', d.holds, 3, 6, 'good'))],
      [6, 6, panel({icon: 'warning', tone: 'bad', title: words.hands}, rows('whatIf', d.hands, 3, 6, 'bad'))]]),

    /** One failure in time. steps: 3-5 as in steps(); why, threat, fix: texts */
    failure: ready('failure', ['steps', 'why', 'threat', 'fix'], [], (d) => [
      [12, 3, steps(d.steps)],
      [4, 3, tile({icon: 'question', tone: 'none', title: words.why, text: d.why})],
      [4, 3, tile({icon: 'fire', tone: 'bad', title: words.threat, text: d.threat})],
      [4, 3, tile({icon: 'wrench', tone: 'good', title: words.fix, text: d.fix})]]),

    /** From a complaint to the repair. head: three words; rows: 4-6 [icon, complaint, where to look, what to do, tone]; note: [icon, text] */
    complaints: ready('complaints', ['head', 'rows', 'note'], [], (d) => [
      [12, 5, table(d.head, count('complaints', d.rows, 4, 6, 'complaints').map(([icon, says, look, fix, tone = 'warn']) => [[icon, says, tone], look, fix]), [29, 38, 33])], ...remark(d.note)]),

    /** A method with its notes. file, lines as in code(); notes: 2-5 [line or [lines], title, text]: the note stands beside its first line */
    walkthrough: ready('walkthrough', ['file', 'lines', 'notes'], ['tone'], (d) => {
      const marks = {}, texts = count('walkthrough', d.notes, 2, 5, 'notes').map(([at, title, text], i) => {
        for (const n of [].concat(at)) marks[n] = i + 1
        return [title, text]
      })
      return [[8, 6, code({file: d.file, lines: d.lines, marks, tone: d.tone ?? 'accent'})], [4, 6, notes(texts, d.tone)]]
    }),

    /** What to repair first. head: four words; rows: 4-8 [problem, harm, what to do, whose opinion, tone]. The numbers appear by themselves. */
    priorities: ready('priorities', ['head', 'rows'], [], (d) => [
      [12, 6, table(d.head, count('priorities', d.rows, 4, 8, 'problems').map(([what, harm, fix, whose, tone = 'warn'], i) => [[NUMBERS[i] ?? NUMBERS[7], what, tone], harm, fix, whose]), [29, 27, 24, 20])]]),
  }
}
