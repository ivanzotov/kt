// The full version about a technology goes on after the overview: a chapter for every topic a developer has to master.
// The card "topics" names them, "topic-3" plans the pages of the third one, and "t3-2" is its second page.
// A page has a kind. The kind decides what the card asks for and how the page looks, so a long document does not become a row of equal pages.
import path from 'node:path'
import {OBJECTS, inspect} from './art.mjs'
import {block, group, iconsOf, label, many, pick, put, raw, say, seenLength} from './cards.mjs'
import {limitOf} from './complete.mjs'
import {DATA, ITEM, PAGES, TITLE, contrastOf, exampleOf, rowsOf, tables, tilesOf} from './forms.mjs'

const T = {
  en: {source: 'Source', result: 'How you see that it worked', remember: 'Remember', how: 'How it works', inside: 'What happens'},
  ru: {source: 'Источник', result: 'Как понять, что получилось', remember: 'Запомните', how: 'Как это устроено', inside: 'Что происходит'},
}
const own = (project) => T[String(project.language ?? '').slice(0, 2)] ?? T.en

/** What every kind is for. The plan of a topic shows this list. */
export const KINDS = {
  read: 'explains in full paragraphs how something works and why',
  parts: 'three, four or six things that belong together, side by side',
  order: 'who talks to whom, in what order, as a drawing',
  howto: 'how to set something up, step by step, and how to see that it worked',
  try: 'one real run in the lab: what goes in, what comes out, what to notice',
  table: 'to look something up: settings, fields, events, errors',
  choose: 'which of several ways to take, as questions',
  code: 'a real file of the lab, line by line',
  failure: 'a failure step by step: cause, harm, repair',
  mistake: 'how not to do it beside the right lines',
}
const SHOWN = ['try', 'code', 'howto', 'mistake'], LEAST = 6, MOST = 16, FEWEST = 4

/** A technology with more saved documentation than this has more than a few topics. */
const ENOUGH = 40000
const wordsIn = (source) => source.files.filter((f) => f.startsWith('sources/')).reduce((n, f) => n + source.text(f).split(/\s+/).length, 0)

/** How many pages the full version gets with these topics and so many pages about them. Counted on finished lessons: the overview, an opener and
    questions for every chapter, its share of the contents, the answers and the index, and every tenth page goes on on a second one. */
export const lengthWith = (cards, topics, pages) => Math.round(36 + (cards.run?.steps?.length ?? 4) + (cards.ideas?.ideas?.length ?? 4) + (cards.uses ? 1 : 0) + 1.1 * (7 + topics) + 2 * topics + 1.1 * pages)
/** So many pages about topics have room, all together. */
const roomFor = (cards, topics, limit) => { let n = 0; while (n < topics * MOST && lengthWith(cards, topics, n + 1) <= limit) n++; return n }
const mostTopics = (cards, limit) => { let n = 3; while (n < 30 && roomFor(cards, n + 1, limit) >= (n + 1) * FEWEST) n++; return n }
/** good or given: the cards as they are known now. */
const cardsOf = ({good, cards}) => Array.isArray(cards) ? {...Object.fromEntries(cards.map((c) => [c.id, c.value])), ...good} : {...cards, ...good}
const MORE = 'Only if the user has asked for more, write the number or all into "pages" of cards/start.json'

/** The names of the topics. They stand in project.json, because the titles of the chapters depend on them. */
export const topicsOf = (project) => project.subject?.topics ?? []
/** The usual chapters with the topics before the last one, the practice. */
export const withTopics = (project, chapters) => { const names = topicsOf(project); return names.length ? [...chapters.slice(0, -1), ...names.map((_, i) => [`t${i + 1}`]), chapters.at(-1)] : chapters }
export const withTitles = (project, titles) => { const names = topicsOf(project); return names.length ? [...titles.slice(0, -1), ...names, titles.at(-1)] : titles }

/** help: what learn.mjs knows about sources: {like, cite, placed, astray, choice, CITED, PLACE}. */
export function topicCards({like, placed, astray, LEARN, CITED, PLACE}) {
  const where = raw(PLACE), at = (c, {source}) => [astray(c.where, source) && `where ${astray(c.where, source)}`]
  const kind = (name, form) => ({...form, page: 'topic', kind: name})
  const recorded = (c, {source}) => c.record && !source.proofs[c.record] && `record: there is no record "${c.record}". Make it with kt.mjs prove`
  const record = raw('the name of the record in which it was run, from kt.mjs prove. Empty only if it cannot be run here', {optional: true})
  const without = (form) => ({...form, fields: (all) => { const {title, none, ...rest} = typeof form.fields === 'function' ? form.fields(all) : form.fields; return rest }})
  const kinds = {
    read: {fields: {text: many(3, 3, say(245, 'a paragraph with one thought: how it works, why it is so, what follows from it', {least: 90}), 'The explanation, for somebody who has read only the pages before this one'), points: many(2, 3, ITEM(95), 'What to remember'), where}, check: at,
      example: {text: ['Redis keeps the time to live beside the key. When a program asks for the key, Redis compares this time with the clock first. A key that is too old is removed at that moment, and the program gets no value.'], points: [{title: 'Two ways to remove', text: 'A key goes when it is read, or later in the background.'}], where: 'sources/redis-io-docs-latest-commands-expire.md:40'}},
    parts: {fields: {items: many(3, 6, group({title: label(28, 'the name of the thing'), text: say(115, 'what it is or does'), small: label(40, 'its example, setting or limit', {optional: true})}), 'Three, four or six'), where}, check: (c, all) => [...at(c, all), c.items.length === 5 && 'items: 5 of them leave a hole on the page. Take 3, 4 or 6']},
    order: {...without(like('calls', {})), ask: 'The order of the messages between two to four sides. Every answer goes back to the one who asked. The first message comes from the first column.'},
    howto: {fields: {steps: many(3, 4, group({title: label(26, 'what to do'), text: say(150, 'where and how, with the names as they stand on the screen. Up to 90 characters if there are four steps')}), 'In their order'), show: DATA('The command, the setting or the answer that belongs to it'), result: say(210, 'how to see that it worked'), record, where}, check: (c, all) => [...at(c, all), recorded(c, all), rowsOf(c.show) < 3 && 'show: at least three lines, fewer leave a hole on the page', ...c.steps.flatMap((s, i) => c.steps.length > 3 && seenLength(s.text) > 90 ? [`steps[${i + 1}].text: ${seenLength(s.text)} characters, with four steps 90 fit`] : [])]},
    try: {fields: {record, in: DATA('What goes in'), out: DATA('What comes out'), does: many(2, 3, ITEM(95), 'What happens and what to notice. Three only if one of the two pieces of data has more than two lines'), note: say(220, 'what follows from it for the daily work. Empty if both pieces of data have more than two lines, then the page is full', {optional: true}), where}, check: (c, all) => [...at(c, all), recorded(c, all), c.does.length > 2 && rowsOf(c.in) + rowsOf(c.out) < 5 && 'does: both pieces of data are short, so there is room for two items only', rowsOf(c.in) + rowsOf(c.out) > 5 ? c.note && 'note: there is no room for it, both pieces of data have more than two lines. Shorten one of them, or leave the note empty' : !c.note && 'note: is empty. Say what follows from it for the daily work']},
    table: {fields: {heads: many(3, 3, label(24, 'the head of a column'), 'Three columns, a fourth one names the source by itself'), rows: many(3, 8, group({name: label(40, 'what is looked up, in `code type` if it is a name'), first: label(76, 'the second column'), second: label(76, 'the third column'), where}))}, check: (c, {source}) => placed(c.rows, source)},
    choose: without({...LEARN.choice, ask: undefined}),
    code: without(like('code', {})),
    failure: without(like('failure', {})),
    // The title stands in the plan.
    mistake: {...without(LEARN.contrast), check: (c, all) => LEARN.contrast.check({...c, title: placeIn(all).page.title}, all)},
  }
  for (const k of Object.keys(kinds)) { const form = kinds[k]
    kinds[k] = kind(k, {...form, mayRepeat: false, ask: (all) => { const {page, name, i, count} = placeIn(all)
      return [`Page ${i} of ${count} of the topic "${name}": "${page.title}". It shows: ${page.what}`, `Its kind is "${k}": ${KINDS[k]}.`, typeof form.ask === 'string' && k === 'order' ? form.ask : '', CITED] }}) }
  return {
    topics: {plain: true, page: 'plan', ask: (all) => { const {project, source} = all, limit = limitOf(project), most = mostTopics(cardsOf(all), limit); return [`The full version teaches ${limit === Infinity ? 'everything' : 'what'} a developer needs to work with ${project.subject.name} alone, not only its idea. The overview is written. Which topics are left?`,
      ...(limit === Infinity ? [] : [`The document may have ${limit} pages, so there is room for ${most} topics at most. Fewer topics that are explained well are better than many that are only named: ${Math.min(most, 5)} topics get about ${Math.floor(roomFor(cardsOf(all), Math.min(most, 5), limit) / Math.min(most, 5))} pages each. Take those a developer meets first and cannot work without, join what belongs together, and name the others in "left".`]),
      'Go through the contents of its documentation from the beginning to the end. A topic is a field of work, such as signing in, permissions or running it in production. ' + (limit === Infinity ? 'Take all that are met in practice, the usual ones' : 'The usual ones stand') + ' before the rare ones, each building on those before it.',
      `Saved pages: ${source.files.filter((f) => f.startsWith('sources/')).length}. A topic needs its own page of the documentation: keep what is missing with kt.mjs source.`, '', 'Objects for the illustrations:', ...Object.entries(OBJECTS).map(([k, v]) => `  ${k}: ${v}`)] },
      fields: {left: say(300, 'the topics that have no room in this document, by their names. They are told to the user at the end', {optional: true}), topics: many(3, 30, group({name: label(44, 'the title of the chapter', {least: 3}), aim: say(120, 'what the reader can do after it'), shows: many(3, 3, pick(Object.keys(OBJECTS), 'an object of the drawing'), 'Three objects from the list above for the illustration of the chapter. The main one first, together no other topic has them')}), 'In the order of learning')},
      example: {topics: [{name: 'Data types', aim: 'The reader picks the right type for a list, a counter and a queue.', shows: ['shelf', 'queue', 'coins']}]},
      check: (c, all) => { const {source, project} = all, limit = limitOf(project), most = mostTopics(cardsOf(all), limit), need = limit === Infinity ? 8 : Math.min(8, most, 4), wide = wordsIn(source) > ENOUGH; return [wide && c.topics.length < need && `topics: ${c.topics.length} topics, but the saved documentation has ${Math.round(wordsIn(source) / 1000)} thousand words. At least ${need} are needed: go through its contents once more`,
        c.topics.length > most && `topics: ${c.topics.length} topics do not fit into ${limit} pages, ${most} do. Join some or leave the rare ones to "left". ${MORE}`,
        limit < Infinity && wide && !c.left && 'left: is empty. Which topics of the documentation have no room here? The user is told, so that they can ask for more',
        ...c.topics.filter((t, i) => c.topics.findIndex((x) => x.name === t.name) < i).map((t) => `topics: "${t.name}" stands there twice`),
        ...c.topics.flatMap((t, i) => [new Set(t.shows).size < 3 && `topics[${i + 1}].shows: three different objects`, c.topics.findIndex((x) => [...x.shows].sort().join() === [...t.shows].sort().join()) < i && `topics[${i + 1}].shows: another topic has the same three objects`, new Set(t.shows).size === 3 && inspect(t.shows, i).length && `topics[${i + 1}].shows: in the drawing ${inspect(t.shows, i)[0].text}. Take them in another order, or other objects`].filter(Boolean))] }},
    topic: {plain: true, page: 'plan', mayRepeat: true, ask: (all) => { const t = planned(all, 'topics').topics[all.n - 1], room = roomLeft(all)
      return [...(room === Infinity ? [] : [`Up to ${room} pages have room here. About ${Math.max(FEWEST, Math.min(MOST, shareOf(all)))} is a fair share, if the topics after it are as large.`]), `The pages of the topic "${t.name}". Goal: ${t.aim}`, 'Read its pages of the documentation first, and try the main thing in the lab. Then plan: first how it works, then how it is set up and tried, then the details to look up, at last what goes wrong.', 'Kinds:', ...Object.entries(KINDS).map(([k, v]) => `  ${k}: ${v}`)] },
      fields: (all) => ({pages: many(limitOf(all.project) === Infinity ? LEAST : FEWEST, MOST, group({kind: pick(Object.keys(KINDS), 'the kind of the page'), title: TITLE('A thought of its own, on no other page'), what: label(140, 'what the page shows')}), 'As many as the topic needs, not one more')}),
      check: (c, all_) => { const all = c.pages.map((p) => p.kind), row = all.findIndex((k, i) => i > 1 && all[i - 1] === k && all[i - 2] === k)
        const kinds = c.pages.length < LEAST ? 3 : 4, room = roomLeft(all_)
        return [c.pages.length > room && `pages: ${c.pages.length} pages, but only ${room} have room: the document may have ${limitOf(all_.project)} pages. Leave out what a developer can look up in the documentation. ${MORE}`,
          new Set(all).size < kinds && `pages: ${new Set(all).size} kinds of pages, at least ${kinds === 4 ? 'four' : 'three'} are needed`, !all.some((k) => SHOWN.includes(k)) && `pages: nothing is shown at work. One page at least is ${SHOWN.join(', ')}`, row > 0 && `pages[${row + 1}]: three pages of the kind "${all[row]}" in a row. Show one of them in another way`] }},
    kinds,
  }
}
/** A plan may have a fault of its own while the cards after it are written. */
const planned = ({good, cards}, id) => good[id] ?? (Array.isArray(cards) ? cards.find((c) => c.id === id)?.value : cards[id])
/** What the plans of the other topics leave for this one. A topic without a plan needs its smallest number of pages. */
function roomLeft(all) {
  const limit = limitOf(all.project), {topics} = planned(all, 'topics')
  if (limit === Infinity) return Infinity
  const others = topics.reduce((n, _, i) => n + (i + 1 === all.n ? 0 : planned(all, `topic-${i + 1}`)?.pages?.length ?? FEWEST), 0)
  return Math.max(0, roomFor(cardsOf(all), topics.length, limit) - others)
}
const shareOf = (all) => { const {topics} = planned(all, 'topics'), open = topics.filter((_, i) => i + 1 === all.n || !planned(all, `topic-${i + 1}`)?.pages?.length).length; return Math.floor((roomLeft(all) + (open - 1) * FEWEST) / open) }
/** Which page of which topic a card is. */
export function placeIn(all) {
  const {id} = all
  const [, t, i] = id.match(/^t(\d+)-(\d+)$/).map(Number), plan = planned(all, `topic-${t}`)
  return {t, i, page: plan.pages[i - 1], count: plan.pages.length, name: planned(all, 'topics').topics[t - 1].name}
}
/** The cards of the topics, in the order in which they are written. */
export function planTopics(cards, forms) {
  const list = []
  list.push({id: 'topics', form: forms.topics})
  for (const [k] of (cards.topics?.topics ?? []).entries()) {
    list.push({id: `topic-${k + 1}`, form: forms.topic, n: k + 1})
    for (const [i, p] of (cards[`topic-${k + 1}`]?.pages ?? []).entries()) if (forms.kinds[p?.kind]) list.push({id: `t${k + 1}-${i + 1}`, form: forms.kinds[p.kind], n: i + 1})
  }
  return list
}

/** The page of a topic. */
export function drawTopic(c, all, {cite, OWN, fromOf}) {
  const {id, form, project, words, source} = all, {page} = placeIn(all), title = page.title, W = own(project)
  const from = c.record ? {from: ['run'], proof: c.record} : {from: fromOf(c.where ? [c.where] : (c.rows ?? []).map((r) => r.where))}, small = c.where ? cite(c.where, source) : undefined
  const list = (items) => { const icons = iconsOf(items.map((x) => x.title), project, {taken: ['lightbulb', 'eye'], texts: items.map((x) => x.text)}); return items.map((x, i) => [icons[i], {title: x.title, text: x.text}]) }
  // The usual pages have an id and a title of their own.
  const again = (src) => src.replace(/^(\w+)\((?:null|"(?:[^"\\]|\\.)*"), \{id: "[^"]*"/, (_, name) => `${name}(${JSON.stringify(title)}, {id: ${JSON.stringify(id)}`)
  return {
    read: () => put('page', title, {id, ...from}, [7, 6, block('panel', {icon: 'file-text', tone: 'none', title: W.how}, block('text', ...c.text, small))], [5, 6, block('panel', {icon: 'lightbulb', tone: 'accent', title: W.remember}, block('list', list(c.points), {tone: 'none', even: true}))]),
    parts: () => { const n = c.items.length, wide = n === 4 ? 6 : 4
      return put('page', title, {id, ...from}, ...(n === 3 ? c.items.map((x, i) => [12, 2, block('tile', {icon: iconsOf(c.items.map((y) => y.title), project)[i], tone: 'none', wide: true, title: x.title, text: x.text, small: x.small})]) : tilesOf(c.items.map((x) => ({w: wide, h: 3, ...x})), project))) },
    order: () => again(PAGES.calls({...c, title}, all)),
    howto: () => put('page', title, {id, ...from}, [12, 3, block('steps', c.steps.map((x, i) => ({icon: iconsOf(c.steps.map((y) => y.title), project, {taken: ['check-circle'], texts: c.steps.map((y) => y.text)})[i], tone: 'none', title: x.title, text: x.text})))], [6, 3, exampleOf(c.show, true)], [6, 3, block('tile', {icon: 'check-circle', tone: 'good', title: W.result, text: c.result, small})]),
    try: () => { const [a, b] = [c.in, c.out].map(rowsOf), told = block('panel', {icon: 'eye', tone: 'none', title: words.shows}, block('list', list(c.does), {tone: 'none', even: true})), left = 6 - a - b
      return put('page', title, {id, ...from}, [6, a, exampleOf(c.in, true)], [6, a + b, told], [6, b, exampleOf(c.out)], ...(left ? [[12, 1, block('note', 'lightbulb', c.note)], ...(left > 1 ? [[12, 1, block('note', 'file-text', small, 'none')]] : [])] : [])) },
    table: () => tables(id, title, [...c.heads, W.source], c.rows.map((r) => [r.name, r.first, r.second, cite(r.where, source)]), [26, 28, 28, 18], from, project),
    choose: () => again([].concat(OWN.choice({...c, title}, all))[0]),
    code: () => again(OWN.code({...c, title}, all)),
    failure: () => again(OWN.failure({...c, title}, all)),
    mistake: () => again(contrastOf({...c, title}, all, cite(c.where, source))),
  }[form.kind]()
}
