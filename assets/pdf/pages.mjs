// SAMPLE: a made-up book shop. It shows one page of every kind. Replace all of it.
// Pages are made only of the blocks this function receives. A long PDF may keep each chapter in its own file.
// Ready pages (scripts/pdf/patterns.mjs) for the usual topics, blocks (scripts/pdf/kit.mjs) for everything else.
export default ({assessment, bars, chapter, complaints, cover, failure, list, map, note, page, panel, questions, request, operations, sequence, stack, stat, tile, walkthrough}) => {

cover({title: 'How an order is paid', text: 'For a developer who has never seen the payment code of the book shop.', art: 'art/shop.svg'})

chapter('What the module is for', {
  icon: 'compass', art: 'art/shop.svg',
  text: 'Anna buys a novel. The module takes her money exactly once and keeps the order.',
  goals: [['chat-circle-text', 'Explain the module to a colleague in two minutes'], ['map-trifold', 'Show who talks to whom'], ['folder-open', 'Open the right file first']],
})

page('Only one service talks to Stripe', {id: 'map', from: ['read']},
  [12, 5, map([
    {id: 'anna', at: [0, 0], icon: 'user', title: 'Anna', text: 'picks a book'},
    {id: 'web', at: [0, 2], icon: 'browser', tone: 'c', title: 'Website', text: 'cart and checkout'},
    {id: 'pay', at: [5, 2], icon: 'credit-card', tone: 'a', title: 'Payments', text: 'our module', main: true},
    {id: 'stripe', at: [9, 2], icon: 'logo:Stripe', title: 'Stripe', text: 'charges the card'},
    {id: 'db', at: [5, 4], icon: 'logo:PostgreSQL', title: 'PostgreSQL', text: 'orders, payments'},
    {id: 'stock', at: [5, 0], icon: 'books', tone: 'b', title: 'Stock', text: 'sets books aside'},
    {id: 'mail', at: [9, 4], icon: 'envelope-simple', tone: 'd', title: 'Letters', text: 'sends the receipt'},
  ], [
    {from: 'anna', to: 'web'},
    {from: 'web', to: 'pay', text: 'pay this cart', tone: 'a'},
    {from: 'pay', to: 'stripe', tone: 'a', shift: -10},
    {from: 'stripe', to: 'pay', tone: 'a', back: true, shift: 10},
    {from: 'pay', to: 'stock', text: 'set the book aside', tone: 'b'},
    {from: 'pay', to: 'db', text: 'save the order'},
    {from: 'db', to: 'mail', back: true, tone: 'd'},
  ])],
  [12, 1, note('info', 'The website never sees the card number. Stripe shows the card form itself.')])

page('Six words that mean exactly one thing', {id: 'words', from: ['read'], explains: ['Cart', 'Order', 'Payment', 'Refund']},
  [4, 3, tile({icon: 'shopping-cart', title: 'Cart', text: 'Books Anna picked but has not paid for. Table `carts`'})],
  [4, 3, tile({icon: 'receipt', title: 'Order', text: 'A paid cart. It never changes again. Table `orders`'})],
  [4, 3, tile({icon: 'credit-card', tone: 'b', title: 'Payment', text: 'One attempt to charge a card. An order may have several. Table `payments`'})],
  [4, 3, tile({icon: 'lock', tone: 'c', title: 'Cart lock', text: 'Makes a second click wait until the first one is done'})],
  [4, 3, tile({icon: 'books', tone: 'b', title: 'Set aside', text: 'The book is kept for Anna for 15 minutes, nobody else can buy it'})],
  [4, 3, tile({icon: 'arrow-u-up-left', tone: 'd', title: 'Refund', text: 'Money goes back to the card. Today a person does it by hand'})])

stack('Three tools and one idea carry the module', {id: 'stack', from: ['read']}, [
  {name: 'Stripe', kind: 'tool', what: 'A service that charges bank cards and keeps their numbers.', here: 'Charges the card and gives the money back.', url: 'https://docs.stripe.com/payments', seen: '/v1/charges'},
  {name: 'PostgreSQL', kind: 'tool', what: 'A database: tables, queries and locks.', here: 'Keeps the carts, the payments and the orders.', url: 'https://www.postgresql.org/about/', seen: 'CREATE TABLE'},
  {name: 'Row lock', kind: 'approach', icon: 'lock', what: 'Whoever takes a row first makes the others wait.', here: 'A second click waits until the first one is done.', url: 'https://www.postgresql.org/docs/current/explicit-locking.html', seen: 'lockById'},
  {name: 'Node.js', kind: 'tool', what: 'Runs a program on a server, outside the browser.', here: 'Runs the module and its tests, without any library.', url: 'https://nodejs.org/en/about', seen: 'package.json > node --test'},
])

page('The module is small: start with three files', {from: ['run'], proof: 'tests'},
  [4, 2, stat('files', '{files}', 'files of working code')],
  [4, 2, stat('check-square', '{tests}', 'tests, all green', 'good')],
  [4, 2, stat('database', '{tables}', 'tables', 'b')],
  [12, 4, bars('Where the {lines} lines are', [
    ['lock', '`OrderService`: the main path', '{order_lines}', 'a', '{order_lines} lines'],
    ['credit-card', '`StripeClient`: requests to Stripe', '{stripe_lines}', 'b', '{stripe_lines} lines'],
    ['arrow-u-up-left', '`RefundService`: money back', '{refund_lines}', 'd', '{refund_lines} lines'],
  ])])

page('A second click used to cost Anna a second payment', {from: ['doc']},
  [6, 5, panel({icon: 'x-circle', tone: 'bad', title: 'Before'}, list([
    ['cursor-click', {title: 'Every click paid', text: 'Two clicks on the button charged the card twice.'}],
    ['books', {title: 'The book could be gone', text: 'Stock was checked after the payment.'}],
    ['phone', {title: 'Support found out first', text: 'People called and asked for their money back.'}],
  ], {tone: 'bad', even: true}))],
  [6, 5, panel({icon: 'check-circle', tone: 'good', title: 'Now'}, list([
    ['lock', {title: 'The cart is locked', text: 'The second click waits and gets the same order.'}],
    ['bookmark-simple', {title: 'The book is set aside first', text: 'Payment starts only when the book is there.'}],
    ['bell-ringing', {title: 'The error is honest', text: 'Anna sees at once that nothing was saved.'}],
  ], {tone: 'good', even: true}))],
  [12, 1, note('chat-circle-text', '**In two minutes:** lock the cart, set the book aside, charge the card, save the order. In this order.')])

questions('Three questions to check yourself', {}, [
  {icon: 'credit-card', question: 'A colleague wants to keep card numbers in our database to pay faster. What do you say?', hint: 'Look at the map of the module', answer: ['No card numbers', 'Only Stripe keeps them. We would have to protect them ourselves.']},
  {icon: 'cursor-click', question: 'Anna pressed the button twice and sees one order. Is it a mistake?', hint: 'Think about the cart lock', answer: ['It is not a mistake', 'The second click waited for the lock and got the same order.']},
  {icon: 'clock', question: 'Anna went for a tea and came back in 20 minutes. Is the book still hers?', hint: 'Look at the six words', answer: ['Not any more', 'A book is set aside for 15 minutes. If nobody bought it, Anna can add it again.']},
])

chapter('How it works and breaks', {
  icon: 'gear-six', art: 'art/code.svg',
  text: 'We follow one payment through the code, and then see what happens when Stripe is silent.',
  goals: [['path', 'Follow a payment from the click to the database'], ['warning-circle', 'Predict what a failure does'], ['code', 'Name the line that protects from paying twice']],
})

page('The order is saved only after Stripe says yes', {id: 'path', from: ['read']},
  [8, 6, sequence([['web', 'Website', 'browser', 'c', 'routes.js'], ['pay', 'Payments', 'credit-card', 'a', 'OrderService.js'], ['db', 'PostgreSQL', 'logo:PostgreSQL'], ['stripe', 'Stripe', 'logo:Stripe', 'none', 'StripeClient.js']], [
    ['web', 'pay', '`pay` the cart', '', 'c'],
    ['pay', 'db', '`lockById`: lock the cart', '', 'a'],
    ['pay', 'db', '`findByCart`: paid before?', '', 'a'],
    ['pay', 'stripe', '`charge` the card', '', 'a'],
    ['stripe', 'pay', 'paid', 'back', 'good'],
    ['pay', 'db', '`save` the order', '', 'a'],
    ['pay', 'web', 'order 1042', 'back', 'c'],
  ])],
  [4, 3, tile({icon: 'lock', title: 'One at a time', text: 'The lock is held until the order is saved, so a second click has to wait'})],
  [4, 3, tile({icon: 'warning-circle', tone: 'warn', title: 'The slow part', text: 'Stripe answers in about a second. All this time the cart stays locked'})])

request('Paying takes one request', {id: 'pay', from: ['run'], proof: 'tests'}, {
  method: 'POST', route: '/orders', when: 'The button "Pay" in the cart',
  request: '{\n  "cart": 77\n}',
  status: 'Answer 201', answer: '{\n  "order": 1042,\n  "book": "The Long Road",\n  "paid": true\n}',
  errors: [
    ['receipt', '201 The same order', 'The cart was paid before. Nothing is charged again.', 'good'],
    ['books', '410 The book is gone', 'Somebody bought the last copy.', 'bad'],
    ['credit-card', '402 The card was refused', 'The book stays set aside, Anna can try another card.', 'warn'],
    ['cloud-slash', '503 Stripe is silent', 'Nothing was charged. The same button works again.', 'bad'],
  ],
})

operations('Who changes which table', {from: ['read']}, {
  head: ['Action', 'carts', 'payments', 'orders', 'Stripe', 'Letters'],
  rows: [
    [['credit-card', 'Pay', 'a'], 'write', 'write', 'write', 'call', ''],
    [['arrow-u-up-left', 'Refund', 'd'], '', 'write', 'read', 'call', ''],
    [['receipt', 'Send the receipt', 'c'], '', '', '', '', 'call'],
  ],
  code: ['OrderService.js#pay', 'RefundService.js#refund', 'OrderService.js#sendReceipt'],
})

walkthrough('Lock, look, and only then charge', {id: 'code', from: ['read']}, {
  file: 'src/OrderService.js', lines: ['7-23'],
  notes: [
    [10, 'The second click waits here', 'It continues when the first one is saved.'],
    [[12, 13], 'Then it finds the order', 'And leaves without paying.'],
    [[15, 16, 18], 'First the book, then the money', 'No book, no payment. A failure while charging keeps the book for Anna. The test `paysOnce` clicks twice at the same moment.'],
  ],
})

failure('Stripe is silent, and Anna sees an error', {id: 'failure', from: ['run'], proof: 'tests'}, {
  steps: [
    {icon: 'cursor-click', tone: 'accent', when: '14:00:00', title: 'Anna pays', text: 'The cart is locked and the book is set aside.'},
    {icon: 'cloud-slash', tone: 'bad', when: '14:00:10', title: 'No answer', text: 'After ten seconds the module stops waiting.'},
    {icon: 'warning-circle', tone: 'warn', when: '14:00:10', title: 'An error', text: 'Anna sees "Try again". No order is saved.'},
    {icon: 'check-circle', tone: 'good', when: '14:01:00', title: 'Second try', text: 'The same button works, the book is still hers.'},
  ],
  why: 'Stripe is another system and may be slow. Waiting longer would lock the cart',
  threat: 'If the charge went through after all, Anna paid and has no order',
  fix: 'Find the payment in Stripe by the cart number and save the order by hand',
})

complaints('From a complaint to the repair', {id: 'complaints', from: ['run'], proof: 'tests'}, {
  head: ['What people say', 'Where to look', 'What to do'],
  rows: [
    ['credit-card', 'I paid, but there is no order', '`payments` without an order: Stripe answered too late', 'Save the order by hand', 'bad'],
    ['copy', 'I was charged twice', 'Two rows in `payments`: there were two different carts', 'Refund one of them', 'bad'],
    ['books', 'My book disappeared', '`carts`, time of the last change: 15 minutes have passed', 'Add the book again'],
    ['envelope-simple', 'No receipt', 'The log of letters: a mistake in the address', 'Send it again'],
    ['hourglass-medium', 'The button does nothing', 'Locks in `carts`: the first click is still waiting', 'Wait ten seconds'],
  ],
  note: ['info', 'Start with the table. The log only shows what the module has noticed itself.'],
})

assessment('Paying is safe, refunds are not', {}, [
  {grade: 'good', title: 'A second click is safe', text: 'The lock and the check stand first.', todo: 'Keep the order of the steps', from: 'run', proof: 'tests'},
  {grade: 'good', title: 'One door to Stripe', text: 'Only `StripeClient` knows its address.', todo: 'Send new requests through it', from: 'read'},
  {grade: 'better', title: 'The lock is long', text: 'The cart waits together with Stripe.', todo: 'Save the attempt first, then charge', from: 'idea'},
  {grade: 'better', title: 'Two names for one thing', text: 'The website calls an order a "purchase".', todo: 'Agree on one word', from: 'doc'},
  {grade: 'change', title: 'Late answers get lost', text: 'Anna paid, and the shop does not know.', todo: 'Compare with Stripe every night', from: 'plan', at: 'StripeClient.js#charge'},
  {grade: 'change', title: 'Refunds by hand', text: 'It is easy to forget one.', todo: 'Give support a button', from: 'plan', at: 'RefundService.js#refund'},
])

questions('Three questions about failures', {}, [
  {icon: 'list-numbers', question: 'What happens if the book is set aside after the payment?', hint: 'Read lines 15 and 16 again', answer: ['Anna may pay for nothing', 'Somebody else can buy the last copy while Stripe charges the card.']},
  {icon: 'plugs', question: 'Stripe was silent for ten seconds. Can you be sure that Anna was not charged?', hint: 'Look at what the failure threatens', answer: ['No', 'We only know that there was no answer. Look for the payment in Stripe.']},
  {icon: 'magnifying-glass', question: 'A buyer paid and has no order. Which table do you open first?', hint: 'Look at the table of complaints', answer: ['Start with `payments`', 'A row without an order means that the answer came too late.']},
])
}
