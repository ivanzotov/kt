// Breaks the sample in one place at a time and expects the check to name exactly that mistake.
//   node .github/scripts/test_pdf.mjs <folder made by sample.sh>/pdf [1/4]
// 1/4 runs a quarter of the mistakes. Give each quarter a folder of its own and run them side by side.
import fs from 'node:fs'
import path from 'node:path'
import {checkLinks, checkStack} from '../../scripts/pdf/claims.mjs'
import os from 'node:os'
import {failed, prove, unrecorded} from '../../scripts/pdf/facts.mjs'
import {checkSurvey, survey} from '../../scripts/pdf/survey.mjs'
import {checkFonts, typograph} from '../../scripts/pdf/typography.mjs'
import {palette} from '../../scripts/pdf/colors.mjs'
import {checkPalette, russian} from '../../scripts/pdf/rules.mjs'
import {iconsFor} from '../../scripts/pdf/signs.mjs'
import {columns, treeRows} from '../../scripts/pdf/tree.mjs'
import {crossings} from '../../scripts/pdf/logic.mjs'
import {sameHand, sumOf, takeAnswers, unread, writeList} from '../../scripts/pdf/voice.mjs'
import {checkScreens, lead, linesOf, shows, spread, withoutGaps, writeAnswer} from '../../scripts/pdf/screen.mjs'
import {claimsOf, noPlace, takeFacts, writeFacts} from '../../scripts/pdf/truth.mjs'
import {checkQuestions, countPoints, handOver, openAnswers, readersOf, textParts} from '../../scripts/pdf/newcomer.mjs'
import {isVisual} from '../../scripts/pdf/survey.mjs'
import {makeReader, ownNames} from '../../scripts/pdf/reader.mjs'
import {main} from '../../scripts/pdf/engine.mjs'
import {limitsOf, timesOf} from '../../scripts/pdf/complete.mjs'
import {inspect, next, python, tryHtml} from '../../scripts/pdf/kt.mjs'

const work = path.resolve(process.argv[2])
const [part_, parts] = (process.argv[3] ?? '1/1').split('/').map(Number)
const files = Object.fromEntries(['pages.mjs', 'short.mjs', 'project.json', 'screens/order.json', 'theme.css', 'art/shop.svg', 'proofs/tests.json'].map((f) => [f, fs.readFileSync(path.join(work, f), 'utf8')]))
const tile = "title: 'Order', text: 'A paid cart that never changes again. Table `orders`'"
const text = (words) => [tile, `title: 'Order', text: '${words}'`]
const LAYOUT = true
/** A page with the files of all four parts of the sample. */
const firstFiles = (more = '') => "firstFiles(null, {from: ['read']}, {parts: {Payments: [['flow-arrow', '`OrderService.js`', 'the whole payment'], ['plugs-connected', '`routes.js`', 'the endpoint']], Stock: [['books', '`Stock.js`', 'reserves a book'], ['arrow-u-up-left', '`RefundService.js`', 'returns the money']], Website: [['browser', '`index.html`', 'the cart'], ['receipt', '`OrderCard.js`', 'the paid order']], Letters: [['envelope-simple', '`Letters.js`', 'the receipt'], ['test-tube', '`orders.test.js`', 'the tests']]}" + more + '})\n\n'
/** The larger checks are spread over the parts. */
const turn = (n) => (n - 1) % parts === part_ - 1

// [what is broken, id of the problem, part of its text, file, old, new, needs the browser, mode]
const cases = [
  ['a page without a block', 'size', 'allowed', 'pages.mjs', "[4, 2, stat('files'", "[6, 2, stat('files'"],
  ['HTML in a text', 'html', 'HTML', 'pages.mjs', ...text('A <br> cart')],
  ['raw HTML instead of a block', 'block', 'must go through a block', 'pages.mjs', "[12, 1, note(", "[12, 1, '<div>x</div>'], [12, 1, note("],
  ['an unknown icon', 'icon', 'Close: receipt', 'pages.mjs', "icon: 'receipt', tone: 'none', title: 'Order'", "icon: 'receit', tone: 'none', title: 'Order'"],
  ['an unknown tone', 'tone', 'no tone "blue"', 'pages.mjs', "tone: 'a', title: 'Payment'", "tone: 'blue', title: 'Payment'"],
  ['a number in the place of an icon', 'logic', 'a number stands in the place of an icon', 'pages.mjs', "icon: 'receipt', tone: 'none', title: 'Order'", "icon: 'number-circle-one', tone: 'none', title: 'Order'"],
  ['a row of steps that grows over its block', 'layout', 'higher than its block', 'theme.css', ':root {', '.steps .in { padding-bottom: 90px !important }\n:root {', LAYOUT],
  ['a line at the bottom that is too long', 'layout', 'the line at the bottom does not fit', 'theme.css', ':root {', 'footer > :nth-last-child(2) { padding-left: 1500px }\n:root {', LAYOUT],
  ['a column of a sequence that touches its frame', 'layout', 'the name touches its frame', 'theme.css', ':root {', '.who { gap: 400px !important }\n:root {', LAYOUT],
  ['an icon that is not in the middle of its square', 'layout', 'is not in the middle of its square', 'theme.css', ':root {', '.chip { display: block !important }\n:root {', LAYOUT],
  ['a hint that is the title of the answer', 'teaching', 'gives the answer away', 'pages.mjs', "'[Look at the map](#map)'", "'[Only the payment service sends requests to Stripe](#map)'"],
  ['an icon outside the set', 'icon', 'is not in the set', 'pages.mjs', "icon: 'receipt', tone: 'none', title: 'Order'", "icon: 'airplane', tone: 'none', title: 'Order'"],
  ['an icon of the project nobody uses', 'settings', 'icon "airplane" is not used', 'project.json', '"icons": {', '"icons": {"airplane": "a delivery by air", '],
  ['another icon for a part', 'parts', 'gives this part credit-card', 'pages.mjs', "icon: 'credit-card', tone: 'a', title: 'Payments'", "icon: 'receipt', tone: 'a', title: 'Payments'"],
  ['two parts of one colour', 'settings', 'have the same tone', 'project.json', '"browser", "tone": "c"', '"browser", "tone": "b"'],
  ['a ready page without its data', 'options', '"threat" is missing', 'pages.mjs', "threat: 'If", "treat: 'If"],
  ['a sketch instead of a recorded screen', 'options', 'only screens that exist', 'pages.mjs', "after: {screen: 'order'", "after: {sketch: 'order'"],
  ['a ready page never used', 'ready', 'made with legend', 'pages.mjs', '// SAMPLE', '// sample', false, 'build'],
  ['a cheat sheet that says something new', 'sheet', 'stands on no page before', 'pages.mjs', "'I was charged twice', 'Refund one of them'", "'I was charged twice', 'Call the bank of the buyer'"],
  ['a document without a cheat sheet', 'ready', 'made with sheet', 'pages.mjs', "sheet(null, {id: 'sheet', from: ['read']}, {", "void ({", false, 'build'],
  ['a document that corrects no wrong belief', 'ready', 'made with myths', 'pages.mjs', "myths('A second click is not refused, it waits', {id: 'myths', from: ['read']}, {rows: [", 'void ({rows: [', false, 'build'],
  ['one wrong belief alone', 'count', 'myths', 'pages.mjs', "  ['No answer from Stripe means that no money was taken', 'The card may be charged although the answer is lost', '`StripeClient.js`', 'cloud-slash'],\n  ['A reserved book stays reserved until it is paid', 'After 15 minutes `releaseOld` returns the copy to the stock', '`Stock.js`', 'timer'],\n", ''],
  ['a quote with a changed word', 'quote', 'letter by letter', 'pages.mjs', "text: 'Keeps a book for one cart while its owner is paying.'", "text: 'Keeps a book for one cart while the buyer is paying.'"],
  ['a quote from a place that is not there', 'quote', 'names no file', 'pages.mjs', "is paying.', at: 'Stock.js:5'})", "is paying.', at: 'Shelf.js:5'})"],
  ['two comparisons in one document', 'teaching', 'Keep the one that explains most', 'pages.mjs', '// A document has one comparison at most.\n', "analogy('The counter of a shop keeps what is reserved', {id: 'analogy-2'}, {\n  like: 'a book that the shop assistant puts behind the counter',\n  same: [['bookmark-simple', 'The counter', 'The list of reserved copies, one for each cart'], ['shopping-cart', 'The name on it', 'The number of the cart that asked for the copy']],\n  ends: [['power', 'Nobody remembers', 'After a restart the list is empty, an assistant would still know'], ['clock', 'No closing time', 'A copy returns to the stock only when `releaseOld` is called']],\n})\n"],
  ['a comparison without its limits', 'count', 'analogy', 'pages.mjs', "ends: [['power', 'Nobody remembers', 'After a restart the list is empty, an assistant would still know'], ", 'ends: ['],
  ['a chapter that asks nothing first', 'teaching', 'asks nothing before it starts', 'pages.mjs', "  ask: ['A book is reserved and a card is charged. Which do you expect to happen first?', 'run-2'],\n", ''],
  ['a question of a chapter answered in another one', 'teaching', 'is not in this chapter', 'pages.mjs', "do you expect to happen first?', 'run-2'],", "do you expect to happen first?', 'map'],"],
  ['a question about a page asked twice', 'teaching', 'send the reader to the same page', 'pages.mjs', "hint: '[Look at the terms](#words)'", "hint: '[Look at the map](#map)'"],
  ['a failure without a status', 'logic', 'whether that is a problem or meant', 'pages.mjs', "example: true, status: 'problem'}", 'example: true}'],
  ['something bad without a status', 'logic', 'the reader cannot see whether', 'pages.mjs', "title: 'Before', status: 'solved'}", "title: 'Before'}"],
  ['a status that does not exist', 'options', 'no status "broken"', 'pages.mjs', "example: true, status: 'problem'}", "example: true, status: 'broken'}"],
  ['a decision nobody can find', 'claim', 'not where that was decided', 'pages.mjs', "title: 'Before', status: 'solved'}", "title: 'Before', status: 'intended'}"],
  ['a decision in a file that does not exist', 'claim', 'no-such.md', 'pages.mjs', "title: 'Before', status: 'solved'}", "title: 'Before', status: ['intended', 'no-such.md:3']}"],
  ['an intended page without the reason', 'options', 'say in sub why', 'pages.mjs', "example: true, status: 'problem'}", "example: true, status: ['intended', 'owner']}"],
  ['a note where four parts fill the page', 'count', 'leave out the note', 'pages.mjs', 'tree(null,', firstFiles(", note: ['info', 'Start with the payment.']") + 'tree(null,', false, 'check'],
  ['a mistyped option', 'options', 'no option "colour"', 'pages.mjs', "tone: 'a', title: 'Payment'", "colour: 'b', title: 'Payment'"],
  ['a role that does not exist', 'options', 'there is no role "rum"', 'pages.mjs', "{id: 'run-1', role: 'run'", "{id: 'run-1', role: 'rum'"],
  ['an unknown block', 'content', 'tiles is not defined', 'pages.mjs', "tile({icon: 'receipt'", "tiles({icon: 'receipt'"],
  ['an import', 'import', 'node:fs', 'pages.mjs', '// SAMPLE', "import fs from 'node:fs'\n// SAMPLE"],
  ['an unknown logo', 'logo', 'Payhub', 'pages.mjs', "icon: 'logo:Stripe', title: 'Stripe'", "icon: 'logo:Payhub', title: 'Stripe'"],
  ['an arrow to nowhere', 'map', 'no such node', 'pages.mjs', "{from: 'buyer', to: 'web'}", "{from: 'buyer', to: 'wbe'}"],
  ['an arrow beside its boxes', 'map', 'past the edge of a box', 'pages.mjs', "to: 'stripe', tone: 'a', shift: -10", "to: 'stripe', tone: 'a', shift: -48"],
  ['a node outside the block', 'map', 'does not fit', 'pages.mjs', "id: 'stripe', at: [9, 2]", "id: 'stripe', at: [10, 2]"],
  ['a class that does not exist', 'name', 'OrderServise', 'pages.mjs', ...text('See `OrderServise`')],
  ['a class in ordinary text', 'name', 'PaymentRouter', 'pages.mjs', ...text('The PaymentRouter decides')],
  ['a table that does not exist', 'name', 'paid_orders', 'pages.mjs', ...text('Table paid_orders')],
  ['a route that does not exist', 'name', '/v2/orders', 'pages.mjs', "route: '/orders'", "route: '/v2/orders'"],
  ['a file that does not exist', 'file', 'no file src/OrderServise.js', 'pages.mjs', "file: 'src/OrderService.js'", "file: 'src/OrderServise.js'"],
  ['lines beyond the file', 'lines', 'are wrong', 'pages.mjs', "lines: ['7-23']", "lines: ['7-230']"],
  ['a note without its line', 'lines', 'line 40 has a note', 'pages.mjs', '[15, 16, 18]', '[15, 16, 40]'],
  ['broken JSON', 'example', 'JSON is broken', 'pages.mjs', '"cart": 77\\n}', '"cart" 77\\n}'],
  ['broken JSON with something left out', 'example', 'JSON is broken', 'pages.mjs', '"cart": 77\\n}', '"cart" 77, …}'],
  ['a helper script in the work folder', 'import', 'stands beside the work folder', 'pages.mjs', '// SAMPLE', "// SAMPLE import x from 'node:http'"],
  ['a field that does not exist', 'name', 'basket', 'pages.mjs', '"cart": 77', '"basket": 77'],
  ['a number typed into a counter', 'counted', 'typed by hand', 'pages.mjs', "'{source_files}'", "'14'"],
  ['a number typed into a text', 'counted', 'number 61', 'pages.mjs', ...text('It has 61 tests')],
  ['a fact that does not exist', 'fact', '{source_filez}', 'pages.mjs', "'{source_files}'", "'{source_filez}'"],
  ['a fact that only prints', 'counted', 'only prints', 'project.json', 'find src -type f | wc -l', 'echo 14'],
  ['a fact that does not count', 'counted', 'not a number', 'project.json', 'find src -type f | wc -l', 'ls src'],
  ['a claim without a run', 'proof', 'names no proof', 'pages.mjs', "from: ['run'], proof: 'tests'", "from: ['run']"],
  ['a run that failed', 'proof', 'failed with code 1', 'proofs/tests.json', '"exit": 0', '"exit": 1'],
  ['a run that does not say what it had to show', 'proof', "prove tests --expect '", 'proofs/tests.json', /"expect": \[[^\]]*\]/, '"expect": []'],
  ['a run without the expected words', 'proof', 'does not say "201 Created"', 'proofs/tests.json', '"exit": 0', '"exit": 0, "missing": ["201 Created"]'],
  ['a value the run does not have', 'proof', 'shows order: 1043', 'pages.mjs', '"order": 1042,', '"order": 1043,'],
  ['values of another run', 'proof', 'the run "tests" does not', 'pages.mjs', "proof: ['tests', 'order']", "proof: 'tests'"],
  ['an answer cut without a word', 'proof', 'leaves out book', 'pages.mjs', '"book": "The Long Road",\\n  "paid": true\\n}\',\n  errors', '"paid": true\\n}\',\n  errors'],
  ['a run on another commit', 'proof', 'Run it again', 'proofs/tests.json', /"commit": "\w{8}/, '"commit": "00000000'],
  ['a run on changed code', 'proof', 'changed src/Stock.js', 'proofs/tests.json', '"changed": []', '"changed": [" M src/Stock.js"]'],
  ['no origin of a page', 'origin', 'where the page comes from', 'pages.mjs', "{from: ['read']}", '{}'],
  ['a link to nowhere', 'link', '#nowhere', 'pages.mjs', ...text('See [the page](#nowhere)')],
  ['a key', 'secret', 'API key', 'pages.mjs', ...text('Key `sk_' + 'live_abcdefghijklmnop`')],
  ['a real address', 'secret', 'may be real', 'pages.mjs', ...text('Write to anna@bookshop.com')],
  ['an unfinished text', 'unfinished', 'TODO', 'pages.mjs', ...text('TODO describe')],
  ['an emoji', 'icon', 'Use an icon', 'pages.mjs', ...text('A paid cart \u{1F4DA}')],
  ['a language without its words', 'settings', 'words.contents is missing', 'project.json', '"language": "en"', '"language": "fr"'],
  ['a setting with a typo', 'settings', 'Close: scope', 'project.json', '"scope":', '"scop":'],
  ['an exception without a reason', 'settings', 'needs a reason', 'project.json', '"notInCode": {}', '"notInCode": {"Foo": ""}'],
  ['a scope that does not exist', 'settings', 'no such folder', 'project.json', '["src", "db"]', '["src", "sql"]'],
  ['an arrow the code does not have', 'claim', 'never calls giveBack', 'pages.mjs', "'`charge` the card'", "'`giveBack` the money'"],
  ['an arrow without a file', 'claim', 'in which file', 'pages.mjs', "'a', 'OrderService.js']", "'a']"],
  ['an arrow between strangers', 'claim', 'never mentions Stock', 'pages.mjs', "title: 'Payments', text: 'this module'", "file: 'RefundService.js', title: 'Payments', text: 'this module'"],
  ['a table marked too little', 'claim', 'does "write"', 'pages.mjs', "'a'], 'write', 'write', 'write', 'call'", "'a'], 'write', '', 'write', 'call'"],
  ['a table marked too much', 'claim', 'only does "write"', 'pages.mjs', "'none'], '', 'write', 'read'", "'none'], '', 'remove', 'read'"],
  ['a table the code never touches', 'claim', 'never touches it', 'pages.mjs', "'none'], '', 'write', 'read'", "'none'], 'read', 'write', 'read'"],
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
  ['blocks read in another order', 'layout', 'is read after it', 'pages.mjs', "  [4, 2, stat('files', '{source_files}', 'source files', 'none')],\n", "  [8, 2, tile({icon: 'files', title: 'Files', text: 'The code', wide: true})],\n  [6, 2, tile({icon: 'files', title: 'Files', text: 'The code', wide: true})],\n", LAYOUT],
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
  ['an abbreviation nobody explains', 'terms', 'abbreviation "JWT"', 'pages.mjs', ...text('A paid cart with a JWT inside')],
  ['a title that names a topic', 'style', 'names a topic', 'pages.mjs', "'Who changes which table'", "'Overview'"],
  ['a title with a period', 'typography', 'ends with a period', 'pages.mjs', "'Who changes which table'", "'Who changes which table.'"],
  ['texts that end in two ways', 'style', 'End them the same way', 'pages.mjs', ...text('A paid cart that never changes again.')],
  ['a sentence full of names', 'style', 'names from the code in one sentence', 'pages.mjs', ...text('Here `pay` asks `lockById` before `findByCart` reads what `setAside` and then `charge` did')],
  ['an excuse for a text that is not there', 'settings', 'no page has this text', 'project.json', '"notInCode": {}', '"notInCode": {}, "style": {"No such text": "it reads better this way"}'],
  ['a font without a file', 'theme', 'no @font-face gives it a file', 'theme.css', "--font: 'Inter Variable'", "--font: 'Helvetica Neue'"],
  ['corners out of range', 'theme', 'from 0px to 24px', 'theme.css', '--radius: 12px', '--radius: 2em'],
  ['a missing shape', 'theme', '--radius is missing', 'theme.css', '--radius: 12px;', ''],
  ['too much text', 'layout', 'too full', 'pages.mjs', ...text('Anna pays for the cart and waits. '.repeat(9)), LAYOUT],
  ['a name torn in the middle', 'layout', 'torn in the middle', 'pages.mjs', ...text('See `' + 'abcdefghij'.repeat(5) + '`'), LAYOUT],
  ['an empty module', 'layout', 'modules are empty', 'pages.mjs', "  [4, 2, stat('table', '{tables}', 'tables', 'none')],\n", '', LAYOUT],
  ['a title of two lines', 'layout', 'does not fit on one line', 'pages.mjs', "'Who changes which table'", "'Who changes which table " + 'and why it matters so much '.repeat(3) + "'", LAYOUT],
  ['only one chapter of seven', 'chapters', 'seven are needed', 'pages.mjs', '// SAMPLE', '// sample', false, 'build'],
  ['a sample left inside', 'unfinished', 'text of the sample', 'pages.mjs', '// SAMPLE', '// sample', false, 'build'],
  ['a short version without the main path', 'story', 'no page has the role "run"', 'short.mjs', "reuse('run-1')\nreuse('run-2')\nreuse('run-3')\nreuse('screen')\n// The ideas behind it.\nreuse('idea-lock')\nreuse('idea-book')\n", '', false, 'build'],
  ['an idea before the run', 'story', 'Swap them', 'short.mjs', "reuse('run-1')\n", "reuse('idea-lock')\nreuse('run-1')\n", false, 'build'],
  ['a failure before the run', 'story', '(what goes wrong) stands before "One click sends', 'short.mjs', "reuse('run-1')\n", "reuse('failure')\nreuse('run-1')\n", false, 'build'],
  ['a short version without ideas', 'story', '1 pages have the role "idea"', 'short.mjs', "reuse('idea-lock')\n", '', false, 'build'],
  ['a short version without a local start', 'story', 'no page has the role "local"', 'short.mjs', "reuse('local')\n", '', false, 'build'],
  ['a short version without the changes', 'story', 'no page has the role "change"', 'short.mjs', "reuse('change')\n", '', false, 'build'],
  ['a full version without a local start', 'story', 'no page has the role "local"', 'pages.mjs', "id: 'local', role: 'local'", "id: 'local'", false, 'build'],
  ['a pull request without the silent stops', 'story', 'no page has the role "silent"', 'project.json', '"scope":', '"base": "HEAD", "scope":', false, 'build', true],
  ['a role left out that every document needs', 'settings', 'only silent, limits, before', 'project.json', '"notInCode": {}', '"notInCode": {}, "noPage": {"local": "it cannot be started here"}'],
  ['a reason that is not needed', 'settings', 'noPage["silent"] is not needed', 'project.json', '"notInCode": {}', '"notInCode": {}, "noPage": {"silent": "every error reaches the user"}'],
  ['a page left out without a reason', 'settings', 'needs a reason', 'project.json', '"notInCode": {}', '"notInCode": {}, "noPage": {"limits": ""}'],
  ['a step of the run without data', 'story', 'shows no data', 'pages.mjs', "  [5, 2, example({title: 'What is kept for the cart'", "  [5, 2, tile({icon: 'lock', tone: 'none', title: 'Lock', text: 'One cart, one request'})],\n  // [5, 2, example({title: 'What is kept for the cart'", false, 'build'],
  ['a step of the run without a place in the code', 'story', 'does not say where in the code', 'pages.mjs', /`lockById` lets(.*\n.*)`findByCart` finds(.*\n.*)`setAside` in `Stock` takes/, 'The lock lets$1The search finds$2The stock takes', false, 'build'],
  ['a run on one page', 'story', 'the run has one page', 'short.mjs', "reuse('run-1')\nreuse('run-2')\nreuse('run-3')\nreuse('screen')\n", "reuse('run-1')\n", false, 'build'],
  ['a result that does not exist', 'options', "result is 'before', 'after'", 'pages.mjs', "{id: 'run-1', role: 'run'", "{id: 'run-1', role: 'run', result: 'later'"],
  ['a result on a page that is no run', 'options', "only a page with role: 'run'", 'pages.mjs', "role: 'limits'", "role: 'limits', result: 'after'"],
  ['a run that only the short version has', 'story', "take it over: reuse('own-run')", 'short.mjs', /reuse\}\) => \{([\s\S]*?)reuse\('run-1'\)\n/, "reuse, page, tile}) => {$1page('A second click changes nothing at all', {id: 'own-run', role: 'run', from: ['read']}, [12, 2, tile({wide: true, icon: 'cursor-click', tone: 'none', title: 'One click', text: 'The method `pay` saves one order'})])\n", false, 'build'],
  ['a short version that is too short', 'short', 'has 9 pages', 'short.mjs', "reuse('map')\nreuse('words')\nreuse('meet')\n// One real run, step by step.\nreuse('run-1')\nreuse('run-2')\nreuse('run-3')\nreuse('screen')\n// The ideas behind it.\nreuse('idea-lock')\nreuse('idea-book')\n// Where it is in the code.\nreuse('tree')\nreuse('code')\n", '', false, 'build'],
  ['a short version without the main thing first', 'short', 'must be essentials', 'short.mjs', "essentials(null, {from: ['read']}, {", "reuse('map')\nessentials(null, {from: ['read']}, {", false, 'build'],
  ['a page twice in the short version', 'short', 'two pages have the title', 'short.mjs', "reuse('words')", "reuse('words')\nreuse('words')", false, 'build'],
  ['a sample left in the short version', 'unfinished', 'still in short.mjs', 'short.mjs', '// SAMPLE', '// sample', false, 'build'],
  ['a page the full version does not have', 'short', 'no page with this id', 'short.mjs', "reuse('code')", "reuse('road')"],
  ['a chapter in the short version', 'short', 'has no chapters', 'short.mjs', 'export default ({cover, essentials, questions, reuse}) => {', "export default (k) => {\nconst {cover, essentials, questions} = k, reuse = (id) => id === 'map' ? k.chapter({title: 'One', idea: 'One thing.', icon: 'compass', art: 'art/shop.svg', goals: ['a', 'b', 'c']}) : k.reuse(id)"],
  ['a word the short version does not explain', 'terms', 'Refund', 'short.mjs', "reuse('words')\n", ''],
  ['five thoughts instead of six', 'options', '"sure" is missing', 'short.mjs', "sure: '", "shure: '"],
  ['a person nobody introduced', 'example', 'made-up person nobody introduced', 'pages.mjs', ...text('The cart that Maria has paid for')],
  ['a person before the introduction', 'example', 'appears before', 'pages.mjs', "'chooses a book'", "'Anna chooses a book'"],
  ['a person in a title', 'example', 'the title names "Anna"', 'pages.mjs', "page('A second click no longer", "page('Anna and a second click no longer"],
  ['an example without the example', 'example', 'shows nothing of the example', 'pages.mjs', "{id: 'words', from: ['read'],", "{id: 'words', example: true, from: ['read'],"],
  ['a title for a page that has one', 'style', 'the usual title is "Technologies"', 'pages.mjs', 'stack(null', "stack('What the shop stands on'"],
  ['a line under the title of the cover', 'style', 'leave text out', 'pages.mjs', "cover({title: 'Order payment'", "cover({text: 'Ten minutes for people new here', title: 'Order payment'"],
  ['a will in a program', 'style', 'silent', 'pages.mjs', ...text('A paid cart that is silent about its errors')],
  ['chopped sentences', 'style', 'chopped sentences', 'pages.mjs', ...text('A cart. Paid once. Never changes. In a table.')],
  ['a colour without its part', 'logic', 'the colour of no part', 'project.json', ', "tone": "d"}', ', "tone": "good"}'],
  ['the icon of a part for something else', 'logic', 'belongs to the part "Payments"', 'pages.mjs', "icon: 'receipt', tone: 'none', title: 'Order'", "icon: 'credit-card', tone: 'none', title: 'Order'"],
  ['two things with one icon', 'logic', 'have the same icon', 'pages.mjs', "icon: 'receipt', tone: 'none', title: 'Order'", "icon: 'shopping-cart', tone: 'none', title: 'Order'"],
  ['a logo beside a title without the brand', 'logic', 'the logo of Stripe and does not name it', 'pages.mjs', "icon: 'receipt', tone: 'none', title: 'Order'", "icon: 'logo:Stripe', tone: 'none', title: 'Order'"],
  ['a title no icon fits', 'icon', 'no icon fits the title', 'pages.mjs', "icon: 'receipt', tone: 'none', title: 'Order'", "tone: 'none', title: 'Umbrella'"],
  ['a folder nobody explains', 'tree', 'what the folder "db" holds', 'pages.mjs', ", db: 'the tables'", ''],
  ['a folder that does not exist', 'tree', 'there is no folder "sql"', 'pages.mjs', "db: 'the tables'", "db: 'the tables', sql: 'the tables'"],
  ['a short version without the tree', 'short', 'where the files are', 'short.mjs', "reuse('tree')\n", '', false, 'build'],
  ['code before the tree', 'logic', 'where the files are before a file is named', 'short.mjs', "reuse('tree')\nreuse('code')", "reuse('code')\nreuse('tree')", false, 'build'],
  ['a map without a part', 'logic', 'leaves out "Stock"', 'pages.mjs', "icon: 'books', tone: 'b', title: 'Stock', text", "icon: 'archive', tone: 'none', title: 'Shelf', text"],
  ['an answer to somebody who did not ask', 'logic', 'never asked', 'pages.mjs', "['pay', 'web', 'order 1042', 'back', 'c']", "['db', 'web', 'order 1042', 'back', 'c']"],
  ['bars that do not add up', 'logic', 'add up to', 'pages.mjs', "'Lines of code in the largest files'", "'Where the {lines} lines are'"],
  ['a share the bars do not show', 'logic', 'the shares are', 'pages.mjs', "'Most of the code is in three files'", "'More than half of the code is in one file'"],
  ['one name for two numbers', 'logic', 'counts 6, the survey counts 7', 'project.json', '"source_files": "find src', '"files": "find src -type f | wc -l", "source_files": "find src'],
  ['a failure where nothing fails', 'logic', 'nothing fails', 'pages.mjs', /icon: 'cloud-slash', tone: 'bad', when(.*)\n(.*)tone: 'warn', when/, "icon: 'cloud-slash', tone: 'none', when$1\n$2tone: 'none', when"],
  ['a failure that goes back in time', 'logic', 'go back', 'pages.mjs', "when: '14:01:00'", "when: '13:01:00'"],
  ['icons glued together', 'layout', 'look glued together', 'pages.mjs', "    [null, '`RefundService`: refunds', '{refund_lines}', 'a', '{refund_lines} lines'],\n", ['one', 'two', 'three', 'four', 'five'].map((n) => `    ['number-circle-${n}', 'Refunds ${n}', '{refund_lines}', 'a', '{refund_lines} lines'],\n`).join(''), LAYOUT],
  ['words over an arrow', 'layout', 'cover an arrow', 'pages.mjs', "tone: 'a', back: true, shift: 10}", "tone: 'a', back: true, shift: 10, text: 'paid'}", LAYOUT],
  ['texts nobody else has read', 'read', 'second pair of eyes', 'pages.mjs', '// SAMPLE', '// sample', false, 'build'],
  // What the user sees.
  ['a field the answer does not have', 'example', 'no such field', 'pages.mjs', "{field: 'book'}", "{field: 'boook'}"],
  ['a value nobody sees', 'screen', 'does not show true', 'pages.mjs', "{field: 'paid', shows: 'Paid', how: 'The label appears only when `paid` is true.'}", "{field: 'paid'}"],
  ['another text without a reason', 'screen', 'Say in how', 'pages.mjs', "{field: 'paid', shows: 'Paid', how: 'The label appears only when `paid` is true.'}", "{field: 'paid', shows: 'Paid'}"],
  ['a text that is not on the screen', 'screen', 'does not show "Total"', 'pages.mjs', "{field: 'order'},", "{field: 'order', shows: 'Total'},"],
  ['a component that does not use the field', 'claim', 'never uses order', 'pages.mjs', "component: 'web/OrderCard.js'", "component: 'src/Stock.js'"],
  ['a component that does not exist', 'file', 'there is no file web/Card.js', 'pages.mjs', "component: 'web/OrderCard.js'", "component: 'web/Card.js'"],
  ['another endpoint than the recorded one', 'claim', 'was recorded with POST /orders', 'pages.mjs', "method: 'POST', route: '/orders', when: 'The button \"Pay\" in the cart',\n  screen", "method: 'GET', route: '/orders', when: 'The button \"Pay\" in the cart',\n  screen"],
  ['an answer typed by hand', 'example', 'the recorded answer has 1042', 'pages.mjs', "  screen: 'order', alt: 'The card of", "  answer: '{\"order\": 1043, \"book\": \"The Long Road\", \"paid\": true}', screen: 'order', alt: 'The card of"],
  ['two arrows from one line', 'options', 'has an arrow already', 'pages.mjs', "{field: 'book'},", "{field: 'book'}, {field: 'book'},"],
  ['a screen nobody recorded', 'file', 'there is no screens/orders.png', 'pages.mjs', "  screen: 'order', alt: 'The card of", "  screen: 'orders', alt: 'The card of"],
  ['before and now are the same picture', 'proof', 'the same picture', 'pages.mjs', "before: {screen: 'order-before'", "before: {screen: 'order'"],
  ['a change without a place', 'options', 'where it is seen', 'pages.mjs', "opening the letter.', after: 'The Long Road'}", "opening the letter.'}"],
  ['a picture of a real address', 'secret', 'anna@shop.com', 'screens/order.json', '"Continue shopping"', '"anna@shop.com"'],
  ['a picture of another commit', 'proof', 'was made on commit', 'screens/order.json', '"commit": "', '"commit": "0'],
  ['a base that does not exist', 'repo', 'base "nowhere"', 'project.json', '"scope":', '"base": "nowhere", "scope":'],
  ['a frontend that does not exist', 'repo', 'frontend "../web"', 'project.json', '"scope":', '"frontend": "../web", "scope":'],
  ['an unknown format', 'settings', 'formats is', 'project.json', '"formats": ["html"]', '"formats": ["web"]'],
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
  // One version alone, and a link to a page that stayed in the full version.
  const put = (f, ...pairs) => fs.writeFileSync(path.join(work, f), pairs.reduce((s, [a, b]) => { if (!s.includes(a)) fail('the sample has changed', a); return s.replace(a, b) }, files[f]))
  put('project.json', ['["full", "short"]', '["full"]'])
  fs.rmSync(path.join(work, 'short.mjs'))
  const alone = await inspect(work, 'check', {browser: false})
  if (alone.problems.length) fail('only the full version', '', alone.problems)
  restore()
  put('pages.mjs', ['The lock is held until', 'See [the pay page](#pay). The lock is held until'])
  const far = await inspect(work, 'check', {browser: false, short: true})
  if (!fs.existsSync(path.join(work, 'short.mjs')) || far.problems.some((x) => x.id === 'link')) fail('a link to a page of the full version', '', far.problems)
  restore()
  if (turn(2)) {
    put('pages.mjs', ['tree(null,', firstFiles() + 'tree(null,'])
    const four = await inspect(work)
    if (four.problems.length) fail('files to read first of four parts', '', four.problems)
    restore()
    put('project.json', ['"notInCode": {}', '"notInCode": {}, "style": {"Who changes which table": "the page is known by this name"}'])
    const only = await inspect(work, 'check', {browser: false})
    if (only.problems.length) fail('a reason for a page of the full version alone', '', only.problems)
    restore()
  }
  for (const [name, id, part, file, old, fresh, browser = false, mode = 'check', short = file === 'short.mjs'] of cases.filter((_, i) => i % parts === part_ - 1)) {
    const body = files[file].replace(old, old instanceof RegExp ? fresh : () => fresh)
    if (body === files[file]) { fail(name, `the sample has no "${old}" any more`); continue }
    fs.writeFileSync(path.join(work, file), body)
    const {problems} = await inspect(work, mode, {browser, short})
    if (!problems.some((p) => p.id === id && p.text.includes(part))) fail(name, `expected [${id}] with "${part}"`, problems)
    restore()
  }

  // A run is a proof only if its output says what was expected. An answer may be shortened if the reader sees it.
  if (turn(6)) {
    const project = JSON.parse(files['project.json']), run = (command, ...expect) => prove({work, project, name: 'try', command, expect}), says = (...expect) => prove({work, project, name: 'try', expect})
    const refused = (name, act, part) => { try { act(); fail(name, 'nothing was said') } catch (e) { if (!e.message.includes(part)) fail(name, e.message) } }
    try {
      if (!failed('try', run('echo status 404', '201 Created')).includes('201 Created')) fail('a command that ends well with a wrong answer', '')
      if (!failed('try', run('echo status 201')).includes("prove try --expect")) fail('a run without an expectation', '')
      const at = JSON.parse(fs.readFileSync(path.join(work, 'proofs/try.json'), 'utf8')).at
      refused('an expectation the record does not have', () => says('status 500'), 'Nothing was changed')
      refused('an expectation too short to prove anything', () => says('01'), 'too short')
      const kept = says('status 201')
      if (failed('try', kept) || kept.at !== at) fail('an expectation for a run that is recorded already', JSON.stringify(kept))
      run('yes line | head -9000; echo end of it', 'end of it')
      refused('a record with only the end of the output', () => says('the beginning'), 'only the end')
    } finally { fs.rmSync(path.join(work, 'proofs/try.json'), {force: true}) }
    const log = ['answer {"id": 7, "total": 18.5, "who": {"name": "Anna"}, "items": [{"id": 1}, {"id": 2}]} in 5 ms']
    const lost = [['{"id": 7, …}', 'json'], ['{\n  "total": 18.5,\n  …\n}', 'json'], ['{"items": [{"id": 1}, …]}', 'json'], ['{"who": {"name": "An…"}}', 'json'], ['answer … in 5 ms', 'text'], ['{"id": 8}', 'json'], ['{"total": 18}', 'json'], ['{"total": 7}', 'json'], ['in 50 ms', 'text']].map(([text, lang]) => unrecorded(text, lang, log).length)
    if (lost.join() !== '0,0,0,0,0,1,1,1,1') fail('values compared with a record', lost.join())
    put('pages.mjs', ['"book": "The Long Road",\\n  "paid": true\\n}\',\n  errors', '…\\n  "paid": true\\n}\',\n  errors'])
    const cut = await inspect(work, 'check', {browser: false})
    if (cut.problems.length) fail('an answer that says it is shortened', '', cut.problems)
    restore()
  }

  // A pull request may say that nothing stops silently. Three spans of time need a page, two do not.
  if (turn(3)) {
    const story = async (short = true) => (await inspect(work, 'build', {browser: false, short})).problems.filter((x) => x.id === 'story')
    if ((await story()).length || (await story(false)).length) fail('the story of the sample is complete', '', await story())
    put('project.json', ['"scope":', '"base": "HEAD", "noPage": {"silent": "every error reaches the buyer", "before": "nobody could pay before"}, "scope":'])
    const sides = (given) => ["{id: 'run-2', role: 'run'", `{id: 'run-2', role: 'run', result: ${given}`]
    put('pages.mjs', sides("'after'"))
    if ((await story()).length) fail('a reason instead of the silent stops', '', await story())
    restore()
    // A pull request shows both results. The page run-3 has two pieces of data, run-2 has one.
    put('project.json', ['"scope":', '"base": "HEAD", "noPage": {"silent": "every error reaches the buyer"}, "scope":'])
    const none = await story()
    for (const side of ['before', 'after']) if (!none.some((x) => x.text.includes(`shows the result ${side} the change`))) fail(`a pull request without the result ${side}`, '', none)
    put('pages.mjs', sides("['before', 'after']"))
    const half = await story()
    if (half.length !== 1 || !half[0].text.includes('only one piece of data')) fail('both results with one piece of data', '', half)
    put('pages.mjs', ["{id: 'run-3', role: 'run'", "{id: 'run-3', role: 'run', result: ['before', 'after']"])
    if ((await story()).length) fail('a pull request with both results', '', await story())
    restore()
    const cut = ["reuse('limits')\n", ''], third = ["title: 'Search', text: '", "title: 'Search', text: 'It takes 200 ms at most. "]
    put('short.mjs', cut)
    if ((await story()).length) fail('two spans of time need no page', '', await story())
    put('pages.mjs', third)
    const three = await story()
    if (!three.some((x) => x.text.includes('role "limits"') && x.text.includes('"200 ms"'))) fail('three spans of time without a page', '', three)
    put('project.json', ['"notInCode": {}', '"notInCode": {}, "noPage": {"limits": "the table of errors has them all"}'])
    if ((await story()).length) fail('a reason instead of the limits', '', await story())
    restore()
    const spans = (language, text, numbers) => Object.keys(timesOf([{texts: [{text, kind: 'tile'}, {text: 'waits 77 seconds', kind: 'code'}]}], {language, numbers})).map(Number).sort((a, b) => a - b).join()
    for (const [language, text, wanted, numbers] of [
      ['en', 'It waits ten seconds, 10 s at most, then 15 minutes. Once a day it cleans up', '10,900,86400'], ['en', 'Version 3 has 4 sections at 14:00:10 and 5 minor changes', ''], ['en', 'Anna was away for 20 minutes', '', {20: 'how long Anna was away'}],
      ['ru', 'Ждёт десять секунд, раз в минуту проверяет, через 2 часа удаляет', '10,60,7200'], ['ru', 'Осталось 3 части, 5 минусов и 2 частых случая', ''],
    ]) if (spans(language, text, numbers) !== wanted) fail('spans of time in a text', `${text}: ${spans(language, text, numbers)}, expected ${wanted}`)
    const limits = (language, text, numbers) => Object.keys(limitsOf([{texts: [{text, kind: 'tile'}, {text: 'at most 77 rows', kind: 'code'}]}], {language, numbers})).join()
    for (const [language, text, wanted, numbers] of [
      ['en', 'It repeats the call at most 5 times. A page holds up to 20 orders. The file is limited to 10 MB', 'repeat 5,most 20 orde,most 10 mb'], ['en', 'After three attempts it stops. It retries the call 3 times', 'repeat 3'],
      ['en', 'The card is charged 2 times. At most one order for a cart. Two tests pass', ''], ['en', 'It waits at most 10 seconds', '10'], ['en', 'Anna buys at most 4 books', '', {4: 'what Anna wants'}],
      ['ru', 'Повторяет запрос 5 раз, не больше 20 заказов, ждёт не более 10 секунд', '10,repeat 5,most 20 зака'], ['ru', 'Карта списана 2 раза, не больше одного заказа. До PR 12 было иначе', ''],
    ]) if (limits(language, text, numbers) !== wanted) fail('limits in a text', `${text}: ${limits(language, text, numbers)}, expected ${wanted}`)
  }

  // Advice is said and stops nothing, a sign that deceives still stops.
  if (turn(7)) {
    const order = "icon: 'receipt', tone: 'none', title: 'Order', text: 'A paid cart that never changes again. Table `orders`'"
    for (const [name, part, fresh] of [
      ['an icon that fits only the text', 'fits the text, but not the title', "icon: 'lock', tone: 'none', title: 'Its state', text: 'A lock keeps the paid cart'"],
      ['an icon of another thing than the title', 'Icons that fit this title: trash', "icon: 'receipt', tone: 'none', title: 'Removed files', text: 'A paid cart that never changes again. Table `orders`'"],
    ]) {
      put('pages.mjs', [order, fresh])
      const seen = await inspect(work, 'build', {browser: false})
      if (!seen.advice?.some((x) => x.includes(part)) || seen.problems.some((x) => x.text.includes(part))) fail(name, `advice: ${seen.advice?.join(' | ')}`, seen.problems)
      restore()
    }
    // A Russian word is found in all its forms and in no other word.
    const forms = {ран: ['рана раном раны ран', 'раньше рано ранее'], корзина: ['корзин корзиной', 'корзинка'], покупка: ['покупок покупку', 'покупатель'], операция: ['операций операцию', 'оператор'], быстрый: ['быстрого быстрыми', 'быстро'], письмо: ['писем письма', 'письменный'], список: ['списка списками', 'списать']}
    for (const [word, [same, others]] of Object.entries(forms)) {
      const re = new RegExp(`^${russian(word)}$`, 'iu'), lost = same.split(' ').filter((x) => !re.test(x)), wrong = others.split(' ').filter((x) => re.test(x))
      if (lost.length || wrong.length) fail('the forms of a Russian word', `${word}: not found ${lost}, found by mistake ${wrong}`)
    }
  }

  // The survey reads the usual ways to write an endpoint and a table, on a made-up project.
  if (turn(1)) {
    const made = {
      'api/A.java': '@RestController\n@RequestMapping("${api.prefix:/api}/v1/orders")\npublic class A {\n  @GetMapping("/{id:" + ID + "}") void a() {}\n  @PostMapping void b() {}\n  void q() { dsl.selectFrom(ORDERS_).fetch(); }\n}',
      'api/b.controller.ts': "@Controller('carts')\nexport class B {\n  @Get(':id') a() {}\n  @Delete() b() {}\n}", 'api/c.js': "router.put('/books/:id', save)\nconst t = {'PATCH /books': fix}",
      'api/d.py': '@app.get("/health")\ndef a(): pass\n__tablename__ = "letters"', 'api/e.go': 'r.POST("/pay", pay)\nmux.HandleFunc("GET /paid", paid)', 'api/a.test.js': "it('works', () => {})\nit('fails', () => {})",
      'db/1.sql': 'CREATE TABLE shop.orders (id int);\ncreate table if not exists "ghosts" (id int);',
    }
    const source = {files: Object.keys(made), scope: Object.keys(made).filter((f) => f.startsWith('api/')), text: (f) => made[f]}, got = survey(source)
    const routes = got.endpoints.map((e) => `${e.method} ${e.route}`).sort().join(', '), wanted = 'DELETE /carts, GET /api/v1/orders/{id}, GET /carts/:id, GET /health, GET /paid, PATCH /books, POST /api/v1/orders, POST /pay, PUT /books/:id'
    if (routes !== wanted) fail('the endpoints of a made-up project', `expected ${wanted}, got ${routes}`)
    if (got.tables.map((t) => t.name).join() !== 'letters,orders') fail('the tables of a made-up project', `got ${got.tables.map((t) => t.name)}`)
    if (got.tests.map((t) => t.count).join() !== '2') fail('the tests of a made-up project', JSON.stringify(got.tests))
    const said = []
    checkSurvey({found: got, project: {leaveOut: {'GET /health': 'only for the load balancer'}}, say: (id, text) => said.push({id, text}),
      shown: 'GET /v1/orders/{orderId} POST /api/v1/orders GET /carts/{id} DELETE  /carts PUT /books/{id} PATCH /books POST /paid orders letters'})
    const lost = said.map((x) => x.text.match(/endpoint (\S+ \S+)|but the code has (\S+ \S+)/)?.slice(1).find(Boolean)).sort().join(', ')
    if (lost !== 'GET /paid, GET /paid, POST /pay') fail('endpoints the document forgot or changed', `got ${lost}`, said)

    // Typography: the quotes and the dash of the language, and a font that cannot write it.
    if (typograph('"x" - y...', 'ru') !== '«x»\u00a0— y…' || typograph("it's \"x\" - 5 files", 'en') !== 'it’s “x”\u00a0– 5\u00a0files') fail('typewriter quotes and dashes', typograph('"x" - y...', 'ru') + ' | ' + typograph("it's \"x\" - 5 files", 'en'))
    const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'kt-font-')), heard = []
    fs.writeFileSync(path.join(folder, 'theme.css'), "@font-face { font-family: 'Thin Sans'; font-weight: 400; src: url(a.woff2); unicode-range: U+0000-00FF, U+2000-206F; }\n@font-face { font-family: 'Thin Mono'; font-weight: 400 700; src: url(b.woff2); }")
    checkFonts({work: folder, fonts: ['Thin Sans', 'Thin Mono'], language: 'ru', say: (id, text) => heard.push({id, text})})
    fs.rmSync(folder, {recursive: true})
    if (heard.length !== 2 || !heard[0].text.includes('no bold face') || !heard[1].text.includes('no letters for the language')) fail('a font without bold and without the letters of the language', '', heard)

    // The guide names the step from what the folder holds.
    const start = await next(work)
    if (start.step !== 2) fail('the guide on an untouched folder', start.text)
    fs.writeFileSync(path.join(work, 'pages.mjs'), files['pages.mjs'].replace("'`OrderService`: payment of an order'", "'`OrderServise`: payment of an order'"))
    const wrong = await next(work)
    // The placeholder look comes first, the wrong name is counted for the step after it.
    if (wrong.step !== 1 || !wrong.text.includes('make it true (1)')) fail('the guide after a wrong name', wrong.text)
    restore()
    const kept = path.join(work, 'out/result.html')
    fs.writeFileSync(kept, 'made before')
    await next(work)
    if (!fs.existsSync(kept)) fail('the guide must not remove a finished document', '')
    await inspect(work, 'check', {browser: false})
    if (!fs.existsSync(kept)) fail('a check of an untouched folder must not remove a finished document', '')
    fs.utimesSync(kept, new Date(0), new Date(0))
    await inspect(work, 'check', {browser: false})
    if (fs.existsSync(kept)) fail('a document made from older pages must not stay', '')
    fs.rmSync(kept, {force: true})
  }

  // Reading: every text needs an answer, a new wording goes into the pages, and what was read stays read.
  if (turn(2)) {
    const seen = await inspect(work, 'check', {browser: false}), first = writeList({work, pages: seen.pages}), list = JSON.parse(fs.readFileSync(path.join(work, 'out/read-list.json'), 'utf8'))
    const ok = Object.fromEntries(list.map((_, i) => [i + 1, 'ok'])), at = list.findIndex((x) => x.startsWith('A paid cart that'))
    if (!/\(verdict: Should change\) /.test(fs.readFileSync(path.join(work, 'out/read.md'), 'utf8'))) fail('the verdict of a finding in the list for the reader', '')
    // A new wording must not turn a drawn page into one written by hand: then its card would be ignored from there on.
    const drawnPage = (id, text, sum) => `// [${id}]\n${text}\n// [/${id} ${sum}]`, was = drawnPage('a', 'old', sumOf('old')) + '\n\n' + drawnPage('b', 'old, mine', '0')
    if (sameHand(was, was.replaceAll('old', 'new')) !== drawnPage('a', 'new', sumOf('new')) + '\n\n' + drawnPage('b', 'new, mine', '0')) fail('a new wording makes a page one written by hand', '')
    if (!takeAnswers({work, answers: {1: 'ok'}}).problems[0]?.includes('no answer for')) fail('texts without an answer', '')
    if (!takeAnswers({work, answers: ok}).problems[0]?.includes('five weakest')) fail('a reader who likes everything', '')
    const done = takeAnswers({work, answers: {...ok, [at + 1]: "(solved) It's a paid cart. Table `orders`"}})
    const after = await inspect(work, 'check', {browser: false})
    if (done.changed !== 1 || !after.pages || unread(work, after.pages).length) fail('answers of the reader', JSON.stringify(done), after.problems)
    if (fs.readFileSync(path.join(work, 'pages.mjs'), 'utf8').includes('(solved) It')) fail('a mark copied with the answer', '')
    if (first.count < 40) fail('the list of texts', String(first.count))
    // What is left out may be marked in any place of a JSON, and a made-up number may be a key.
    for (const json of ['"cart": 77, …}', '…, "cart": 77}', '"cart": {…}, "card": "…"}', '"cart": …, "77": 1}']) {
      restore()
      put('pages.mjs', ['"cart": 77\\n}', json])
      const wrong = (await inspect(work, 'check', {browser: false})).problems.filter((x) => /JSON|"77"/.test(x.text))
      if (wrong.length) fail(`something left out of a JSON: ${json}`, '', wrong)
    }
    // The reader sees the mark of a note beside the code.
    restore()
    put('pages.mjs', ["'It continues when the first one is finished.']", "'It goes on when the first one is finished.', 'problem']"])
    const marked = await inspect(work, 'check', {browser: false})
    writeList({work, pages: marked.pages})
    if (!fs.readFileSync(path.join(work, 'out/read.md'), 'utf8').includes('(problem) It goes on')) fail('the mark of a note in the list for the reader', '', marked.problems)
    restore()
    fs.rmSync(path.join(work, 'read.json'), {force: true})
    restore()
    const lines = [{from: 'a', to: 'b', points: [[0, 5], [10, 5]]}, {from: 'c', to: 'd', points: [[5, 0], [5, 10]]}, {from: 'a', to: 'e', points: [[0, 5], [5, 5], [5, 20]]}]
    if (crossings(lines).length !== 2) fail('arrows that cross', JSON.stringify(crossings(lines)))
  }

  // The comparison with the code: whole pages for the reader, a place for every mistake, and nothing is built before it is done.
  if (turn(8)) {
    const at = async (mode = 'check') => inspect(work, mode, {browser: false}), said = async () => (await at('build')).problems.filter((x) => x.id === 'facts').map((x) => x.text).join('\n')
    const seen = await at(), {source} = seen, give = {work, commit: source.commit, repo: 'the shop'}, list = () => JSON.parse(fs.readFileSync(path.join(work, 'out/facts-list.json'), 'utf8')).list
    try {
      const {count} = writeFacts({...give, pages: seen.pages}), text = fs.readFileSync(path.join(work, 'out/facts.md'), 'utf8')
      if (!/\[row "I paid, but there is no order"\][^[]*\d+\. What to do: Save the order manually/.test(text)) fail('a cell without the head of its column', text.slice(-600))
      if (!/Source: run \(records: tests, order\)/.test(text) || !text.includes('Shows the code src/OrderService.js, lines 7-23. Note at line: 1 at 10')) fail('a page without its source', text.slice(0, 600))
      if (!/\d+\. Payments → Stock: reserve the book/.test(text) || !/\d+\. Refund: .*orders only reads/.test(text)) fail('the arrows and the marks of a table are claims', '')
      if (!(await said()).includes('were not compared with the code')) fail('texts nobody has compared', await said())
      const n = 1 + list().findIndex((x) => x.text.startsWith('One attempt to charge a card')), all = Object.fromEntries(list().map((x, i) => [i + 1, x.trap ? {unsure: 'false on purpose'} : 'ok'])), traps = list().flatMap((x, i) => x.trap ? [i + 1] : [])
      if (traps.length < 5 || traps.some((t) => seen.pages.some((p) => p.texts?.some((x) => x.text === list()[t - 1].text)))) fail('texts that are false on purpose', JSON.stringify(traps))
      const blind = takeFacts({work, answers: {...all, [traps[0]]: 'ok'}, source}), part = takeFacts({work, answers: {1: 'ok', 2: 'ok'}, source})
      if (!blind.problems[0]?.includes('is false on purpose') || blind.missing < traps[0] - 1 || blind.taken >= count - traps.length) fail('a reader who says "ok" to a false text', blind.problems[0])
      if (part.taken || !part.problems[0]?.includes('has no answer')) fail('a stretch without the answer to its false text', JSON.stringify(part.problems))
      const take = (more) => takeFacts({work, answers: {...all, ...more}, source})
      if (!take({[n]: {wrong: 'a card is charged twice', at: 'src/Paying.js:3'}}).problems[0]?.includes('there is no such file')) fail('a mistake in a file that does not exist', '')
      if (!take({[n]: {wrong: 'a card is charged twice'}}).problems[0]?.includes('names no place')) fail('a mistake without a place', '')
      if (!take({[n]: 'fine'}).problems[0]?.includes('Use "ok"')) fail('an answer nobody can use', '')
      const places = ['OrderService.js:7', 'OrderService.js#pay', 'https://stripe.com/docs', 'OrderService.js:900', 'OrderService.js#fly', 'OrderService.js'].map((x) => noPlace(x, source) ? 0 : 1)
      if (places.join('') !== '111000') fail('the place of a mistake', places.join(''))
      if (take({[n]: {wrong: 'a card is charged twice', at: 'OrderService.js:7'}}).wrong.length !== 1 || !(await said()).includes('is not true: a card is charged twice (OrderService.js:7)')) fail('a text that is not true', await said())
      if (take({[n]: {wrong: 'a card is charged twice', at: "OrderService.js:7; see also Paying.test.js ('twice')"}}).wrong[0]?.answer.at !== 'OrderService.js:7') fail('a place with a remark beside it', '')
      take({[n]: {unsure: 'nobody wrote it down'}})
      if (!(await said()).includes('nobody can tell whether')) fail('a text nobody can prove', await said())
      const done = takeFacts({work, answers: all, source})
      if (done.taken !== count - traps.length || await said()) fail('a document that was compared', await said())
      put('pages.mjs', ['One attempt to charge a card, an order may have several.', 'One try to charge a card, an order may have several.'])
      const after = await at()
      if (writeFacts({...give, pages: after.pages}).count !== 1 || !list()[0].text.startsWith('One try')) fail('only a changed text comes back', JSON.stringify(list().slice(0, 3)))
      if (writeFacts({...give, commit: 'another', pages: after.pages}).count !== count) fail('another commit needs a new comparison', '')
      const cells = claimsOf({texts: [['Refund', 'yes'], ['Payment', 'yes']].map(([row, text]) => ({text, raw: text, kind: 'table', cell: {row, column: 'Safe'}}))})
      if (!cells[0].key || cells[0].key === cells[1].key) fail('the same short word in two rows', JSON.stringify(cells))
    } finally { fs.rmSync(path.join(work, 'facts.json'), {force: true}); restore() }
  }

  // The test on a newcomer: made-up participants, every rule of the result, and what is said at the end.
  if (turn(9)) {
    const home = path.join(work, 'out/newcomer'), file = path.join(work, 'newcomer.json'), put_ = (f, x) => fs.writeFileSync(path.join(home, f), JSON.stringify(x)), read = (f) => fs.readFileSync(path.join(home, f), 'utf8')
    const heard = [], log = console.log, run = async (...args) => { heard.length = 0; console.log = (x) => heard.push(x); try { await main(['newcomer', work, ...args]) } finally { console.log = log } return heard.join('\n') }
    const stopped = async () => (await inspect(work, 'build', {browser: false})).problems.filter((x) => x.id === 'newcomer').map((x) => x.text).join('\n')
    try {
      if (!(await stopped()).includes('nobody who does not know the code')) fail('a document no newcomer has read', await stopped())
      if (!(await run()).includes('Step 1 of 4') || !/open nothing outside the code/.test(read('1-questions/task.md'))) fail('the task for the questions', heard.join('\n'))
      const kinds = ['find', 'predict', 'run', 'change'], questions = [...Array(10)].map((_, i) => ({question: `Question number ${i}?`, kind: kinds[i % 4], answer: `KEY ${i}`, one: 'a half', at: ['OrderService.js:7']}))
      const {source} = await inspect(work, 'check', {browser: false})
      const bad = checkQuestions([{...questions[0], at: ['Nowhere.js:1']}, {...questions[1], kind: 'recall'}, {...questions[2], at: []}], source).join('\n')
      for (const part of ['no such file', 'kind is "recall"', 'names no place', '3 questions, 10 are needed', '"change" needs at least two']) if (!bad.includes(part)) fail('questions nobody can use', `${part} is not in ${bad}`)
      put_('1-questions/questions.json', questions)
      const two = await run()
      if (!['2-control', '3-newcomer', '3-full'].every((x) => two.includes(x))) fail('the tasks for the readers', two)
      if (!['2-control/task.md', '3-newcomer/task.md', '3-full/task.md'].every((f) => read(f).includes('Open nothing outside this folder')) || /KEY/.test(read('2-control/questions.md') + read('3-newcomer/questions.md') + read('3-full/questions.md'))) fail('a reader who is told the key, or not told what is closed', '')
      if (fs.readdirSync(path.join(home, '3-newcomer/pages')).some((f) => !/^page-\d+\.png$/.test(f))) fail('pictures with telling names', '')
      // The reader of the full version gets every page as text, but not the answers to the questions of the chapters.
      const text = fs.readdirSync(path.join(home, '3-full/pages')).map((f) => read(`3-full/pages/${f}`)).join(''), told = (await inspect(work, 'check', {browser: false})).pages, closed = ['index', 'answers', 'contents']
      for (const p of told) if (text.includes(`## Page ${p.number}. `) === closed.includes(p.kind)) fail('the text for the reader of the full version', `page ${p.number}, ${p.kind}`)
      if (/<\w+[ >]/.test(textParts([{number: 1, title: 'One', kind: 'page', html: '<svg><text>drawn</text></svg><p>a &lt;b&gt;</p><footer>x</footer>'}])[0].replace('<b>', ''))) fail('tags in the text for the reader', '')
      if (textParts([1, 2, 3].map((number) => ({number, title: 'P', kind: 'page', html: 'x'.repeat(50)})), 100).length !== 3) fail('a long document is given in parts', '')
      const all = (x) => Object.fromEntries(questions.map((_, i) => [i + 1, x]))
      put_('2-control/answers.json', all('GUESS')); put_('3-newcomer/answers.json', {...all({answer: 'READ', page: 3}), 4: {answer: ''}, stumbled: ['page 7: two words']})
      put_('3-full/answers.json', {...all({answer: 'WHOLE', page: 3}), stumbled: ['page 9: two limits']})
      if (!(await run()).includes('no answer yet to 4')) fail('a question without an answer', heard.join('\n'))
      put_('3-newcomer/answers.json', {...all({answer: 'READ', page: 3}), stumbled: ['page 7: two words']})
      await run()
      const sheet = read('4-grade/answers.md'), firsts = [...sheet.matchAll(/^A: (\w+)$/gm)].map((x) => x[1])
      if (!read('4-grade/task.md').includes('Open nothing outside this folder') || /newcomer|control/i.test(sheet + read('4-grade/task.md')) || new Set(firsts).size !== 3 || !sheet.includes('KEY 3')) fail('a grader who can tell who answered', firsts.join())
      // The letters are mixed, so the grades are given by the word of the answer.
      const grade = (points) => Object.fromEntries(questions.map((_, i) => { const [read_, guess] = points(i + 1), own = Object.fromEntries(['A', 'B', 'C'].map((l) => [l, sheet.split(/^## /m)[i + 1].match(new RegExp(`^${l}: (\\w+)`, 'm'))[1]])), of = {READ: 0, WHOLE: read_, GUESS: guess}; return [i + 1, {...Object.fromEntries(Object.entries(own).map(([l, w]) => [l, of[w]])), missing: Object.fromEntries(Object.entries(own).map(([l, w]) => [l, `the limit ${w}`]))}] }))
      put_('4-grade/grades.json', grade((n) => [2, n < 6 ? 2 : 0]))
      if (!(await run()).includes('only 5 count') || !read('1-questions/task.md').includes('from number 11 on') || fs.existsSync(file)) fail('too many questions that can be guessed', heard.join('\n'))
      put_('4-grade/grades.json', {...grade(() => [2, 0]), 2: {A: 3, B: 0}})
      if (!(await run()).includes('question 2: give A and B and C')) fail('a grade that does not exist', heard.join('\n'))
      put_('4-grade/grades.json', grade((n) => [n === 3 ? 1 : n === 5 ? 0 : 2, n < 3 ? 2 : 0]))
      const last = await run(), test = JSON.parse(fs.readFileSync(file, 'utf8'))
      if (test.left !== 8 || test.points !== 13 || test.most !== 16 || test.control !== 0 || test.short !== 0 || test.version !== 'full' || test.questions[2].missing !== 'the limit WHOLE' || !['Stumbled: page 9', 'Stumbled: short version, page 7'].every((x) => last.includes(x))) fail('the points of the test', last)
      const open = await stopped()
      if (!open.includes('question 3') || !open.includes('question 5') || open.includes('question 1 ')) fail('an incomplete answer without a correction', open)
      const answer = (n, x) => { Object.assign(test.questions[n - 1], x); fs.writeFileSync(file, JSON.stringify(test)) }
      answer(3, {fixed: 'nowhere'}); answer(5, {why: 'The team decides this next month'})
      if (!(await stopped()).includes('there is no page "nowhere"')) fail('a correction on a page that does not exist', await stopped())
      answer(3, {fixed: 'words'})
      if (!(await stopped()).includes('is the same as in the test')) fail('a correction that changed nothing', await stopped())
      put('pages.mjs', ['Books that the buyer has chosen but not paid for.', 'Books that the buyer wants and has not paid for.'])
      if (!/stumbled 1 [\s\S]*stumbled 2 /.test(await stopped())) fail('a place where a reader stumbled without a decision', await stopped())
      test.stumbled[0].fixed = 'words'; test.stumbled[1].why = 'The word is explained one page later'; fs.writeFileSync(file, JSON.stringify(test))
      if (await stopped()) fail('a test with every answer followed up', await stopped())
      if (openAnswers({...test, stumbled: ['page 7: from an older test']}, {...test.pages, words: 'new'}).length) fail('an older test must stay as it is', '')
      const runs = [await inspect(work, 'build', {browser: false})], end = handOver({work, runs}).join('\n')
      for (const part of ['13 of 16', 'one with the short version 0', 'A reader stopped here', 'an AI agent, not a person', 'not tried out again: words', 'The team decides', 'Confirmed by running: tests']) if (!end.includes(part)) fail('what is said at the end', `${part} is not in ${end}`)
      if (!openAnswers({skipped: 'no'}, {}).length) fail('a test left out without a reason', '')
      fs.rmSync(file)
      await run('--skip', 'this place cannot start another agent')
      if (await stopped() || !handOver({work, runs}).join('\n').includes('No newcomer has tried the document out: this place')) fail('a test left out with a reason', await stopped())
      if (readersOf({versions: ['short']}).main !== 'newcomer' || readersOf({subject: {}}).who.join() !== 'newcomer,full') fail('who reads', '')
      if (countPoints({questions: [questions[0]], grades: null}).problems.length !== 1) fail('no grades at all', '')
    } finally { console.log = log; fs.rmSync(file, {force: true}); fs.rmSync(home, {recursive: true, force: true}); restore() }
  }

  // Steps of one run may look alike in a row, other pages may not.
  if (turn(10)) {
    const alike = async (role) => {
      put('pages.mjs', ["// One real run", [1, 2, 3, 4].map((n) => `page('Step ${n} of the test', {from: ['read']${role}}, [12, 6, panel({icon: 'code', tone: 'none', title: 'The code'}, text('The module saves the order.'))])\n`).join('') + '// One real run'])
      return (await inspect(work, 'check')).problems.filter((x) => /three pages of the kind "panel"/.test(x.text))
    }
    try {
      if ((await alike(", role: 'run'")).length) fail('four steps of one run are allowed', '')
      if (!(await alike('')).length) fail('four pages of one kind in a row', '')
      restore()
      const early = (await inspect(work, 'build', {browser: false, short: true})).problems.filter((x) => x.text.includes('where the files are'))
      if (early.length) fail('the run and the ideas may show code before the tree', '', early)
    } finally { restore() }
  }

  // What the user sees: small parts first, then what the survey asks for.
  if (turn(5)) {
    const same = (name, a, b) => { if (JSON.stringify(a) !== JSON.stringify(b)) fail(name, `${JSON.stringify(a)} instead of ${JSON.stringify(b)}`) }
    same('values as the user sees them', [shows('Total $1,250.50', 1250.5), shows('1.250,50 €', 1250.5), shows('1 250', 1250), shows('Order 1200', 12), shows('ORDER open', 'Open'), shows('Paid', true)], [true, true, true, false, true, false])
    const body = {id: 1, total: 5, who: {id: 2, name: 'Anna'}, items: [{id: 1, title: 'A'}, {id: 2, title: 'B'}, {id: 3, title: 'C'}]}
    const text = writeAnswer(body, ['items[1].title', 'total'], 8, 54), lines = linesOf(text)
    same('a shortened answer keeps the place in a list', [text.split('\n')[lines['items[1].title']].trim(), text.split('\n')[lines.total].trim()], ['"items": [{…}, {"title": "B", …}, …]', '"total": 5,'])
    same('a shortened answer can be read by a program', JSON.parse(withoutGaps(text)).items[1], {title: 'B'})
    same('an arrow goes around a text', lead([10, 100, 50, 20], [[100, 100, 50, 20]], [], {right: 300, height: 400})?.edge > 0, true)
    same('no way for an arrow', lead([10, 100, 50, 20], [[62, 0, 50, 400], [0, 0, 60, 98], [0, 122, 60, 278]], [], {right: 300, height: 400}), null)
    same('numbers keep a distance', spread([100, 104, 300], 24, 60, 400), [100, 124, 300])
    same('files the user sees', ['a.css', 'A.tsx', 'web/a.vue', 'a.java', 'A.test.tsx'].map((f) => isVisual(f, '')), [true, true, true, false, false])
    const shop = {file: 'src/routes.js', method: 'POST', route: '/orders', bare: '/orders', seen: ['web/index.html']}
    const ask = (found, project = {}, pages = [], short = false) => { const said = []; checkScreens({pages, project, found: {visual: [], onScreen: [], changed: null, ...found}, short, say: (id, t) => said.push(t) }); return said.join('|') }
    same('an answer on a screen must be shown', /connects an answer/.test(ask({onScreen: [shop]})), true)
    same('a changed look must be shown', /beforeAfter/.test(ask({visual: ['a.css'], changed: {'a.css': 'M'}})), true)
    same('a new look has no before', /Show it with screenData/.test(ask({visual: ['a.css'], changed: {'a.css': 'A'}})), true)
    same('the short version shows it too', /short document/.test(ask({onScreen: [shop]}, {}, [], true)), true)
    same('a reason is enough', [ask({onScreen: [shop]}, {notOnScreen: {'POST /orders': 'only a test page'}}), ask({visual: ['a.css']}, {ownDesign: {beforeAfter: 'only a letter'}}), ask({visual: []})], ['', '', ''])
    const seen = survey({scope: ['api.js'], files: ['api.js', 'Card.jsx', 'other.js'], text: (f) => ({'api.js': "app.get('/api/orders/:id', x); app.delete('/api/orders/:id', x)", 'Card.jsx': 'await fetch(`${API}/orders/${id}`)', 'other.js': "fetch('/api/books')"})[f]})
    same('the endpoint a screen asks', seen.onScreen.map((e) => `${e.method} ${e.route} ${e.seen}`), ['GET /api/orders/:id Card.jsx'])
  }

  // The HTML document: the sample works everywhere, and every kind of damage is found.
  if (turn(4)) {
    const seen = [await inspect(work, 'check', {short: true, keep: true}), await inspect(work, 'check', {keep: true})], out = path.join(work, 'out')
    const pack = (given) => {
      const files = ['test-given.json', 'test-made.json'].map((x) => path.join(out, x))
      fs.writeFileSync(files[0], JSON.stringify(given))
      const done = python('pack.py', ...files)
      if (!done.ok) throw new Error(done.text)
      return JSON.parse(fs.readFileSync(files[1], 'utf8'))
    }
    const {project, colors} = seen[0], make = (change = (x) => x) => makeReader({versions: seen.map((x) => change(x.view)), project, colors, work, pack})
    const made = make(), clean = [...made.problems, ...await tryHtml(out, made)]
    if (clean.length) fail('the HTML of the sample must be clean', clean.join('\n  '))
    // Two rules for every page: if they look through everything inside the pages, a step takes more than half a second in a document of 450 pages.
    const slow = made.html.match(/^[^{\n]*:has\(#[\w-]+(?:\.shown|:target)[^{\n]*/m)
    if (slow || !made.html.includes(':has(>.main>#')) fail('a rule for one page looks through the whole document', slow?.[0].slice(0, 100) ?? 'the rules are not there')
    if (/(?:src|href)="(?!#|https:|data:)/.test(made.html) || /url\((?!data:|#|&quot;#|"#)/.test(made.html)) fail('the HTML needs another file', made.html.match(/.{40}url\((?!data:|#|&quot;#|"#).{40}/)?.[0] ?? '')
    if (!make((v) => ({...v, dom: v.dom.replace('</h1>', ' \u4e2d</h1>')})).problems[0]?.includes('no letters for: \u4e2d')) fail('a letter the font does not have', '')
    // Code on a page has names and addresses of its own. They stay as they are in the file, also beside a drawing with the same name.
    const shown = '&lt;main id="app"&gt;&lt;a href="#map"&gt;&lt;img src="../logo.svg"&gt; url(#app) &lt;i id="map"&gt;', drawn = '<svg id="app"><use href="#app"></use><path fill="url(#app)" d="M0 0"></path></svg>'
    const named = ownNames(drawn + shown, 'code', new Set(['map']))
    if (named !== drawn.replace('id="app"', 'id="code-app"').replace('"#app"', '"#code-app"').replace('(#app)', '(#code-app)') + shown) fail('a name in a drawing and in code', named)
    const quoted = make((v) => ({...v, dom: v.dom.replaceAll('</h1>', ` <code>${shown}</code></h1>`)})), times = (s) => s.split(shown).length - 1
    if (times(quoted.html) < seen.reduce((n, x) => n + x.view.dom.split('</h1>').length - 1, 0)) fail('code on a page is changed in the HTML', `${times(quoted.html)} of ${seen.map((x) => x.view.dom.split('</h1>').length - 1).join(' + ')} are whole`)
    // Each damage: what to change in the finished document, and what must be said about it.
    const damage = [
      ['a page without its address', 'leads nowhere', (s) => s.replace('id="map"', 'id="mop"')],
      ['a picture from another site', 'the preview blocks', (s) => s.replace('</h1>', '<img alt="" src="https://example.com/a.png"></h1>')],
      ['handlers that do not run', 'does not lead to it', (s) => s.replace('onclick="', 'data-off="').replace('onkeydown="', 'data-off2="')],
      ['a broken script', 'a script fails', (s) => s.replace('onclick="', 'onclick="nothing_here(); ')],
      ['a page wider than the window', 'stick out', (s) => s.replace('.fit { --cut', '.fit { min-width: 1600px; --cut')],
      ['margins smaller than in the PDF', 'margins of the page are cut', (s) => s.replace('--cut: 0px', '--cut: 56px')],
      ['an answer without room', 'too long for its place', (s) => s.replace(/(<details class="told">[\s\S]*?<b>)/, '$1' + 'A very long answer. '.repeat(60))],
      ['a search that finds nothing', 'the search does not', (s) => s.replace('oninput="', 'data-off3="')],
      ['small letters from the bar', 'text of 15px', (s) => s.replace('.fit section { font: 20px/28px var(--font);', '.fit section {')],
      ['a style that gets into the page', 'text leaves its block', (s) => s.replace('.page { display: none }', '.page { display: none; white-space: nowrap }')],
      ['a stretched logo', 'the logo is stretched', (s) => s.replace('</h1>', `</h1><img class="logo" alt="" style="width:300px;height:40px" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='40'/%3E">`)],
      ['two things with one name', 'the same id', (s) => s.replace('<div class="away"', '<i id="map"></i><div class="away"')],
    ]
    for (const [name, part, change] of damage) {
      const bad = {html: change(made.html), inner: change(made.inner)}
      if (bad.inner === made.inner) { fail(name, 'nothing was changed'); continue }
      const said = await tryHtml(out, bad)
      if (!said.some((x) => x.includes(part))) fail(`HTML: ${name}`, `expected "${part}", got ${said.slice(0, 3).join(' | ') || 'nothing'}`)
    }
  }

  // The tree: every folder stays, quiet files are counted when there is no room, and both columns fit.
  if (turn(3)) {
    const many = [...Array(40)].map((_, i) => `m/a/File${String(i).padStart(2, '0')}.java`).concat(['m/b/deep/Main.java', 'm/Top.java']), {root, rows} = treeRows({files: many, start: {Main: 'a'}, named: new Set(['File39'])})
    const cols = columns(rows), rest = rows.filter((x) => x.kind === 'rest').reduce((n, x) => n + x.count, 0), shown = rows.filter((x) => x.kind === 'file').length
    if (root !== 'm' || rest + shown !== many.length || cols.some((c) => c.length > 16) || rows.filter((x) => x.kind === 'folder').length !== 4 || !rows.some((x) => x.name === 'File39.java') || rows.find((x) => x.name === 'Main.java')?.tone !== 'a') fail('the tree of a big module', JSON.stringify({root, rest, shown, cols: cols.map((c) => c.length)}))
    // Many folders: all of them stay, with their counts, and the file to read first is still there.
    const wide = [...Array(18)].flatMap((_, i) => [...Array(i + 1)].map((_, k) => `m/d${String(i).padStart(2, '0')}/F${i}x${k}.java`)), much = treeRows({files: [...wide, 'm/Top.java'], start: {F17x9: 'a'}, named: new Set(wide.map((x) => x.split('/').at(-1).slice(0, -5)))})
    const dirs = much.rows.filter((x) => x.kind === 'folder'), both = dirs.reduce((n, x) => n + x.more, 0) + much.rows.filter((x) => x.kind === 'file').length
    if (dirs.length !== 19 || much.lost.length || much.rows.length !== 29 || both !== wide.length + 1 || !much.rows.some((x) => x.name === 'F17x9.java' && x.tone === 'a') || columns(much.rows).some((c) => c.length > 16)) fail('the tree of a module with many folders', JSON.stringify({dirs: dirs.length, lost: much.lost, rows: much.rows.length, both}))
    // The files with code and the ones to read first keep their place where others are counted, and nobody forgets them silently.
    const crowd = [...Array(12)].flatMap((_, i) => [...Array(4)].map((_, k) => `m/d${String(i).padStart(2, '0')}/F${i}x${k}.java`)), all = new Set(crowd.map((x) => x.split('/').at(-1).slice(0, -5)))
    const needed = crowd.filter((x) => /x3/.test(x)), kept = treeRows({files: crowd, start: {F0x2: 'a'}, named: all, code: new Set(needed)}), names = kept.rows.map((x) => x.name)
    if (kept.unnamed.length || !names.includes('F0x2.java') || needed.some((x) => !names.includes(x.split('/').at(-1)))) fail('the files with code in a crowded tree', JSON.stringify(kept.unnamed))
    const full = treeRows({files: crowd, start: {}, named: all, code: new Set(crowd.slice(0, 24))})
    if (full.unnamed.length !== 24 - full.rows.filter((x) => x.kind === 'file').length || !full.unnamed.length) fail('files with code that do not fit must be named', JSON.stringify(full.unnamed))
    const lost = treeRows({files: [...Array(33)].map((_, i) => `m/d${String(i).padStart(2, '0')}/A.java`), start: {}, named: new Set()}).lost
    if (lost.at(-1) !== 'd32') fail('folders that do not fit must be named', JSON.stringify(lost))
    // A deep folder at the top of the second column keeps the end of its path, a short path stays whole.
    const deep = (base) => columns(treeRows({files: [...Array(14)].flatMap((_, i) => [`m/${base}/a${String(i).padStart(2, '0')}/A.java`, `m/${base}/b${String(i).padStart(2, '0')}/B.java`]).concat('m/z/Z.java').slice(-27), start: {}, named: new Set()}).rows)[1][0]
    const cut = deep('services/backend/passport/controllers'), whole = deep('src')
    if (!cut.name.startsWith('…/') || cut.name.length > 30 || !cut.dir.endsWith(cut.name.slice(2)) || whole.name !== whole.dir) fail('the path at the top of the second column', JSON.stringify([cut, whole]))
    const icons = [['`OrderRepository`', 'en', 'database'], ['`OrderServiceTest`', 'en', 'test-tube'], ['Удаление заказа', 'ru', 'trash'], ['Очередь задач', 'ru', 'queue'], ['Payment', 'en', 'credit-card']]
    for (const [head, language, want] of icons) if (iconsFor(head, language)[0] !== want) fail('the icon of a title', `${head}: ${iconsFor(head, language)}, expected ${want} first`)
  }

  // The palette keeps its promises for any brand colour, on light and dark pages.
  if (turn(1)) for (const page of [undefined, '#faf8f3', '#0f1115']) for (let h = 0; h < 216; h++) {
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
console.log(`Part ${part_} of ${parts}, ${cases.length + 88} planted mistakes in all, ${wrong} not caught`)
process.exit(wrong ? 1 : 0)
