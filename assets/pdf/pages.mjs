// SAMPLE: a made-up book shop. It shows one page of every kind. Replace all of it.
// Pages are made only of the blocks this function receives. A long document may keep each chapter in its own file.
// Ready pages (scripts/pdf/patterns.mjs) for the usual topics, blocks (scripts/pdf/kit.mjs) for everything else.
// null as a title takes the usual title of a ready page. A person of the example appears only after meet(...) and on pages with example: true.
export default ({assessment, bars, beforeAfter, chapter, complaints, cover, failure, firstFiles, list, map, meet, note, page, panel, questions, request, operations, screenData, sequence, stack, stat, tile, tree, walkthrough}) => {

cover({title: 'Order payment', art: 'art/shop.svg'})

chapter('Purpose of the module', {
  icon: 'compass', art: 'art/shop.svg',
  text: 'The module charges the buyer exactly once and saves the order.',
  goals: [['chat-circle-text', 'Explain the module to a colleague in two minutes'], ['map-trifold', 'Show how the parts are connected'], ['folder-open', 'Choose the right file to read first']],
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
  {icon: 'lock', question: 'A colleague wants to store card numbers in the database to make payments faster. What do you answer?', hint: 'Look at the map of the module', answer: ['Card numbers must not be stored', 'Only Stripe stores them. The shop would have to protect them itself.']},
  {icon: 'cursor-click', question: 'Anna pressed the button twice and received one order. Is it an error?', hint: 'Remember the cart lock', answer: ['It is not an error', 'The second request waited for the lock and returned the same order.']},
  {icon: 'clock', question: 'Anna returned to her cart after 20 minutes. Is the book still reserved?', hint: 'Look at the page with the terms', answer: ['The reservation has ended', 'A book is reserved for 15 minutes. If nobody bought it, she can add it again.']},
])

chapter('Payment step by step', {
  icon: 'gear-six', art: 'art/code.svg',
  text: 'This chapter follows one payment through the code and shows what happens when Stripe does not answer.',
  goals: [['path', 'Follow a payment from the click to the database'], ['warning-circle', 'Predict the result of a failure'], ['code', 'Find the line that prevents a second payment']],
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

request('Payment takes one request', {id: 'pay', from: ['run'], proof: 'tests'}, {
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

screenData('Every field of the answer appears on the order card', {id: 'screen', example: true}, {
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
