// The way with the cards: a good set of cards must pass without a word, and every planted mistake must be named.
//   node .github/scripts/test_cards.mjs <new folder> [code|change|lesson]
// It makes the sample shop and a lesson about SQLite there. The parts can run side by side, each in a folder of its own.
import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {inspect, next} from '../../scripts/pdf/kt.mjs'
import {mentions, textOf} from '../../scripts/pdf/learn.mjs'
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
  await plant('a text that is too long', 'failure', (c) => { c.why = 'The order is saved too late. '.repeat(12) }, 'failure.json', 'characters, at most')
  await plant('a field that does not exist', 'failure', (c) => { c.reason = 'x' }, 'there is no field "reason"')
  await plant('the text of the example', 'map', (c) => { c.note = turn(work).list.find((x) => x.id === 'map').form.example.note }, 'is the text of the example')
  await plant('a record that does not exist', 'run', (c) => { c.record = 'nothing' }, 'run.json', 'nothing')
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
  write('before', {none: '', title: 'Stripe gets two seconds more to answer', record: 'before', old: {title: 'The call before', lang: 'text', text: 'to Stripe, /v1/charges, waits 10 seconds'}, now: {title: 'The call now', lang: 'text', text: 'to Stripe, /v1/charges, waits 12 seconds'}, was: 'A slow bank ended in an error after 10 seconds.', is: 'The buyer waits up to 12 seconds for the answer.', how: '`StripeClient` ends the call after this time.'})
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
  const {plant, read, write} = tools(work), sources = path.join(work, 'lab/sources')
  await clean('the lesson', work)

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

  const inspected = async () => (await inspect(work, 'build', {browser: false})).problems.map((p) => p.text).join('\n')
  const file = path.join(sources, 'sqlite-org-about.md'), text = fs.readFileSync(file, 'utf8')
  fs.writeFileSync(file, text.replace('https://sqlite.org', 'https://example.com'))
  same('too few pages of the documentation', (await inspected()).includes('at least three are needed'), await inspected())
  fs.writeFileSync(file, text)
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
