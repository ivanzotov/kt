// Breaks the sample in one place at a time and expects the check to name exactly that mistake.
//   node .github/scripts/test_pdf.mjs <folder made by sample.sh>/pdf [1/4]
// 1/4 runs a quarter of the mistakes. Give each quarter a folder of its own and run them side by side.
import fs from 'node:fs'
import path from 'node:path'
import {checkLinks, checkStack} from '../../scripts/pdf/claims.mjs'
import {palette} from '../../scripts/pdf/colors.mjs'
import {checkPalette} from '../../scripts/pdf/rules.mjs'
import {inspect} from '../../scripts/pdf/kt.mjs'

const work = path.resolve(process.argv[2])
const [part_, parts] = (process.argv[3] ?? '1/1').split('/').map(Number)
const files = Object.fromEntries(['pages.mjs', 'short.mjs', 'project.json', 'theme.css', 'art/shop.svg', 'proofs/tests.json'].map((f) => [f, fs.readFileSync(path.join(work, f), 'utf8')]))
const tile = "title: 'Order', text: 'A paid cart. It never changes again. Table `orders`'"
const text = (words) => [tile, `title: 'Order', text: '${words}'`]
const LAYOUT = true

// [what is broken, id of the problem, part of its text, file, old, new, needs the browser, mode]
const cases = [
  ['a page without a block', 'size', 'allowed', 'pages.mjs', "[4, 2, stat('files'", "[6, 2, stat('files'"],
  ['HTML in a text', 'html', 'HTML', 'pages.mjs', ...text('A <br> cart')],
  ['raw HTML instead of a block', 'block', 'must go through a block', 'pages.mjs', "[12, 1, note(", "[12, 1, '<div>x</div>'], [12, 1, note("],
  ['an unknown icon', 'icon', 'Close: receipt', 'pages.mjs', "icon: 'receipt', title: 'Order'", "icon: 'receit', title: 'Order'"],
  ['an unknown tone', 'tone', 'no tone "blue"', 'pages.mjs', "tone: 'b', title: 'Payment'", "tone: 'blue', title: 'Payment'"],
  ['an icon outside the set', 'icon', 'is not in the set', 'pages.mjs', "icon: 'receipt', title: 'Order'", "icon: 'airplane', title: 'Order'"],
  ['an icon of the project nobody uses', 'settings', 'icon "airplane" is not used', 'project.json', '"icons": {', '"icons": {"airplane": "a delivery by air", '],
  ['another icon for a part', 'parts', 'gives this part credit-card', 'pages.mjs', "icon: 'credit-card', tone: 'a', title: 'Payments'", "icon: 'receipt', tone: 'a', title: 'Payments'"],
  ['two parts of one colour', 'settings', 'have the same tone', 'project.json', '"browser", "tone": "c"', '"browser", "tone": "b"'],
  ['a ready page without its data', 'options', '"threat" is missing', 'pages.mjs', "threat: 'If", "treat: 'If"],
  ['a ready page never used', 'ready', 'made with legend', 'pages.mjs', '// SAMPLE', '// sample', false, 'build'],
  ['a mistyped option', 'options', 'no option "colour"', 'pages.mjs', "tone: 'b', title: 'Payment'", "colour: 'b', title: 'Payment'"],
  ['an unknown block', 'content', 'tiles is not defined', 'pages.mjs', "tile({icon: 'receipt'", "tiles({icon: 'receipt'"],
  ['an import', 'import', 'node:fs', 'pages.mjs', '// SAMPLE', "import fs from 'node:fs'\n// SAMPLE"],
  ['an unknown logo', 'logo', 'Payhub', 'pages.mjs', "icon: 'logo:Stripe', title: 'Stripe'", "icon: 'logo:Payhub', title: 'Stripe'"],
  ['an arrow to nowhere', 'map', 'no such node', 'pages.mjs', "{from: 'anna', to: 'web'}", "{from: 'anna', to: 'wbe'}"],
  ['a node outside the block', 'map', 'does not fit', 'pages.mjs', "id: 'stripe', at: [9, 2]", "id: 'stripe', at: [10, 2]"],
  ['a class that does not exist', 'name', 'OrderServise', 'pages.mjs', ...text('See `OrderServise`')],
  ['a class in ordinary text', 'name', 'PaymentRouter', 'pages.mjs', ...text('The PaymentRouter decides')],
  ['a table that does not exist', 'name', 'paid_orders', 'pages.mjs', ...text('Table paid_orders')],
  ['a route that does not exist', 'name', '/v2/orders', 'pages.mjs', "route: '/orders'", "route: '/v2/orders'"],
  ['a file that does not exist', 'file', 'no file src/OrderServise.js', 'pages.mjs', "file: 'src/OrderService.js'", "file: 'src/OrderServise.js'"],
  ['lines beyond the file', 'lines', 'are wrong', 'pages.mjs', "lines: ['7-23']", "lines: ['7-230']"],
  ['a note without its line', 'lines', 'line 40 has a note', 'pages.mjs', '[15, 16, 18]', '[15, 16, 40]'],
  ['broken JSON', 'example', 'JSON is broken', 'pages.mjs', '"cart": 77\\n}', '"cart" 77\\n}'],
  ['a field that does not exist', 'name', 'basket', 'pages.mjs', '"cart": 77', '"basket": 77'],
  ['a number typed into a counter', 'counted', 'typed by hand', 'pages.mjs', "'{files}'", "'14'"],
  ['a number typed into a text', 'counted', 'number 61', 'pages.mjs', ...text('It has 61 tests')],
  ['a fact that does not exist', 'fact', '{filez}', 'pages.mjs', "'{files}'", "'{filez}'"],
  ['a fact that only prints', 'counted', 'only prints', 'project.json', 'find src -type f | wc -l', 'echo 14'],
  ['a fact that does not count', 'counted', 'not a number', 'project.json', 'find src -type f | wc -l', 'ls src'],
  ['a claim without a run', 'proof', 'names no proof', 'pages.mjs', "from: ['run'], proof: 'tests'", "from: ['run']"],
  ['a run that failed', 'proof', 'failed with code 1', 'proofs/tests.json', '"exit": 0', '"exit": 1'],
  ['a run on another commit', 'proof', 'Run it again', 'proofs/tests.json', /"commit": "\w{8}/, '"commit": "00000000'],
  ['a run on changed code', 'proof', 'changed src/Stock.js', 'proofs/tests.json', '"changed": []', '"changed": [" M src/Stock.js"]'],
  ['no origin of a page', 'origin', 'where the page comes from', 'pages.mjs', "{from: ['read']}", '{}'],
  ['a link to nowhere', 'link', '#nowhere', 'pages.mjs', ...text('See [the page](#nowhere)')],
  ['a key', 'secret', 'API key', 'pages.mjs', ...text('Key `sk_' + 'live_abcdefghijklmnop`')],
  ['a real address', 'secret', 'may be real', 'pages.mjs', ...text('Write to anna@bookshop.com')],
  ['an unfinished text', 'unfinished', 'TODO', 'pages.mjs', ...text('TODO describe')],
  ['an emoji', 'icon', 'Use an icon', 'pages.mjs', ...text('A paid cart \u{1F4DA}')],
  ['English words in a Russian PDF', 'language', 'still in English', 'project.json', '"language": "en"', '"language": "ru"'],
  ['a setting with a typo', 'settings', 'Close: scope', 'project.json', '"scope":', '"scop":'],
  ['an exception without a reason', 'settings', 'needs a reason', 'project.json', '"notInCode": {}', '"notInCode": {"Foo": ""}'],
  ['a scope that does not exist', 'settings', 'no such folder', 'project.json', '["src", "db"]', '["src", "sql"]'],
  ['an arrow the code does not have', 'claim', 'never calls giveBack', 'pages.mjs', "'`charge` the card'", "'`giveBack` the money'"],
  ['an arrow without a file', 'claim', 'in which file', 'pages.mjs', "'a', 'OrderService.js']", "'a']"],
  ['an arrow between strangers', 'claim', 'never mentions Stock', 'pages.mjs', "title: 'Payments', text: 'our module'", "file: 'RefundService.js', title: 'Payments', text: 'our module'"],
  ['a table marked too little', 'claim', 'does "write"', 'pages.mjs', "'a'], 'write', 'write', 'write', 'call'", "'a'], 'write', '', 'write', 'call'"],
  ['a table marked too much', 'claim', 'only does "write"', 'pages.mjs', "'d'], '', 'write', 'read'", "'d'], '', 'remove', 'read'"],
  ['a table the code never touches', 'claim', 'never touches it', 'pages.mjs', "'d'], '', 'write', 'read'", "'d'], 'read', 'write', 'read'"],
  ['a function that does not exist', 'claim', 'no function repay', 'pages.mjs', "'RefundService.js#refund', '", "'RefundService.js#repay', '"],
  ['a weak spot without evidence', 'claim', 'shows no evidence', 'pages.mjs', ", at: 'StripeClient.js#charge'", ''],
  ['a weak spot in a whole file', 'claim', 'is a whole file', 'pages.mjs', "at: 'StripeClient.js#charge'", "at: 'StripeClient.js'"],
  ['an exception nobody needs', 'settings', 'is not needed', 'project.json', '"notInCode": {}', '"notInCode": {}, "indirect": {"Pay > carts": "it is done by a trigger"}'],
  ['a long sentence', 'wording', 'a sentence of', 'pages.mjs', ...text('Anna pays ' + 'and waits for the answer of the shop '.repeat(3))],
  ['officialese', 'wording', '"utilizes": use', 'pages.mjs', ...text('It utilizes a paid cart')],
  ['a second name of one thing', 'terms', 'is called "Order"', 'pages.mjs', "'Agree on one word'", "'Agree on the purchase'"],
  ['a word before its explanation', 'terms', 'but only page', 'project.json', '"instead": ["purchase"], "known": "an ordinary word of every shop"', '"instead": ["purchase"]'],
  ['a word nobody explains', 'terms', 'no page explains it', 'pages.mjs', "'Payment', 'Refund']", "'Payment']"],
  ['a call without words', 'access', 'has no words', 'pages.mjs', "'paid', 'back'", "'', 'back'"],
  ['a link that says nothing', 'link', 'does not say where', 'pages.mjs', ...text('Read [here](#pay)')],
  ['two links with the same words', 'link', 'elsewhere the same words', 'pages.mjs', ...text('See [the page](#pay) and [the page](#ch2)')],
  ['brand colours that look the same', 'colors', 'too alike', 'project.json', '"brand": "#2456c9",', '"brand": "#2456c9", "also": ["#0f766e", "#0f7a6e", "#2a5ac4"],'],
  ['blocks read in another order', 'layout', 'is read after it', 'pages.mjs', "  [4, 2, stat('files', '{files}', 'files of working code')],\n", "  [8, 2, tile({icon: 'files', title: 'Files', text: 'The code', wide: true})],\n  [6, 2, tile({icon: 'files', title: 'Files', text: 'The code', wide: true})],\n", LAYOUT],
  ['a technology without a logo', 'logo', 'has no logo', 'pages.mjs', "name: 'Stripe', kind", "name: 'Payhub', kind"],
  ['a logo file that is missing', 'logo', 'no file logos/node.svg', 'project.json', '"nodedotjs"', '"logos/node.svg"'],
  ['a technology the module does not use', 'claim', 'the module has no "kafka', 'pages.mjs', "seen: '/v1/charges'", "seen: 'kafka.send'"],
  ['a technology another file does not name', 'claim', 'package.json has no', 'pages.mjs', 'package.json > node --test', 'package.json > express'],
  ['a technology without a link', 'link', 'must be the https', 'pages.mjs', "url: 'https://docs.stripe.com/payments'", "url: 'docs.stripe.com'"],
  ['an invented version', 'claim', 'version 99.1', 'pages.mjs', "name: 'Node.js',", "name: 'Node.js', version: '99.1',"],
  ['a stack without ideas', 'stack', 'only tools and libraries', 'pages.mjs', "kind: 'approach', icon", "kind: 'tool', icon"],
  ['a technology named twice', 'stack', 'twice', 'pages.mjs', "name: 'PostgreSQL', kind", "name: 'Stripe', kind"],
  ['a stack of five', 'count', 'allowed 3, 4, 6, 8 or 9', 'pages.mjs', "  {name: 'Node.js',", "  {name: 'PostgreSQL', kind: 'tool', what: 'A database.', here: 'Keeps all the orders.', url: 'https://www.postgresql.org/', seen: 'CREATE TABLE'},\n  {name: 'Node.js',"],
  ['a colour chosen by hand', 'theme', 'remove the colour --mute', 'theme.css', '--radius', '--mute: #a6adba; --radius'],
  ['a brand that is not a colour', 'colors', 'must be a colour', 'project.json', '"#2456c9"', '"blue"'],
  ['a colour with an invented role', 'colors', 'has "button"', 'project.json', '"brand": "#2456c9",', '"brand": "#2456c9", "button": "#ff0000",'],
  ['a loud background', 'colors', 'too colourful', 'project.json', '"brand": "#2456c9",', '"brand": "#2456c9", "page": "#ffe08a",'],
  ['a brand colour from nowhere', 'colors', 'where the brand colour was found', 'project.json', '"a placeholder of the sample"', '""'],
  ['an illustration with its own colours', 'color', 'has its own colours: #ff8800', 'art/shop.svg', 'var(--a)', '#ff8800'],
  ['an illustration with a named colour', 'color', 'has its own colours: tomato', 'art/shop.svg', 'stroke="var(--a)"', 'stroke="tomato"'],
  ['an illustration with a colour that does not exist', 'color', 'there is no colour --a9', 'art/shop.svg', 'var(--a)', 'var(--a9)'],
  ['a layout rule in the theme', 'theme', 'may hold only', 'theme.css', ':root {', '.panel { padding: 3px }\n:root {'],
  ['a missing shape', 'theme', '--radius is missing', 'theme.css', '--radius: 12px;', ''],
  ['too much text', 'layout', 'too full', 'pages.mjs', ...text('Anna pays for the cart and waits. '.repeat(9)), LAYOUT],
  ['a name torn in the middle', 'layout', 'torn in the middle', 'pages.mjs', ...text('See `' + 'abcdefghij'.repeat(5) + '`'), LAYOUT],
  ['an empty module', 'layout', 'modules are empty', 'pages.mjs', "  [4, 2, stat('database', '{tables}', 'tables', 'b')],\n", '', LAYOUT],
  ['a title of two lines', 'layout', 'does not fit on one line', 'pages.mjs', "'Who changes which table'", "'Who changes which table " + 'and why it matters so much '.repeat(3) + "'", LAYOUT],
  ['only one chapter of seven', 'chapters', 'seven are needed', 'pages.mjs', '// SAMPLE', '// sample', false, 'build'],
  ['a sample left inside', 'unfinished', 'text of the sample', 'pages.mjs', '// SAMPLE', '// sample', false, 'build'],
  ['a short PDF without the main path', 'short', 'the main path in order', 'short.mjs', "reuse('path')", '', false, 'build'],
  ['a short PDF that is too short', 'short', 'has 9 pages', 'short.mjs', "reuse('map')\nreuse('words')\nreuse('stack')\n", '', false, 'build'],
  ['a short PDF without the main thing first', 'short', 'must be essentials', 'short.mjs', "essentials('Paying in six sentences', {from: ['read']}, [", "reuse('map')\nessentials('Paying in six sentences', {from: ['read']}, [", false, 'build'],
  ['a page twice in the short PDF', 'short', 'two pages have the title', 'short.mjs', "reuse('words')", "reuse('words')\nreuse('words')", false, 'build'],
  ['a sample left in the short PDF', 'unfinished', 'still in short.mjs', 'short.mjs', '// SAMPLE', '// sample', false, 'build'],
  ['a page the full PDF does not have', 'short', 'no page with this id', 'short.mjs', "reuse('path')", "reuse('road')"],
  ['a chapter in the short PDF', 'short', 'has no chapters', 'short.mjs', 'export default ({cover, essentials, questions, reuse}) => {', "export default (k) => {\nconst {cover, essentials, questions} = k, reuse = (id) => id === 'map' ? k.chapter({title: 'One', idea: 'One thing.', icon: 'compass', art: 'art/shop.svg', goals: ['a', 'b', 'c']}) : k.reuse(id)"],
  ['a word the short PDF does not explain', 'terms', 'Refund', 'short.mjs', "reuse('words')\n", ''],
  ['five thoughts instead of six', 'count', 'thoughts', 'short.mjs', "  {icon: 'path', title: 'How it goes', text: 'Lock the cart, set the book aside, charge the card, save the order.'},\n", ''],
  ['an unknown version', 'settings', 'versions is', 'project.json', '["full", "short"]', '["full", "brief"]'],
  ['a version nobody asked for', 'settings', 'has no "short"', 'project.json', '["full", "short"]', '["full"]', false, 'check', true],
  ['a file nobody mentions', 'coverage', 'never mentions db/schema.sql', 'pages.mjs', '// SAMPLE', '// sample', false, 'build'],
]

let wrong = 0
const restore = () => Object.entries(files).forEach(([f, body]) => fs.writeFileSync(path.join(work, f), body))
const fail = (name, why, problems = []) => { wrong++; console.log(`NOT CAUGHT: ${name}. ${why}\n  ${problems.slice(0, 5).map((p) => `[${p.id}] ${p.text}`).join('\n  ')}`) }
try {
  const clean = await inspect(work)
  if (clean.problems.length) fail('the untouched sample must be clean', '', clean.problems)
  const brief = await inspect(work, 'check', {short: true})
  if (brief.problems.length) fail('the untouched short sample must be clean', '', brief.problems)
  // One version alone, and a link to a page that stayed in the full PDF.
  const put = (f, ...pairs) => fs.writeFileSync(path.join(work, f), pairs.reduce((s, [a, b]) => { if (!s.includes(a)) fail('the sample has changed', a); return s.replace(a, b) }, files[f]))
  put('project.json', ['["full", "short"]', '["full"]'])
  fs.rmSync(path.join(work, 'short.mjs'))
  const alone = await inspect(work, 'check', {browser: false})
  if (alone.problems.length) fail('only the full PDF', '', alone.problems)
  restore()
  put('pages.mjs', ['The lock is held until', 'See [the size](#size). The lock is held until'], ["page('The module is small", "page('The module is small"])
  const far = await inspect(work, 'check', {browser: false, short: true})
  if (!fs.existsSync(path.join(work, 'short.mjs')) || far.problems.some((x) => x.id === 'link')) fail('a link to a page of the full PDF', '', far.problems)
  restore()
  for (const [name, id, part, file, old, fresh, browser = false, mode = 'check', short = file === 'short.mjs'] of cases.filter((_, i) => i % parts === part_ - 1)) {
    const body = files[file].replace(old, () => fresh)
    if (body === files[file]) { fail(name, `the sample has no "${old}" any more`); continue }
    fs.writeFileSync(path.join(work, file), body)
    const {problems} = await inspect(work, mode, {browser, short})
    if (!problems.some((p) => p.id === id && p.text.includes(part))) fail(name, `expected [${id}] with "${part}"`, problems)
    restore()
  }

  // The palette keeps its promises for any brand colour, on light and dark pages.
  if (part_ === 1) for (const page of [undefined, '#faf8f3', '#0f1115']) for (let h = 0; h < 216; h++) {
    const brand = '#' + [h % 6, Math.floor(h / 6) % 6, Math.floor(h / 36)].map((v) => (v * 51).toString(16).padStart(2, '0')).join(''), found = []
    const p = palette({brand, page}, (text) => found.push({id: 'colors', text}))
    checkPalette(p, ['a', 'b', 'c', 'd'], (id, text) => found.push({id, text}))
    if (JSON.stringify(p) !== JSON.stringify(palette({brand, page}))) found.push({id: 'colors', text: 'another palette the second time'})
    if (found.length) fail(`the palette of ${brand} on ${page ?? 'its own page'}`, '', found)
  }

  // Imports of every language, on a made-up project.
  const code = {
    'src/shop/A.java': 'import org.fast.db.Query;\nimport java.util.List;\nimport com.shop.pay.Card;\nimport static org.other.tool.Do.it;', 'src/com/shop/pay/Card.java': '',
    'web/a.ts': "import x from 'left-lib/deep'\nimport y from './mine'\nimport fs from 'node:fs'\nimport z from '@team/kit/a'", 'web/package.json': '{"dependencies": {"left-lib": "1", "@team/kit": "2"}}',
    'job/a.py': 'import os\nfrom web_kit import run\n', 'job/requirements.txt': 'web-kit==1.0', 'go.mod': 'module shop.dev/app', 'cmd/a.go': 'import (\n  "fmt"\n  "example.com/fast/log"\n  "shop.dev/app/pay"\n)',
  }
  const source = {files: Object.keys(code), scope: Object.keys(code), text: (f) => code[f]}, said = []
  checkStack({source, project: {notInStack: {'org.other.tool': 'only for tests'}}, used: {stack: [{name: 'Idea', kind: 'approach', seen: 'x > nothing'}]}, say: (id, text) => said.push({id, text})})
  const got = said.map((x) => x.text.match(/imports (\S+),/)?.[1] ?? x.text).sort().join(' '), want = '@team/kit example.com/fast/log left-lib org.fast.db web_kit'
  if (got !== want) fail('a library the stack does not show', `expected ${want}, got ${got}`)
  const gone = []
  await checkLinks(new Map([['https://no-such-site.invalid/', 'Nothing']]), (id, text) => gone.push({id, text}))
  if (!gone.length) fail('a link to a site that does not exist', '')
} finally { restore() }
console.log(`Part ${part_} of ${parts}, ${cases.length + 2} planted mistakes in all, ${wrong} not caught`)
process.exit(wrong ? 1 : 0)
