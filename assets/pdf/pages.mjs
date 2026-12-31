// SAMPLE: a made-up book shop. It shows one page of every kind. Replace all of it.
// Pages are made only of the blocks this function receives. A long document may keep each chapter in its own file.
// Ready pages (scripts/pdf/patterns.mjs) for the usual topics, blocks (scripts/pdf/kit.mjs) for everything else.
// null as a title takes the usual title of a ready page. A person of the example appears only after meet(...) and on pages with example: true.
export default ({analogy, assessment, bars, beforeAfter, chapter, code, complaints, cover, endpoint, example, failure, firstFiles, list, map, meet, myths, note, notes, page, panel, questions, quote, request, operations, screenData, sequence, sheet, stack, stat, steps, table, text, tile, tree, walkthrough}) => {

cover({title: 'Order payment', art: 'art/shop.svg'})

chapter('Purpose of the module', {
  icon: 'compass', art: 'art/shop.svg',
  text: 'The module charges the buyer exactly once and saves the order.',
  goals: [['chat-circle-text', 'Explain the module to a colleague in two minutes'], ['map-trifold', 'Show how the parts are connected'], ['folder-open', 'Choose the right file to read first']],
  // Something to guess before reading, and the page of this chapter that answers it.
  ask: ['Three services work on one payment. Which of them do you expect to send requests to Stripe?', 'map'],
})

page('Only the payment service sends requests to Stripe', {id: 'map', from: ['read']},
  [12, 5, map([
    {id: 'buyer', at: [0, 0], icon: 'user', title: 'Buyer', text: 'chooses a book'},
    {id: 'web', at: [0, 2], icon: 'browser', tone: 'c', title: 'Website', text: 'cart and checkout'},
    {id: 'pay', at: [5, 2], icon: 'credit-card', tone: 'a', title: 'Payments', text: 'this module', main: true},
    {id: 'stripe', at: [9, 2], icon: 'logo:Stripe', title: 'Stripe', text: 'charges the card'},
    {id: 'db', at: [5, 4], icon: 'logo:PostgreSQL', title: 'PostgreSQL', text: 'orders, payments'},
    {id: 'stock', at: [5, 0], icon: 'books', tone: 'b', title: 'Stock', text: 'reserves books'},
    {id: 'mail', at: [9, 4], icon: 'envelope-simple', tone: 'd', title: 'Letters', text: 'sends the receipt'},
  ], [
    {from: 'buyer', to: 'web'},
    {from: 'web', to: 'pay', text: 'pay this cart', tone: 'c'},
    {from: 'pay', to: 'stripe', tone: 'a', shift: -10},
    {from: 'stripe', to: 'pay', tone: 'a', back: true, shift: 10},
    {from: 'pay', to: 'stock', text: 'reserve the book', tone: 'a'},
    {from: 'pay', to: 'db', text: 'save the order', tone: 'a'},
    {from: 'db', to: 'mail', back: true, tone: 'd'},
  ])],
  [12, 1, note('info', 'The website never receives the card number. Stripe shows the card form itself.')])

page('Six terms used in this document', {id: 'words', from: ['read'], explains: ['Cart', 'Order', 'Payment', 'Refund']},
  [4, 3, tile({icon: 'shopping-cart', tone: 'none', title: 'Cart', text: 'Books that the buyer has chosen but not paid for. Table `carts`'})],
  [4, 3, tile({icon: 'receipt', tone: 'none', title: 'Order', text: 'A paid cart that never changes again. Table `orders`'})],
  [4, 3, tile({icon: 'credit-card', tone: 'a', title: 'Payment', text: 'One attempt to charge a card, an order may have several. Table `payments`'})],
  [4, 3, tile({icon: 'lock', tone: 'none', title: 'Cart lock', text: 'Makes a second request wait until the first one is finished'})],
  [4, 3, tile({icon: 'bookmark-simple', tone: 'b', title: 'Reservation', text: 'The book is kept for one buyer for 15 minutes, nobody else can buy it'})],
  [4, 3, tile({icon: 'arrow-u-up-left', tone: 'none', title: 'Refund', text: 'The money is returned to the card. Support staff start it manually'})])

stack(null, {id: 'stack', from: ['read']}, [
  {name: 'Stripe', kind: 'tool', what: 'A service that charges bank cards and stores their numbers.', here: 'Charges the card and returns the money.', url: 'https://docs.stripe.com/payments', seen: '/v1/charges'},
  {name: 'PostgreSQL', kind: 'tool', what: 'A relational database.', here: 'Stores the carts, the payments and the orders.', url: 'https://www.postgresql.org/about/', seen: 'CREATE TABLE'},
  {name: 'Row lock', kind: 'approach', icon: 'lock', what: 'One request locks a row, and the others wait for it.', here: 'A second click waits until the first payment is finished.', url: 'https://www.postgresql.org/docs/current/explicit-locking.html', seen: 'lockById'},
  {name: 'Node.js', kind: 'tool', what: 'Runs a program on a server, outside the browser.', here: 'Runs the module and its tests, without any library.', url: 'https://nodejs.org/en/about', seen: 'package.json > node --test'},
])

page('Most of the code is in three files', {from: ['run'], proof: 'tests'},
  [4, 2, stat('files', '{source_files}', 'source files', 'none')],
  [4, 2, stat('check-square', '{tests}', 'tests passed', 'good')],
  [4, 2, stat('table', '{tables}', 'tables', 'none')],
  [12, 4, bars('Lines of code in the largest files', [
    [null, '`OrderService`: payment of an order', '{order_lines}', 'a', '{order_lines} lines'],
    [null, '`StripeClient`: requests to Stripe', '{stripe_lines}', 'a', '{stripe_lines} lines'],
    [null, '`RefundService`: refunds', '{refund_lines}', 'a', '{refund_lines} lines'],
  ])])

tree(null, {from: ['read']}, {notes: {src: 'the code of the module', db: 'the tables'}})

meet(null, {id: 'meet'}, {
  who: [{icon: 'user', title: 'Anna', text: 'A buyer of the online shop. She pays by bank card.'}, {icon: 'books', tone: 'b', title: 'The Long Road', text: 'The last copy of the book is in her cart.'}],
  story: [
    {icon: 'cursor-click', tone: 'none', title: 'Two clicks', text: 'Anna presses the button "Pay" twice.'},
    {icon: 'cloud-slash', tone: 'warn', title: 'No answer', text: 'On another day Stripe does not answer in time.'},
    {icon: 'magnifying-glass', tone: 'none', title: 'Complaint', text: 'She writes to support that the order is missing.'},
  ],
})

page('A second click no longer charges the card twice', {from: ['doc'], example: true},
  [6, 5, panel({icon: 'x-circle', tone: 'bad', title: 'Before', status: 'solved'}, list([
    ['cursor-click', {title: 'Every click started a payment', text: 'Two clicks on the button charged the card twice.'}],
    ['books', {title: 'The book could be sold out', text: 'Stock was checked only after the payment.'}],
    ['phone', {title: 'Buyers called support', text: 'They reported the error and asked for a refund.'}],
  ], {tone: 'bad', even: true}))],
  [6, 5, panel({icon: 'check-circle', tone: 'good', title: 'Now'}, list([
    ['lock', {title: 'The cart is locked', text: 'The second request waits and returns the same order.'}],
    ['bookmark-simple', {title: 'The book is reserved first', text: 'The payment starts only when the book is available.'}],
    ['warning-circle', {title: 'The error is shown at once', text: 'Anna sees immediately that the order was not saved.'}],
  ], {tone: 'good', even: true}))],
  [12, 1, note('chat-circle-text', '**In short:** the module locks the cart, reserves the book, charges the card and saves the order, in this order.')])

beforeAfter('The buyer now sees which book was paid for', {id: 'look', example: true}, {
  before: {screen: 'order-before', alt: 'The old card thanks the buyer and shows only the number of the order'},
  after: {screen: 'order', alt: 'The new card shows the number of the order, the book and the label Paid'},
  changes: [
    {title: 'The title names the order', text: 'Support asks for this number first.', before: 'Thank you!', after: 'Order 1042'},
    {title: 'The book is shown', text: 'The buyer can check it without opening the letter.', after: 'The Long Road'},
  ],
})

questions(null, {example: true}, [
  {icon: 'lock', question: 'A colleague wants to store card numbers in the database to make payments faster. What do you answer?', hint: '[Only the payment service sends requests to Stripe](#map)', answer: ['Card numbers must not be stored', 'Only Stripe stores them. The shop would have to protect them itself.']},
  {icon: 'cursor-click', question: 'Anna pressed the button twice and received one order. Is it an error?', hint: 'Remember the cart lock', answer: ['It is not an error', 'The second request waited for the lock and returned the same order.']},
  {icon: 'clock', question: 'Anna returned to her cart after 20 minutes. Is the book still reserved?', hint: '[Six terms used in this document](#words)', answer: ['The reservation has ended', 'A book is reserved for 15 minutes. If nobody bought it, she can add it again.']},
])

chapter('Payment step by step', {
  icon: 'gear-six', art: 'art/code.svg',
  text: 'This chapter follows one payment through the code and shows what happens when Stripe does not answer.',
  goals: [['path', 'Follow a payment from the click to the database'], ['warning-circle', 'Predict the result of a failure'], ['code', 'Find the line that prevents a second payment']],
  ask: ['A book is reserved and a card is charged. Which do you expect to happen first?', 'run-2'],
})

page('The order is saved only after Stripe confirms the payment', {id: 'path', from: ['read']},
  [8, 6, sequence([['web', 'Website', 'browser', 'c', 'routes.js'], ['pay', 'Payments', 'credit-card', 'a', 'OrderService.js'], ['db', 'PostgreSQL', 'logo:PostgreSQL'], ['stripe', 'Stripe', 'logo:Stripe', 'none', 'StripeClient.js']], [
    ['web', 'pay', '`pay` the cart', '', 'c'],
    ['pay', 'db', '`lockById`: lock the cart', '', 'a'],
    ['pay', 'db', '`findByCart`: paid before?', '', 'a'],
    ['pay', 'stripe', '`charge` the card', '', 'a'],
    ['stripe', 'pay', 'paid', 'back', 'good'],
    ['pay', 'db', '`save` the order', '', 'a'],
    ['pay', 'web', 'order 1042', 'back', 'c'],
  ])],
  [4, 3, tile({icon: 'lock', tone: 'none', title: 'One request at a time', text: 'The lock is held until the order is saved, so a second click has to wait'})],
  [4, 3, tile({icon: 'warning-circle', tone: 'warn', title: 'The slowest step', text: 'Stripe answers in about a second. The cart stays locked during this time'})])

// One real run from the request to the answer. Every step shows its data, taken from the record "run", and its place in the code.
page('One click sends a cart and a card', {id: 'run-1', role: 'run', from: ['run'], proof: 'run', example: true},
  [12, 1, endpoint('POST', '/orders', 'Anna presses the button "Pay"')],
  [5, 2, example({title: 'What comes in', lang: 'json', text: '{\n  "cart": 77,\n  "card": "card"\n}'})],
  [7, 5, panel({icon: 'code', tone: 'a', title: 'What the code does'}, list([
    ['plugs', {title: 'Endpoint', text: '`routes.js` takes the cart and the card from it.'}],
    ['credit-card', {title: 'Payment', text: 'It calls `pay` in `OrderService`. The other steps happen there.'}, 'a'],
    ['shopping-cart', {title: 'Price of the cart', text: 'The request has no price. The module takes it from the cart.'}],
  ], {tone: 'none', even: true}))],
  [5, 3, tile({icon: 'user', tone: 'none', title: 'What Anna sees', text: 'Nothing changes on the page until the answer arrives'})])

page('The cart is locked, then the book is kept', {id: 'run-2', role: 'run', from: ['run'], proof: 'run', example: true},
  [5, 2, example({title: 'What is kept for the cart', lang: 'json', text: '{\n  "cart": 77,\n  "book": "The Long Road"\n}'})],
  [7, 5, panel({icon: 'code', tone: 'a', title: 'What the code does'}, list([
    ['lock', {title: 'Lock', text: '`lockById` lets one request of this cart in.'}],
    ['magnifying-glass', {title: 'Search', text: '`findByCart` finds no order, so the cart is not paid yet.'}],
    ['bookmark-simple', {title: 'Reservation', text: '`setAside` in `Stock` takes one copy for this cart.'}, 'b'],
  ], {tone: 'none', even: true}))],
  [5, 3, tile({icon: 'user', tone: 'none', title: 'If Anna clicks again', text: 'Her second request waits at the lock and gets the same order later'})],
  [12, 1, note('info', 'Nothing has been paid yet. If no copy of "The Long Road" is left, the payment stops here.')])

page('Stripe charges the card and returns a number', {id: 'run-3', role: 'run', from: ['run'], proof: 'run'},
  [6, 2, example({title: 'What Stripe gets', lang: 'json', text: '{\n  "card": "card",\n  "amount": 12\n}'})],
  [6, 6, panel({icon: 'code', tone: 'a', title: 'What the code does'}, list([
    ['credit-card', {title: 'Payment', text: '`charge` in `StripeClient` sends the price of the cart.'}, 'a'],
    ['hourglass-medium', {title: 'Wait', text: 'It waits ten seconds at most. The cart stays locked.'}],
    ['receipt', {title: 'Order', text: 'The payment is saved first, then the order.'}],
  ], {tone: 'none', even: true}))],
  [6, 2, example({title: 'What Stripe answers', lang: 'json', text: '{\n  "id": "ch_1"\n}'})],
  [6, 2, tile({wide: true, icon: 'bookmark-simple', tone: 'none', title: 'Why the number matters', text: 'A refund needs it to find the payment'})])

request('Payment takes one request', {id: 'pay', role: 'run', from: ['run'], proof: ['tests', 'order']}, {
  method: 'POST', route: '/orders', when: 'The button "Pay" in the cart',
  request: '{\n  "cart": 77\n}',
  status: 'Answer 201', answer: '{\n  "order": 1042,\n  "book": "The Long Road",\n  "paid": true\n}',
  errors: [
    ['receipt', '201 The same order', 'The cart was paid before. The card is not charged again.', 'good'],
    ['books', '410 The book is sold out', 'Another buyer bought the last copy.', 'bad'],
    ['credit-card', '402 The card was refused', 'The buyer can try another card.', 'warn'],
    ['cloud-slash', '503 Stripe did not answer', 'The buyer can press the button again.', 'bad'],
  ],
})

screenData('Every field of the answer appears on the order card', {id: 'screen', role: 'run', example: true}, {
  method: 'POST', route: '/orders', when: 'The button "Pay" in the cart',
  screen: 'order', alt: 'The card of a paid order with its number, the book and the label Paid', component: 'web/OrderCard.js',
  links: [
    {field: 'order'},
    {field: 'book'},
    {field: 'paid', shows: 'Paid', how: 'The label appears only when `paid` is true.'},
  ],
})

operations('Who changes which table', {from: ['read']}, {
  head: ['Action', 'carts', 'payments', 'orders', 'Stripe', 'Letters'],
  rows: [
    [['credit-card', 'Pay', 'a'], 'write', 'write', 'write', 'call', ''],
    [['arrow-u-up-left', 'Refund', 'none'], '', 'write', 'read', 'call', ''],
    [['receipt', 'Send the receipt', 'none'], '', '', '', '', 'call'],
  ],
  code: ['OrderService.js#pay', 'RefundService.js#refund', 'OrderService.js#sendReceipt'],
})

walkthrough('The cart is locked before the card is charged', {id: 'code', from: ['read']}, {
  file: 'src/OrderService.js', lines: ['7-23'],
  notes: [
    [10, 'A second request waits here', 'It continues when the first one is finished.'],
    [[12, 13], 'It finds the saved order', 'The method returns this order and does not charge the card.'],
    [[15, 16, 18], 'The book is reserved first', 'If the book is not available, the card is not charged. The test `paysOnce` sends two requests at the same moment.'],
  ],
})

// The ideas: how it works, why it is so, what breaks without it. The reason names its source.
page('A cart stays locked until its order is saved', {id: 'idea-lock', role: 'idea', from: ['read']},
  [7, 5, code({file: 'src/OrderService.js', lines: '9-22', marks: {10: 1, 12: 2, 20: 3}})],
  [5, 5, notes([
    ['How the lock works', '`pay` locks the cart in its first line. A second request of the same cart waits there.'],
    ['Why it is so', 'A cart is paid exactly once, as the comment above `OrderService` says. The second request finds the order.'],
    ['What breaks without it', 'Both requests find no order and charge the card. An error unlocks the cart too, so nobody waits forever.'],
  ])],
  [12, 1, note('test-tube', 'The test `paysOnce` sends two requests at the same moment and expects one charge.')])

// A comparison with something everybody knows, and where it stops being true. It is a suggestion, and the page says so.
analogy('A reserved book lies behind the counter with a name on it', {id: 'analogy'}, {
  like: 'a book that the shop assistant puts behind the counter',
  same: [['bookmark-simple', 'The counter', 'The list of reserved copies, one for each cart'], ['shopping-cart', 'The name on it', 'The number of the cart that asked for the copy']],
  ends: [['power', 'Nobody remembers', 'After a restart the list is empty, an assistant would still know'], ['clock', 'No closing time', 'A copy returns to the stock only when `releaseOld` is called']],
})
// A document has one comparison at most.

// What sounds right and is not. Without a source for the beliefs the page says that they are a suggestion.
myths('A second click is not refused, it waits', {id: 'myths', from: ['read']}, {rows: [
  ['A second click on the button is refused', 'It waits for the lock and receives the same order', '`OrderService.js`'],
  ['No answer from Stripe means that no money was taken', 'The card may be charged although the answer is lost', '`StripeClient.js`'],
  ['A reserved book stays reserved until it is paid', 'After 15 minutes `releaseOld` returns the copy to the stock', '`Stock.js`'],
]})

page('The book is kept before the money is taken', {id: 'idea-book', role: 'idea', from: ['read']},
  [4, 3, tile({icon: 'bookmark-simple', tone: 'b', title: 'How a book is kept', text: '`setAside` takes a copy for the cart. A second attempt keeps the same copy'})],
  // The team in its own words, letter by letter. The build compares them with the place.
  [4, 3, quote({title: 'Why it is so', text: 'Keeps a book for one cart while its owner is paying.', at: 'Stock.js:5'})],
  [4, 3, tile({icon: 'warning', tone: 'none', title: 'What breaks without it', text: 'A buyer pays for a book that somebody else has just bought'})],
  [12, 3, steps([
    {icon: 'books', tone: 'b', title: 'Keep the book', text: 'No copy is left? Then the payment stops here.'},
    {icon: 'credit-card', tone: 'a', title: 'Charge the card', text: 'The money is taken for a book that is there.'},
    {icon: 'receipt', tone: 'none', title: 'Save the order', text: 'The order is the last step, so it is always paid.'},
  ])])

// The document of a pull request must have such a page, others may have it.
page('In three places the work stops and nobody is told', {id: 'silent', role: 'silent', from: ['read']},
  [12, 5, table(['What stops', 'Where in the code', 'State of the data', 'Where it can be seen'], [
    [['envelope-simple', 'A receipt that cannot be sent', 'd'], '`send` in `Letters`', 'The order is paid and stays saved', 'The log of letters: the address and the error'],
    [['arrow-u-up-left', 'A refund that Stripe refuses'], '`refund` in `RefundService`', 'The payment is marked as returned', 'Only in Stripe: the answer is not checked'],
    [['bookmark-simple', 'A reservation that is too old', 'b'], '`releaseOld` in `Stock`', 'The copy is back in the stock, the cart keeps the book', 'Nowhere: no record is written'],
  ], [24, 24, 26, 26])],
  [12, 1, note('info', 'To find a refused refund, compare the refunds in Stripe with the returned payments.')])

failure('The order is not saved when Stripe does not answer in time', {id: 'failure', from: ['run'], proof: 'tests', example: true, status: 'problem'}, {
  steps: [
    {icon: 'cursor-click', tone: 'none', when: '14:00:00', title: 'Anna presses "Pay"', text: 'The cart is locked and the book is reserved.'},
    {icon: 'cloud-slash', tone: 'bad', when: '14:00:10', title: 'No answer', text: 'The module stops waiting after ten seconds.'},
    {icon: 'warning-circle', tone: 'warn', when: '14:00:10', title: 'Error message', text: 'Anna sees "Try again". The order is not saved.'},
    {icon: 'check-circle', tone: 'good', when: '14:01:00', title: 'Second attempt', text: 'The payment succeeds, the book is still reserved.'},
  ],
  why: 'Stripe is an external service and may be slow. A longer wait would keep the cart locked',
  threat: 'If Stripe charged the card after all, the buyer has paid but has no order',
  fix: 'Find the payment in Stripe by the cart number and save the order manually',
})

complaints(null, {id: 'complaints', from: ['run'], proof: 'tests'}, {
  rows: [
    ['receipt', 'I paid, but there is no order', '`payments` without an order: Stripe answered too late', 'Save the order manually', 'bad'],
    ['copy', 'I was charged twice', 'Two rows in `payments`: there were two different carts', 'Refund one of them', 'bad'],
    ['books', 'My book is missing', '`carts`, time of the last change: 15 minutes have passed', 'Add the book again'],
    ['envelope-simple', 'The letter did not arrive', 'The log of letters: an error in the address', 'Send the receipt again'],
    ['hourglass-medium', 'The button does not respond', 'Locks in `carts`: the first request is still waiting', 'Wait ten seconds'],
  ],
  note: ['info', 'Check the table first. The log contains only the errors that the module has recorded.'],
})

page('Two limits of time and one wait without a limit', {id: 'limits', role: 'limits', from: ['read']},
  [12, 5, table(['Limit', 'Value', 'What happens then', 'Where it is set'], [
    [['clock', 'Answer of Stripe'], '10 seconds', 'The buyer gets 503 and can try again', '`WAIT_FOR_STRIPE_SECONDS`'],
    [['bookmark-simple', 'Reservation of a book', 'b'], '15 minutes', '`releaseOld` returns the copy to the stock', '`KEEP_MINUTES`'],
    [['lock', 'Lock of a cart'], 'No limit', 'The next request waits until the first one ends', '`pay` in `OrderService`'],
  ], [24, 16, 36, 24])],
  [12, 1, note('info', 'The module repeats nothing by itself. Three impatient clicks can wait 30 seconds together, ten for each.')])

page('The tests start without a database and without Stripe', {id: 'local', role: 'local', from: ['run'], proof: 'tests'},
  [6, 2, example({title: 'Run all tests', lang: 'bash', text: 'node --test', proof: 'tests'})],
  [6, 2, tile({wide: true, icon: 'check-circle', tone: 'good', title: 'What you should see', text: 'All {tests} tests pass, and none of them fails'})],
  [4, 3, tile({icon: 'package', tone: 'none', title: 'What you need', text: 'Only Node.js. The project has no library to install'})],
  [4, 3, tile({icon: 'plugs', tone: 'none', title: 'What is replaced', text: 'The tests answer in the place of Stripe, so no card is charged'})],
  [4, 3, tile({icon: 'bug', tone: 'none', title: 'First breakpoint', text: 'Stop in `pay`, on the line with `setAside`, and run `paysOnce`'})],
  [12, 1, note('info', 'There is no server to start in this repository. The tests call the endpoint directly.')])

page('Three frequent changes and what they affect', {id: 'change', role: 'change', from: ['read']},
  [12, 5, table(['Change', 'What to edit', 'What else is affected', 'Which test shows it'], [
    [['brackets-curly', 'The price in the answer'], '`routes.js`', '`OrderCard.js` on the website draws the answer', 'None yet, write one for the endpoint'],
    [['clock', 'A longer wait for Stripe'], '`StripeClient.js`', 'The cart is locked for longer', '`silentStripe keeps the book and saves no order`'],
    [['bookmark-simple', 'A longer reservation', 'b'], '`Stock.js`', 'Other buyers wait longer for the last copy', '`old books are released`'],
  ], [24, 18, 30, 28])],
  [12, 1, note('info', 'The website reads the answer by the names of its fields. Rename a field in both places at once.')])

// One page to keep at hand. It only repeats what other pages say.
sheet(null, {id: 'sheet', from: ['read']}, {
  start: [['test-tube', 'Run all tests', '`node --test`'], ['bug', 'First breakpoint', 'Stop in `pay`, on the line with `setAside`, and run `paysOnce`']],
  limits: [['clock', '10 seconds', 'Answer of Stripe'], ['bookmark-simple', '15 minutes', 'Reservation of a book'], ['lock', 'No limit', 'Lock of a cart']],
  fails: [['receipt', 'I paid, but there is no order', 'Save the order manually'], ['copy', 'I was charged twice', 'Refund one of them'], ['books', 'My book is missing', 'Add the book again', 'b']],
})

assessment(null, {}, [
  {grade: 'good', title: 'A second click is safe', text: 'The lock and the check come first.', todo: 'Keep the order of the steps', from: 'run', proof: 'tests'},
  {grade: 'good', title: 'Stripe is called in one place', text: 'Only `StripeClient` contains its address.', todo: 'Add new requests to this class', from: 'read'},
  {grade: 'better', title: 'The cart is locked too long', text: 'The lock is held while Stripe charges the card.', todo: 'Save the attempt first, then charge', from: 'idea'},
  {grade: 'better', title: 'One term has two names', text: 'The website calls an order a "purchase".', todo: 'Agree on one word', from: 'doc'},
  {grade: 'change', title: 'Late answers are lost', text: 'The buyer has paid, but the order is not saved.', todo: 'Compare payments with Stripe every night', from: 'plan', at: 'StripeClient.js#charge'},
  {grade: 'change', title: 'Refunds are started manually', text: 'Support staff can forget a refund.', todo: 'Add a refund button for support', from: 'plan', at: 'RefundService.js#refund'},
])

questions(null, {example: true}, [
  {icon: 'list-numbers', question: 'What happens if the book is reserved after the payment?', hint: 'Read lines 15 and 16 again', answer: ['The buyer may pay for a book that is sold out', 'Another buyer can take the last copy while Stripe charges the card.']},
  {icon: 'plugs', question: 'Stripe did not answer for ten seconds. Is it certain that the card of Anna was not charged?', hint: 'Look at the consequences of the failure', answer: ['It is not certain', 'The module only recorded that there was no answer. Look for the payment in Stripe.']},
  {icon: 'magnifying-glass', question: 'A buyer has paid but has no order. Which table do you check first?', hint: 'Look at the table of complaints', answer: ['Start with `payments`', 'A row without an order means that the answer came too late.']},
])
}
