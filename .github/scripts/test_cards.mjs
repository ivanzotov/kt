// The way with the cards: a good set of cards must pass without a word, and every planted mistake must be named.
//   node .github/scripts/test_cards.mjs <new folder> [code|change|lesson]
// It makes the sample shop and a lesson about SQLite there. The parts can run side by side, each in a folder of its own.
import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {inspect, next} from '../../scripts/pdf/kt.mjs'
import {cite, mentions, textOf} from '../../scripts/pdf/learn.mjs'
import {checkLong} from '../../scripts/pdf/complete.mjs'
import {main} from '../../scripts/pdf/engine.mjs'
import {KINDS, lengthWith} from '../../scripts/pdf/topics.mjs'
import {turn} from '../../scripts/pdf/cards.mjs'
import {allPages, falseOf} from '../../scripts/pdf/truth.mjs'

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../..'), base = path.resolve(process.argv[2]), only = process.argv[3]
const KT = path.join(root, 'scripts/pdf/kt.mjs'), sh = (...args) => execFileSync(args[0], args.slice(1), {encoding: 'utf8', stdio: 'pipe'})
let planted = 0, missed = 0
const fail = (name, got) => { missed++; console.log(`NOT CAUGHT: ${name}.\n  ${String(got ?? '').slice(0, 600)}`) }
const same = (name, ok, got) => { planted++; if (!ok) fail(name, got) }
fs.mkdirSync(base, {recursive: true})

/** Changes one card, runs next, looks for the words, puts the card back. */
const tools = (work) => {
  const file = (id) => path.join(work, 'cards', id + '.json'), read = (id) => JSON.parse(fs.readFileSync(file(id), 'utf8'))
  const plant = async (name, id, change, ...words) => {
    const old = fs.readFileSync(file(id), 'utf8'), card = read(id), made = change(card)
    if (made === null) fs.rmSync(file(id)); else fs.writeFileSync(file(id), typeof made === 'string' ? made : JSON.stringify(made && typeof made === 'object' ? made : card))
    const {text} = await next(work)
    same(name, words.every((w) => text.includes(w)), text)
    fs.writeFileSync(file(id), old)
  }
  return {plant, read, write: (id, x) => fs.writeFileSync(file(id), JSON.stringify(x)), pages: () => fs.readFileSync(path.join(work, 'pages.mjs'), 'utf8')}
}
/** The pages are drawn, and only other people are missing. */
const clean = async (name, work) => { const got = await next(work); same(`${name}: a good set of cards`, got.step === 8, got.text) }

if (!only || only === 'code') {
  sh('sh', path.join(here, 'sample.sh'), path.join(base, 'code'))
  const work = path.join(base, 'code/pdf'), {plant, read, write, pages} = tools(work)
  const first = await next(work)
  same('a new folder asks for the first card', first.text.includes('start.json'), first.text)
  sh('node', path.join(here, 'fill.mjs'), work, path.join(root, '.github/sample/cards.mjs'))
  await clean('the shop', work)
  same('the tasks name the full and the short version', (await next(work)).text.includes('short:'), '')

  await plant('a card that is missing', 'map', () => null, 'map.json')
  await plant('a card that is no JSON', 'map', () => '{"title": ', 'map.json')
  await plant('a page that does not say where the reader is', 'failure', (c) => { delete c.lead }, 'failure.json', 'lead: is empty')
  await plant('a lead of a few words', 'failure', (c) => { c.lead = 'An answer is lost.' }, 'failure.json', 'say too little')
  await plant('data nobody can place', 'step-1', (c) => { delete c.in.about }, 'step-1.json', 'in.about: is empty')
  await plant('a text that is too long', 'failure', (c) => { c.why = 'The order is saved too late. '.repeat(12) }, 'failure.json', 'characters, at most')
  await plant('a field that does not exist', 'failure', (c) => { c.reason = 'x' }, 'there is no field "reason"')
  await plant('the text of the example', 'map', (c) => { c.note = turn(work).list.find((x) => x.id === 'map').form.example.note }, 'is the text of the example')
  await plant('a record that does not exist', 'run', (c) => { c.record = 'nothing' }, 'run.json', 'nothing')
  same('the lead stands on the page of the card', pages().includes('lead: ' + JSON.stringify(read('failure').lead)), '')
  await plant('code that is not in the file', 'code-1', (c) => { c.code.lines = '900-910' }, 'code-1.json')
  await plant('a note beside a line that is not shown', 'code-1', (c) => { c.notes[0].line = '1' }, 'is not among the lines you show')
  await plant('more code than fits beside its notes', 'code-1', (c) => { c.code.lines = '1-28'; c.notes[0].line = '7' }, 'at most', 'fit')
  await plant('a name that is not in the code', 'failure', (c) => { c.fix = 'Call `payTwice` again.' }, 'payTwice', 'failure.json')
  await plant('an idea without its page', 'ideas', (c) => { c.ideas.push('A letter may be lost, an order may not') }, 'idea-')

  // A question names the page that answers it, and from the third chapter on one of three asks about an earlier chapter.
  await plant('a question about a page that is not there', 'questions-2', (c) => { c.questions[0].from = 'nothing' }, 'there is no page "nothing"')
  await plant('two questions about one page', 'questions-2', (c) => { c.questions[1].from = c.questions[0].from }, 'is named twice')
  await plant('a question about a later chapter', 'questions-2', (c) => { c.questions[0].from = 'failure' }, 'stands in a later chapter')
  await plant('no question about an earlier chapter', 'questions-5', (c) => { c.questions[2].from = 'complaints' }, 'are about chapter 5 itself')
  // A quote stands in the code letter by letter.
  await plant('a quote with a changed word', 'idea-1', (c) => { c.quote = 'Turns a cart into a paid order, only once.' }, 'letter by letter', 'There stands')
  await plant('a quote without its place', 'idea-1', (c) => { c.whyAt = '' }, 'quote needs whyAt')
  await plant('neither a reason nor a quote', 'idea-1', (c) => { c.quote = '' }, 'why is empty')
  await plant('a quote of too many words', 'idea-1', (c) => { c.quote = 'Turns a cart into a paid order, exactly once. '.repeat(4) }, 'at most 30')
  same('a module without a mistake worth a page has none', !pages().includes('// [contrast]'), '')
  // The pages in their order: the reader has to have read them, and every word that stopped the reader needs an explanation that does not come later.
  {
    const quiet = async (...args) => { const log = console.log, out = []; try { console.log = (x) => out.push(x); await main(['follow', ...args]) } catch (e) { out.push(e.message) } finally { console.log = log } return out.join('\n') }
    const file = path.join(work, 'answers.json'), mine = path.join(work, 'follow.json'), give = (x, v = 'short') => { fs.writeFileSync(file, JSON.stringify(x)); return quiet(work, '--answers', file, '--version', v) }
    const told = async () => (await inspect(work, 'build', {browser: false, short: true})).problems.filter((p) => p.id === 'follow').map((p) => p.text).join('\n')
    same('nobody has read the pages in their order', (await told()).includes('nobody has read the short version'), await told())
    await quiet(work)
    const list = JSON.parse(fs.readFileSync(path.join(work, 'out/follow-short.json'), 'utf8')).pages, at = (id) => list.findIndex((p) => p.id === id) + 1, words = read('words').words
    const good = {...Object.fromEntries(list.map((_, i) => [i + 1, 'ok'])), explained: words.slice(0, 5).map((w) => ({word: w.word, page: at('words')}))}
    same('a reader who proves nothing', (await give({...good, explained: []})).includes('are needed'), '')
    same('a page without an answer', (await give({...good, 2: undefined})).includes('no answer for the pages 2'), '')
    same('a word that is not on the page', (await give({...good, 2: [{word: 'Zanzibar'}]})).includes('does not stand there'), '')
    await give(good)
    same('nothing stopped the reader', await told() === '', await told())
    const word = words[0].word, page = list.find((p, i) => i + 1 > at('words') && p.text.includes(word)), decide = (x) => { const all = JSON.parse(fs.readFileSync(mine, 'utf8')); Object.assign(all.short.found[0], {fixed: undefined, known: undefined}, x); fs.writeFileSync(mine, JSON.stringify(all)) }
    same('a word of the glossary stands on a later page', !!page, word)
    if (page) {
      await give({...good, [at(page.id)]: [{word, why: 'never said'}]})
      same('a word nobody explains', (await told()).includes(`"${word}" on the page`), await told())
      decide({fixed: 'words'}); same('an explanation on a page that was not changed', (await told()).includes('is the same as when it was read'), await told())
      decide({fixed: list.at(-1).id}); same('an explanation that comes too late', page.id === list.at(-1).id || /comes later/.test(await told()), await told())
      decide({known: 'no'}); same('a reason without words', (await told()).includes('needs a reason in words'), await told())
      const old = read('words'); write('words', {...old, words: old.words.map((w, i) => i ? w : {...w, meaning: 'Something that is explained in other words now.'})}); turn(work)
      decide({fixed: 'words'}); same('a word that is explained now', await told() === '', await told())
      write('words', old); turn(work)
    }
    fs.rmSync(mine); fs.rmSync(file)
  }
  // A glossary with many words takes two pages, and the names of the other cards are asked for.
  {
    const old = read('words'), log = turn(work).list.find((c) => c.id === 'words')
    same('the words are asked for with the names of the other cards', log.form.ask(log.own).some((l) => l.includes('Stripe')), log.form.ask(log.own).join('\n'))
    write('words', {...old, words: Array.from({length: 12}, (_, i) => ({word: `Word${'abcdefghijkl'[i]}`, meaning: 'A thing that the reader has never heard of before, told in plain words that need two lines on the page, and what it does in the shop.'}))}); turn(work)
    same('twelve words on two pages', (pages().match(/glossary\(/g) ?? []).length === 2, pages().slice(0, 600))
    write('words', old); turn(work)
  }

  // What newcomers get wrong: every answer has its place.
  await plant('a wrong belief put right without a place', 'myths', (c) => { c.rows[0].where = 'src/Nothing.js:3' }, 'myths.json', 'there is no such file')
  await plant('one wrong belief alone', 'myths', (c) => { c.rows.length = 1 }, 'one is too few')
  await plant('neither beliefs nor a reason', 'myths', (c) => { c.rows = [] }, 'say in "none" why there are none')
  await plant('a module too small for wrong beliefs', 'myths', () => ({none: 'The module has one function and no state.'}), 'Step 8 of')
  await plant('a chapter whose question is answered elsewhere', 'chapter-2', (c) => { c.answer = 'failure' }, 'there is no page "failure" in this chapter')
  await plant('a chapter that asks nothing', 'chapter-3', (c) => { c.ask = '' }, 'chapter-3.json', 'ask')
  await plant('a hint in words still works', 'questions-1', (c) => { delete c.questions[0].from; c.questions[0].hint = 'Look at the files to read first' }, 'Step 8 of')
  same('the cheat sheet is made from the other cards', /sheet\(null, \{id: "sheet"/.test(pages()) && fs.readFileSync(path.join(work, 'short.mjs'), 'utf8').includes('reuse("sheet")'), pages().slice(-600))

  const words = read('words')
  write('words', {...words, words: [...words.words.slice(0, 5), {word: 'Stock', meaning: 'The part that keeps books for carts.', instead: []}]})
  const named = (await next(work)).text
  same('a part in the glossary keeps its icon and colour', !named.includes('Stock'), named)
  write('words', words)
  await next(work)

  // The short version stays near twenty pages: with a third idea the second view of the failures is left to the full version.
  const ideas = read('ideas'), shortFile = path.join(work, 'short.mjs')
  same('the short version has the page about what it survives', fs.readFileSync(shortFile, 'utf8').includes('reuse("whatif")'), '')
  write('ideas', {ideas: [...ideas.ideas, 'A letter may be lost, an order may not']}); write('idea-3', read('idea-2'))
  const longer = await next(work), shorter = fs.readFileSync(shortFile, 'utf8')
  same('a longer short version leaves one page to the full one', longer.step === 8 && !shorter.includes('reuse("whatif")') && shorter.includes('reuse("idea-3")'), longer.text)
  write('ideas', ideas); fs.rmSync(path.join(work, 'cards/idea-3.json'))
  await next(work)

  // The cards are a floor: a page that somebody has written stays, and so does one between the others.
  const old = pages(), mark = old.match(/\/\/ \[failure\]\n([\s\S]*?)\n\/\/ \[\/failure \w+\]/)
  same('a page has its marks', mark, old.slice(0, 400))
  if (mark) {
    const title = 'A lost answer takes money and leaves no order', own = 'A lost answer takes the money, and no order is left'
    fs.writeFileSync(path.join(work, 'pages.mjs'), old.replace(mark[0], mark[0].replace(title, own) + '\n\n// my own page\n'))
    const card = read('failure'), whatif = read('whatif')
    write('failure', {...card, fix: 'Ask Stripe for the payment.'}); write('whatif', {...whatif, holds: [{...whatif.holds[0], title: 'One more press'}, ...whatif.holds.slice(1)]})
    await next(work)
    same('a page written by hand stays', pages().includes(own) && !pages().includes('Ask Stripe for the payment.') && pages().includes('// my own page'), '')
    same('the other pages follow their cards', pages().includes('One more press'), '')
    write('failure', card); write('whatif', whatif)
    fs.writeFileSync(path.join(work, 'pages.mjs'), old)
    await next(work)
    same('the same cards draw the same pages', pages() === old, '')
  }
  // Only one version.
  const start = read('start')
  write('start', {...start, versions: 'short'})
  const alone = await next(work)
  same('only the short version', alone.step === 8 && alone.text.includes(': 1 to fix'), alone.text)
  write('start', {...start, versions: 'full'})
  const long = await next(work)
  same('only the full version', long.step === 8 && !long.text.includes('short:'), long.text)
  write('start', start)
}

// A pull request: the same shop, and a change on top of it.
if (!only || only === 'change') {
  const dir = path.join(base, 'change'), work = path.join(dir, 'pdf'), shop = path.join(dir, 'shop'), old = path.join(dir, 'old')
  sh('sh', path.join(here, 'sample.sh'), dir)
  const git = (...args) => sh('git', '-C', shop, '-c', 'user.name=Sample', '-c', 'user.email=sample@example.com', '-c', 'commit.gpgsign=false', ...args)
  const start = git('rev-parse', 'HEAD').trim(), client = path.join(shop, 'src/StripeClient.js')
  git('worktree', 'add', '--detach', old, start)
  fs.writeFileSync(client, fs.readFileSync(client, 'utf8').replace('SECONDS = 10', 'SECONDS = 12'))
  git('commit', '-qam', 'Wait longer for Stripe')
  const prove = (name, folder, words, ...command) => sh('node', KT, 'prove', name, '--work', work, '--in', folder, '--expect', words, '--', ...command)
  prove('tests', shop, 'fail 0', 'node', '--test'); prove('run', shop, 'answer 201', 'node', '../trace.mjs', '.'); prove('before', old, 'waits 10 seconds', 'node', '../trace.mjs', '.')
  sh('node', path.join(here, 'fill.mjs'), work, path.join(here, '../sample/cards.mjs'))
  const {plant, read, write} = tools(work)
  write('start', {...read('start'), base: start})
  same('a change asks for the old code', (await next(work)).text.includes('before.json'), '')
  write('before', {lead: 'The payment service asks Stripe to charge the card and waits for the answer. The buyer looks at the page meanwhile. The change moves one number: how long it waits. Both lines come from the same press on "Pay".', none: '', title: 'Stripe gets two seconds more to answer', record: 'before', old: {title: 'The call before', about: 'A line the shop prints for its request to Stripe, with the old code.', lang: 'text', text: 'to Stripe, /v1/charges, waits 10 seconds'}, now: {title: 'The call now', about: 'The same line after the change, for the same cart.', lang: 'text', text: 'to Stripe, /v1/charges, waits 12 seconds'}, was: 'A slow bank ended in an error after 10 seconds.', is: 'The buyer waits up to 12 seconds for the answer.', how: '`StripeClient` ends the call after this time.'})
  same('a change asks for silent errors', (await next(work)).text.includes('silent.json'), '')
  write('silent', {none: 'Every error of the changed call reaches the buyer as an answer.'})
  await clean('the change', work)
  await plant('a run of the old code alone', 'before', (c) => { c.now = c.old; c.record = 'nothing' }, 'before.json', 'there is no record')
  const record = path.join(work, 'proofs/before.json'), kept = fs.readFileSync(record, 'utf8')
  fs.writeFileSync(record, kept.replace(start, '0'.repeat(40)))
  same('a run on some other commit', (await next(work)).text.includes('Run it again'), '')
  fs.writeFileSync(record, kept)
}

if (!only || only === 'lesson') {
  const work = path.join(base, 'lesson')
  sh('sh', path.join(here, 'lesson.sh'), work)
  const {plant, read, write, pages: drawn} = tools(work), sources = path.join(work, 'lab/sources')
  await clean('the lesson', work)
  same('the topics of the sample use every kind of page', new Set([1, 2, 3].flatMap((n) => read(`topic-${n}`).pages.map((p) => p.kind))).size === Object.keys(KINDS).length, '')

  // Two versions without a wish, one after a wish, and a folder from before keeps what it has.
  const shortOf = () => fs.readFileSync(path.join(work, 'short.mjs'), 'utf8'), settings = () => JSON.parse(fs.readFileSync(path.join(work, 'project.json'), 'utf8')).versions.join()
  same('a lesson has both versions', settings() === 'full,short' && ['about', 'map', 'choice', 'run-1', 'idea-1', 'code-1', 'failure', 'local', 'change', 'sheet'].every((id) => shortOf().includes(`reuse("${id}")`)), shortOf())
  const brief = await inspect(work, 'build', {browser: false, short: true})
  same('the short version of a lesson is complete', brief.pages.length <= 21 && !brief.problems.some((p) => !['follow', 'facts', 'read', 'newcomer'].includes(p.id)), brief.problems.map((p) => p.text).join('\n'))
  await plant('a question of the short version about a page of the full one', 'questions', (c) => { c.questions[0].from = 'settings' }, 'questions.json', 'there is no page "settings"')
  const all = {ideas: read('ideas'), run: read('run'), questions: read('questions')}
  write('ideas', {ideas: [...all.ideas.ideas, 'A copy needs a command of its own']}); write('idea-4', read('idea-3'))
  write('questions', {questions: [...all.questions.questions.slice(0, 2), {...all.questions.questions[2], from: 'idea-4'}]})
  await next(work)
  same('a long short version leaves pages to the full one, but none that a question sends to', !shortOf().includes('reuse("whatif")') && shortOf().includes('reuse("idea-4")'), shortOf())
  for (const [k, v] of Object.entries(all)) write(k, v)
  fs.rmSync(path.join(work, 'cards/idea-4.json'))
  const start = read('start')
  for (const wish of ['short', 'full']) {
    const own = path.join(base, `lesson-${wish}`)
    fs.cpSync(work, own, {recursive: true}); fs.writeFileSync(path.join(own, 'cards/start.json'), JSON.stringify({...start, versions: wish}))
    await clean(`only the ${wish} version of a lesson`, own)
    fs.writeFileSync(path.join(own, 'cards/start.json'), JSON.stringify(start)); await next(own)
    same(`an empty field keeps the ${wish} version of a folder`, JSON.parse(fs.readFileSync(path.join(own, 'project.json'), 'utf8')).versions.join() === wish, '')
  }
  await next(work)

  same('the pictures of the sample are gone', !fs.readdirSync(path.join(work, 'screens')).length, fs.readdirSync(path.join(work, 'screens')).join())
  await plant('a lesson without wrong beliefs', 'myths', (c) => { c.rows = [] }, 'myths.json', 'Two to four wrong beliefs')
  await plant('a wrong belief put right by no source', 'myths', (c) => { c.rows[1].where = 'sources/nothing.md:3' }, 'there is no such file')
  await plant('a question for one choice only', 'choice', (c) => { delete c.rows[1].ask }, 'have a question')
  await plant('a choice without questions stands in panels', 'choice', (c) => { for (const r of c.rows) delete r.ask }, 'Step 8 of')
  await plant('a comparison without its limits', 'analogy', (c) => { c.ends = [] }, 'where the likeness ends')
  await plant('no comparison, for a reason', 'analogy', () => ({none: 'Nothing in everyday life keeps data like this.'}), 'Step 8 of')
  await plant('a mistake beside lines that are not there', 'contrast', (c) => { c.right.lines = '900' }, 'contrast.json', 'right.lines')
  await plant('a mistake without what goes wrong', 'contrast', (c) => { c.breaks = '' }, 'breaks is empty')
  await plant('a long mistake beside one right line', 'contrast', (c) => { c.wrong = Array.from({length: 6}, (_, i) => `step${i}()`).join('\n') }, 'about the same length')
  await plant('a statement without a source', 'choice', (c) => { c.rows[0].where = '' }, 'choice.json', 'where')
  await plant('a place with the folder lab', 'settings', (c) => { c.rows[0].where = 'lab/' + c.rows[0].where }, 'Places are named from the folder lab')
  await plant('a script as the source of another product', 'choice', (c) => { c.rows[1].where = 'shop.mjs:10' }, 'says nothing about this choice')
  await plant('a line that says nothing', 'settings', (c) => { c.rows[0].where = 'shop.mjs:4' }, 'which says nothing')
  await plant('a source that is not there', 'settings', (c) => { c.rows[0].where = 'sources/nothing.md:3' }, 'settings.json', 'there is no such file')
  await plant('tiles that leave a hole', 'limits', (c) => { c.rows.push({...c.rows[0], what: 'Tables in one file'}) }, 'leave a hole')
  await plant('a step without a name in code type', 'step-3', (c) => { c.does.forEach((x) => { x.text = 'It is refused.' }) }, 'name the function or the file')
  await plant('a number that no source has', 'about', (c) => { c.sure = 'Once `COMMIT` has returned, 7312 orders survive a crash.' }, '7312')
  const line = fs.readFileSync(path.join(sources, 'sqlite-org-wal.md'), 'utf8').split('\n').find((x) => x.startsWith('A transaction takes effect'))
  await plant('a sentence copied from a source', 'about', (c) => { c.sure = line }, 'is copied from')
  await plant('data that the run has not printed', 'step-4', (c) => { c.out.text = '{"orders": 77}' }, '77')

  // The topics of the full version: a plan for each, and a card for every page of it.
  const kinds = (...list) => (c) => { list.forEach((kind, i) => { c.pages[i].kind = kind }) }
  await plant('a topic twice', 'topics', (c) => { c.topics[1].name = c.topics[0].name }, 'topics.json', 'stands there twice')
  await plant('a topic with too few kinds of pages', 'topic-1', kinds('read', 'try', 'read', 'try', 'read', 'try'), 'topic-1.json', '2 kinds of pages, at least four')
  await plant('three pages of one kind in a row', 'topic-2', kinds('read', 'try', 'code', 'table', 'table', 'table'), 'topic-2.json', 'pages[6]', 'three pages of the kind "table" in a row')
  await plant('a topic that shows nothing at work', 'topic-3', kinds('read', 'order', 'parts', 'choose', 'read', 'table'), 'topic-3.json', 'nothing is shown at work')
  await plant('a kind that does not exist', 'topic-1', kinds('story'), 'topic-1.json', '"story" is not possible')
  await plant('a page of a topic without its card', 't2-5', () => null, 't2-5.json')
  await plant('a page of a topic with a line that is not there', 't1-1', (c) => { c.where = c.where.replace(/\d+$/, '900') }, 't1-1.json', 'where')
  await plant('a row of a topic with a line that is not there', 't2-4', (c) => { c.rows[1].where = c.rows[1].where.replace(/\d+$/, '900') }, 't2-4.json', 'rows[2].where')
  await plant('a page of a topic with a record that does not exist', 't1-3', (c) => { c.record = 'nothing' }, 't1-3.json', 'there is no record "nothing"')
  await plant('a question about a page of a later topic', 'questions-7', (c) => { c.questions[0].from = 't2-1' }, 'questions-7.json', 'stands in a later chapter')

  // The full version has at most 100 pages, unless the user wants more.
  const first = read('start'), plans = read('topics'), more_ = (n) => { const shows = [['truck', 'flag', 'coins'], ['flag', 'coins', 'truck'], ['coins', 'truck', 'flag']]; return (c) => { for (let i = 0; i < n; i++) c.topics.push({...c.topics[i % 3], name: `Another field of work ${i + 1}`, shows: shows[i % 3]}) } }
  await plant('more topics than have room', 'topics', more_(9), 'topics.json', 'do not fit into 100 pages')
  write('start', {...first, pages: '80'})
  await plant('a topic with more pages than have room', 'topic-1', (c) => { c.pages = Array.from({length: 16}, (_, i) => ({...c.pages[i % 6], title: `A thought of its own, number ${i + 1}`})) }, 'topic-1.json', 'the document may have 80 pages')
  write('start', first)
  await plant('a limit that is no number', 'start', (c) => { c.pages = 'many' }, 'start.json', 'or all for no limit')
  await plant('a limit too low for a lesson', 'start', (c) => { c.pages = '60' }, 'start.json', 'at least 80')
  same('the size of a lesson is known before it is written', Math.abs(lengthWith({run: read('run'), ideas: read('ideas')}, 3, 18) - (await inspect(work, 'check', {browser: false})).pages.length) <= 8, String(lengthWith({run: read('run'), ideas: read('ideas')}, 3, 18)))
  const said = []
  checkLong({kit: {pages: Array(101)}, project: {}, say: (id, text) => said.push(text)}); checkLong({kit: {pages: Array(101)}, project: {maxPages: 'all'}, say: (id, text) => said.push(text)}); checkLong({kit: {pages: Array(100)}, project: {}, say: (id, text) => said.push(text)})
  same('a document over the limit is not made', said.length === 1 && said[0].includes('101 pages, the limit is 100'), said.join())
  write('start', {...first, pages: 'all'})
  await next(work)
  same('the wish for a longer document reaches the project', JSON.parse(fs.readFileSync(path.join(work, 'project.json'), 'utf8')).maxPages === 'all', '')
  write('start', first); write('topics', plans)
  await next(work)

  // The exam asks about the topics the document has, and about no other.
  const home = path.join(work, 'out/newcomer'), log = console.log
  fs.rmSync(home, {recursive: true, force: true})
  try { console.log = () => {}; await main(['newcomer', work]) } finally { console.log = log }
  const exam = fs.readFileSync(path.join(home, '1-questions/task.md'), 'utf8')
  same('the exam asks about every topic', plans.topics.every((t) => exam.includes(`"${t.name}"`)) && exam.includes('write 20 questions'), exam.slice(0, 900))
  fs.rmSync(home, {recursive: true, force: true})

  // A table with more rows than fit goes on on the next page, and both pages belong to one card.
  const table = read('t2-4'), rows = Array.from({length: 8}, (_, i) => ({...table.rows[i % table.rows.length], name: table.rows[i]?.name ?? ['A letter', 'A lock', 'A shop'][i - 5], first: 'It reads the rows one after another until all of them have been seen', second: 'Nothing, unless the table grows and this query runs more often'}))
  write('t2-4', {...table, rows})
  await next(work)
  same('a long table goes on on a second page', drawn().includes('id: "t2-4-2"') && !drawn().includes('[t2-4-2] written by hand'), drawn().slice(0, 300))
  write('t2-4', {...table, rows: rows.map((r, i) => i < 7 ? r : {...r, first: 'It calls `payTwice` once more'})})
  const second = await next(work)
  same('a mistake on the second page of a table names its card', /payTwice[^\n]*\n\s*-> cards\/t2-4\.json/.test(second.text), second.text)
  write('t2-4', table)
  await next(work)
  same('a short table takes the second page away', !drawn().includes('t2-4-2'), '')

  // One topic more brings its pages and a chapter, and without it they are gone. Its cards may stay in the folder.
  const last = {topics: read('topics'), 'chapter-10': read('chapter-10'), 'questions-10': read('questions-10')}, project_ = () => JSON.parse(fs.readFileSync(path.join(work, 'project.json'), 'utf8')), before = drawn()
  write('topics', {topics: [...last.topics.topics, {name: 'Another shop', aim: 'The reader copies a second shop.', shows: ['truck', 'flag', 'coins']}]})
  write('topic-4', {pages: read('topic-3').pages.map((p, i) => ({...p, title: `Another shop has a thought of its own, ${i + 1}`}))})
  for (let i = 1; i <= 6; i++) write(`t4-${i}`, read(`t3-${i}`))
  write('chapter-10', {...read('chapter-9'), answer: 't4-3'}); write('chapter-11', last['chapter-10'])
  write('questions-10', {questions: read('questions-9').questions.map((q) => ({...q, from: q.from.replace('t3-', 't4-')}))}); write('questions-11', last['questions-10'])
  const more = await next(work)
  same('one topic more brings its pages and its chapter', drawn().includes('// [t4-6]') && drawn().includes('// [chapter-11]') && project_().subject.topics.length === 4, more.text)
  for (const [k, v] of Object.entries(last)) write(k, v)
  const less = await next(work)
  same('a topic that is removed takes its pages and its chapter away', less.step === 8 && drawn() === before && project_().subject.topics.length === 3, less.text)
  for (const id of ['topic-4', 'chapter-11', 'questions-11', ...[1, 2, 3, 4, 5, 6].map((i) => `t4-${i}`)]) fs.rmSync(path.join(work, 'cards', id + '.json'))

  // What the pages show.
  const seen = (await inspect(work, 'check', {browser: false})), pageOf = (id) => seen.pages.find((p) => p.id === id), plainOf = (html) => html.replace(/<[^>]+>/g, ' ').replace(/&#39;|&rsquo;/g, "'").replace(/[\s\u00a0]+/g, ' ')
  const map = read('map'), onArrows = [...pageOf('map').html.matchAll(/<div class="on"[^>]*>([\s\S]*?)<\/div>/g)].map((m) => plainOf(m[1]).trim())
  same('every arrow of the map has its text', map.arrows.every((a) => onArrows.includes(a.text)), `${map.arrows.map((a) => a.text)} / ${onArrows}`)
  for (const id of ['failure', 't1-6']) { const shown = plainOf(pageOf(id).html), why = read(id).why
    same(`the page ${id} names the cause once`, shown.split(why).length === 2, shown) }
  // The link of a source is the nearest heading above the line, or the title of the page, and it is never cut in the middle of a word.
  same('the link of a source shows the nearest heading', ['Switching the check on', 'Which index a query can use'].every((h) => seen.pages.some((p) => p.html?.includes(`>${h}</a>`))), '')
  same('no link of a source is cut with …', !seen.pages.some((p) => /…<\/a>/.test(p.html ?? '')), seen.pages.filter((p) => /…<\/a>/.test(p.html ?? '')).map((p) => p.title).join())
  const book = (lines) => ({files: ['sources/a.md'], text: () => ['Title: A guide to everything that the library can do for you - Library', 'Source: https://example.com/a', '', ...lines].join('\n')}), linkOf = (at, ...lines) => cite(`sources/a.md:${at}`, book(lines)).match(/^\[(.*)\]\(https:\/\/example\.com\/a\)$/)?.[1]
  same('a line under a short heading', linkOf(7, '# Everything', 'One.', '## The log', 'Two.') === 'The log', linkOf(7, '# Everything', 'One.', '## The log', 'Two.'))
  same('a heading below the line does not count', linkOf(5, '# Everything', 'One.', '## The log') === 'Everything', linkOf(5, '# Everything', 'One.', '## The log'))
  const long = linkOf(5, '# How the library decides which index of a table it takes', 'One.')
  same('a long heading is cut after a whole word, without …', long && long.length < 35 && !/…|\s$/.test(long) && /^(A guide to everything|How the library decides)/.test(long), long)
  // Titles in two lines and long texts: the cards of a row of steps stay inside their block.
  const steps = read('t3-5'), tall = {title: 'Prepare another connection', text: 'Every command of the shop waits here until the copy has been written.'}
  write('t3-5', {...steps, steps: steps.steps.map((x, i) => ({title: tall.title.replace('Prepare', ['Prepare', 'Release', 'Compare', 'Restore'][i]), text: tall.text.slice(0, 66).replace(/\s\S*$/, '') + '.'}))})
  await next(work)
  const high = (await inspect(work, 'check')).problems.filter((p) => p.id === 'layout').map((p) => p.text)
  same('the cards of a row of steps end inside their block', !high.length, high.join('\n'))
  write('t3-5', steps)
  await next(work)

  const inspected = async () => (await inspect(work, 'build', {browser: false})).problems.map((p) => p.text).join('\n')
  const files = fs.readdirSync(sources).slice(2).map((f) => path.join(sources, f)), texts_ = files.map((f) => fs.readFileSync(f, 'utf8'))
  files.forEach((f, i) => fs.writeFileSync(f, texts_[i].replace('https://sqlite.org', 'https://example.com')))
  same('too few pages of the documentation', (await inspected()).includes('at least three are needed'), await inspected())
  files.forEach((f, i) => fs.writeFileSync(f, texts_[i]))
  const refused = (...args) => { try { return sh('node', KT, 'source', ...args) } catch (e) { return `${e.stdout}${e.stderr}` } }
  same('a source that is not https', /https/.test(refused('http://sqlite.org/a.html', work)), refused('http://sqlite.org/a.html', work))

  // A project that uses the technology: the whole name counts, and nothing secret is copied.
  const project = path.join(base, 'user'), add = (f, x) => { fs.mkdirSync(path.dirname(path.join(project, f)), {recursive: true}); fs.writeFileSync(path.join(project, f), x) }
  add('src/store.js', "import {DatabaseSync} from 'node:sqlite'\n"); add('src/other.js', 'const sqlitefoo = 1\n'); add('.env', 'SQLITE_PASSWORD=x\n'); add('package-lock.json', '{"sqlite": 1}\n')
  sh('git', '-C', project, 'init', '-q'); sh('git', '-C', project, 'add', '-f', '.'); sh('git', '-C', project, '-c', 'user.name=S', '-c', 'user.email=s@example.com', '-c', 'commit.gpgsign=false', 'commit', '-qm', 'x')
  const found = mentions(project, 'SQLite').map((x) => x.file ?? x)
  same('the files that use it', JSON.stringify(found) === '["src/store.js"]', JSON.stringify(found))
  // What was compared and run stays good when a script is added, and becomes old when one is changed.
  const belongs = () => JSON.parse(sh('node', KT, 'prove', 'again', '--work', work, '--expect', 'the orders are there', '--', 'echo', 'the orders are there') && fs.readFileSync(path.join(work, 'proofs/again.json'), 'utf8')).commit
  const was = belongs(), script = path.join(work, 'lab/look.mjs'), had = fs.readFileSync(script, 'utf8')
  fs.writeFileSync(path.join(work, 'lab/more.mjs'), 'console.log(1)\n')
  same('a new script leaves the comparison good', belongs() === was, '')
  fs.writeFileSync(script, had + '// changed\n')
  same('a changed script makes it old', belongs() !== was, '')
  fs.writeFileSync(script, had)
  for (const f of ['lab/more.mjs', 'proofs/again.json']) fs.rmSync(path.join(work, f))

  // The words of a link: a heading only if it says something and stands on one page. Two addresses never have the same words.
  const saved = {'sources/a.md': 'Title: Alpha guide\nSource: https://example.com/a\n\n# 3.1.3.7.\nx\n## Options\nx\n## Locks in detail\nx', 'sources/b.md': 'Title: Final: Beta guide\nSource: https://example.com/b\n\n## Options\nx\n## GET /x/{id}\nx'}
  const shelf = {files: Object.keys(saved), text: (f) => saved[f]}, linked = (at) => cite(at, shelf).match(/^\[(.*)\]/)?.[1]
  for (const [at, wanted] of [['sources/a.md:5', 'Alpha guide'], ['sources/a.md:7', 'Alpha guide'], ['sources/a.md:9', 'Locks in detail'], ['sources/b.md:5', 'Beta guide'], ['sources/b.md:7', 'Beta guide']]) same(`the words of the link to ${at}`, linked(at) === wanted, linked(at))
  // A table on two pages has one line in the contents, and the index has names, not numbers or lines of a file.
  const inside = (await allPages(work)).pages.concat((await inspect(work, 'check', {browser: false})).pages).map((p) => p.html ?? ''), [toc, names] = ['toc', 'names'].map((c) => [...new Set(inside)].filter((x) => x.includes(`<div class="${c}">`)).join('\n'))
  same('a table on two pages is once in the contents', toc.length > 500 && !/[^\d], 2<\/span>/.test(toc), toc.match(/[^>]*[^\d], 2<\/span>/)?.[0])
  same('no numbers and no lines of files in the index', names.length > 500 && !/<code>[\d.()]+<\/code>|\.\w+:\d+<\/code>/.test(names), names.match(/<code>([\d.()]+|[^<]*\.\w+:\d+)<\/code>/)?.[0])

  const web = textOf('<nav>Menu</nav><main><h2>Locks</h2><p>One writer. Many readers &amp; more.</p><script>bad()</script></main>').text
  same('a page of the web as text', /One writer\.\nMany readers & more\./.test(web) && !web.includes('bad') && !web.includes('Menu'), web)

  // A reader who answers "ok" to everything is noticed, a false text is really another one.
  const {pages} = await allPages(work), texts = pages.flatMap((p) => p.texts ?? []).map((t) => t.text), turned = texts.map(falseOf).filter(Boolean)
  same('enough texts can be turned', turned.length > texts.length / 40, `${turned.length} of ${texts.length}`)
  same('a false text differs from the true one', texts.every((t) => falseOf(t) !== t), '')
  same('a question is never turned', !falseOf('Is only one writer allowed?'), falseOf('Is only one writer allowed?'))
  void read; void write
}
console.log(`${planted} cases, ${missed} not caught`)
process.exit(missed ? 1 : 0)
