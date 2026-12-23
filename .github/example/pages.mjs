// The full version for a developer who will work with this code. The short version takes its best pages from here.
export default ({assessment, bars, beforeAfter, chapter, code, complaints, cover, example, failure, firstFiles, glossary, key, legend, list, map, matrix, meet, note, notes, page, panel, priorities, questions, request, screenData, sequence, stack, stat, steps, tile, tree, walkthrough, whatIf}) => {

cover({title: 'One payment per cart', art: 'art/cover.svg'})

chapter('What the module does', {
  icon: 'compass', art: 'art/purpose.svg',
  text: 'The module turns a cart into a paid order. Two clicks charge the card only once.',
  goals: [['chat-circle-text', 'Explain the change to a colleague in two minutes'], ['map-trifold', 'Say which part calls which'], ['folder-open', 'Open the right file first']],
})

legend(null, {from: ['read']}, {
  parts: {Payments: 'the steps of a payment', Stock: 'copies of the books', Website: 'what the buyer sees', 'Cart lock': 'the order of the requests'},
  grades: ['keep it as it is', 'works, but costs time or invites mistakes', 'can harm the buyer or the shop'],
  origins: {run: 'the code was started and gave this result', read: 'the code says so, it was not started', idea: 'a proposal of this document, not a plan of the team'},
})

page('What changes for the buyer and for the shop', {id: 'change', from: ['run'], proof: 'before'},
  [6, 5, panel({icon: 'x-circle', tone: 'bad', title: 'Before', status: 'solved'}, list([
    ['cursor-click', {title: 'Every click charged the card', text: 'Two clicks made two payments and two orders.'}],
    ['credit-card', {title: 'The payment came first', text: 'A sold-out book was noticed only after the payment.'}],
    ['user', {title: 'The buyer saw only an order number', text: 'The page did not say which book was paid for.'}],
  ], {tone: 'bad', even: true}))],
  [6, 5, panel({icon: 'check-circle', tone: 'good', title: 'Now'}, list([
    ['hourglass-medium', {title: 'The second click waits', text: 'It gets the same order, and the card is charged once.'}],
    ['books', {title: 'The book comes first', text: 'Without a free copy the card is never charged.'}],
    ['user', {title: 'The buyer sees the book', text: 'The page shows title, author and total.'}],
  ], {tone: 'good', even: true}))],
  [12, 1, note('flask', 'Both versions were tested: the same two clicks were sent to the old and to the new code.')])

page('The new lock stands in front of the payment', {id: 'map', from: ['read']},
  [12, 5, map([
    {id: 'buyer', at: [0, 2], icon: 'user', title: 'Buyer', text: 'presses "Pay"'},
    {id: 'web', at: [3, 2], icon: 'browser', tone: 'c', title: 'Website', text: 'shows the order'},
    {id: 'pay', at: [6, 2], icon: 'credit-card', tone: 'a', title: 'Payments', text: 'changed here', main: true},
    {id: 'stripe', at: [9, 2], icon: 'logo:Stripe', title: 'Stripe', text: 'charges the card'},
    {id: 'lock', at: [6, 4], icon: 'lock', tone: 'd', title: 'Cart lock', text: 'new'},
    {id: 'stock', at: [6, 0], icon: 'books', tone: 'b', title: 'Stock', text: 'holds one copy'},
  ], [
    {from: 'buyer', to: 'web'},
    {from: 'web', to: 'pay', tone: 'c'},
    {from: 'pay', to: 'stripe', tone: 'a'},
    {from: 'pay', to: 'lock', text: 'take the lock', tone: 'a'},
    {from: 'pay', to: 'stock', text: 'set a copy aside', tone: 'a'},
  ])],
  [12, 1, note('info', 'Stripe is called in the same way as before. If its answer is lost, a new attempt can still charge the card again.')])

page('Delivery, refunds and real card data are not part of the module', {from: ['read']},
  [4, 3, tile({icon: 'arrow-u-up-left', tone: 'none', title: 'Refunds are made by hand', text: 'Somebody has to return a double charge in Stripe.'})],
  [4, 3, tile({icon: 'paper-plane-tilt', tone: 'none', title: 'The book is not sent', text: 'The module ends with a saved order. Nobody is told to send the book.'})],
  [4, 3, tile({icon: 'user', tone: 'none', title: 'The buyer is not checked', text: 'The request names a cart. The module does not check whose cart it is.'})],
  [4, 3, tile({icon: 'database', tone: 'none', title: 'There is no database', text: 'Carts, orders and stock are kept in memory until the server stops.'})],
  [4, 3, tile({icon: 'credit-card', tone: 'a', title: 'The card is not real', text: 'The page sends the word "card" instead of real card data.'})],
  [4, 3, tile({icon: 'cloud', tone: 'none', title: 'The outside service is replaced', text: '`server.js` replaces Stripe with an answer that is always "paid".'})])

glossary(null, {id: 'words', from: ['read']}, {words: [
  ['shopping-cart', 'Cart', 'The book a buyer wants to pay for, with its price. Every cart has a number.'],
  ['receipt', 'Order', 'A cart that is paid. On one server, a cart has at most one order.'],
  ['key', 'Idempotency key', 'A text sent with a payment. For at least a day, Stripe charges only once for the same key.'],
  ['bookmark-simple', 'Held copy', 'A copy of a book that is taken from the stock for one cart.'],
  ['cloud', 'Server', 'One running copy of the shop. Two servers do not share their memory.'],
]})

stack(null, {from: ['read']}, [
  {name: 'Stripe', kind: 'tool', what: 'A service that charges bank cards.', here: 'Charges the card of the buyer.', url: 'https://docs.stripe.com/payments', seen: '/v1/charges'},
  {name: 'Node.js', kind: 'tool', what: 'Runs programs of the web outside the browser.', here: 'Runs the shop and its tests, without any library.', url: 'https://nodejs.org/en/about', seen: 'package.json > node --test'},
  {name: 'HTTP status codes', kind: 'standard', icon: 'list-numbers', what: 'Numbers that tell how a request ended.', here: 'Tell a refused card from a sold-out book.', url: 'https://www.rfc-editor.org/rfc/rfc9110', seen: 'status: 402'},
  {name: 'Promise', kind: 'standard', icon: 'link', what: 'An object of the language for a result that comes later.', here: 'The lock puts the requests of a cart in a chain.', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise', seen: 'Promise.resolve'},
  {name: 'Lock', kind: 'approach', icon: 'hourglass-medium', what: 'One request works, the others wait for it.', here: 'The second click waits for the first one.', url: 'https://en.wikipedia.org/wiki/Lock_(computer_science)', seen: 'CartLock'},
  {name: 'Idempotent requests', kind: 'approach', icon: 'repeat', what: 'A repeated request has the same effect as one.', here: 'A paid cart returns its order again.', url: 'https://docs.stripe.com/api/idempotent_requests', seen: 'findByCart'},
])

page('Every file is short enough to read in a few minutes', {id: 'size', from: ['run'], proof: 'tests'},
  [4, 2, stat('files', '{files}', 'files', 'none')],
  [4, 2, stat('plugs-connected', '{endpoints}', 'endpoint', 'none')],
  [4, 2, stat('check-square', '{tests}', 'tests passed', 'good')],
  [12, 4, bars('Lines in the files of the payment', [
    [null, '`OrderService`: the steps of a payment', '{order_lines}', 'a', '{order_lines} lines'],
    ['cloud-arrow-up', '`StripeClient`: the request to Stripe', '{stripe_lines}', 'a', '{stripe_lines} lines'],
    ['books', '`Stock`: copies of the books', '{stock_lines}', 'b', '{stock_lines} lines'],
    ['lock', '`CartLock`: one request at a time', '{lock_lines}', 'd', '{lock_lines} lines'],
  ])])

tree(null, {id: 'tree', from: ['read']}, {notes: {src: 'payments and stock', web: 'what the buyer sees'}})

firstFiles(null, {from: ['read']}, {
  parts: {
    Payments: [['flow-arrow', '`OrderService.js`', 'the five steps of a payment'], ['plugs-connected', '`routes.js`', 'the endpoint and its status codes']],
    Stock: [['bookmark-simple', '`Stock.js`', 'one copy for one cart'], ['cloud', '`server.js`', 'three copies to start with']],
    Website: [['browser', '`index.html`', 'the button "Pay"'], ['receipt', '`OrderCard.js`', 'the order on the page']],
    'Cart lock': [['lock', '`CartLock.js`', 'the queue of a cart'], ['test-tube', '`orders.test.js`', 'two clicks as a test']],
  },
})

assessment(null, {}, [
  {grade: 'good', title: 'The purpose fits in one class', text: '`OrderService` contains all steps of a payment.', todo: 'Add new steps to this class', from: 'read'},
  {grade: 'good', title: 'No library to learn', text: 'The code needs only Node.js.', todo: 'Add a library only for a clear reason', from: 'read'},
  {grade: 'good', title: 'One class calls Stripe', text: 'Its endpoint appears only in `StripeClient`.', todo: 'Put new requests to Stripe here', from: 'read'},
  {grade: 'better', title: 'One file keeps two kinds of data', text: '`memory.js` holds the carts and the orders.', todo: 'Give each its own file when the database comes', from: 'idea'},
  {grade: 'better', title: 'The limit of the lock is not written down', text: 'No comment says that the lock works on one server only.', todo: 'Say it in the comment of `CartLock`', from: 'idea'},
  {grade: 'change', title: 'A restart deletes all orders', text: 'Orders are kept in memory only.', todo: 'Move them to a database before the first real sale', from: 'read', at: 'memory.js#orders'},
])

questions(null, {}, [
  {icon: 'package', question: 'An order is paid and saved, but the book was never sent. Do you look for the cause in this module?', hint: 'Look at what the module does not do', answer: ['No, delivery is not part of it', 'The module ends when the order is saved.']},
  {icon: 'folder-open', question: 'You have ten minutes to understand the change. Which file do you open?', hint: 'Look at the files to read first', answer: ['`OrderService.js`', 'Its method `pay` calls all other parts in the right order.']},
  {icon: 'power', question: 'The server was restarted at night. Which orders can you find in the morning?', hint: 'Look at the assessment', answer: ['None from the day before', 'Orders are kept in memory, and a restart deletes them.']},
])

chapter('What the buyer sees', {
  icon: 'monitor', art: 'art/scenarios.svg',
  text: 'This chapter shows the page after a payment and what happens when the payment fails.',
  goals: [['eye', 'Describe what the buyer sees after a payment'], ['link', 'Find the field behind every text on the card'], ['warning-circle', 'Name the errors that the page does not show']],
})

meet(null, {id: 'meet'}, {
  who: [{icon: 'user', title: 'Mia', text: 'A buyer with a slow phone who often presses a button twice.'}, {icon: 'books', tone: 'b', title: 'Night Train', text: 'The book in her cart. It costs $18.50.'}],
  story: [
    {icon: 'cursor-click', tone: 'none', title: 'Two clicks', text: 'Mia presses "Pay", sees no change and presses it again.'},
    {icon: 'receipt', tone: 'good', title: 'One order', text: 'She gets one order and sees the book on it.'},
    {icon: 'copy', tone: 'warn', title: 'Two servers', text: 'Later the shop grows and gets a second server.'},
  ],
})

beforeAfter('The buyer now sees what was paid for', {id: 'look', example: true}, {
  before: {screen: 'card-before', alt: 'The old card says thank you and shows only the number of the order'},
  after: {screen: 'card', alt: 'The new card shows the order number, the label Paid, the book with its author, and the total'},
  changes: [
    {title: 'The order number is the title', text: 'Before, the number was a small line under the title.', before: 'Thank you!', after: 'Order 2071'},
    {title: 'The book is on the card', text: 'The buyer notices a wrong book at once, not when the parcel arrives.', after: 'Night Train'},
  ],
})

screenData('Five fields of the answer are on the card', {id: 'screen', example: true}, {
  method: 'POST', route: '/orders', when: 'The button "Pay" on the page',
  screen: 'card', alt: 'The card of a paid order with arrows from the fields of the answer', component: 'web/OrderCard.js',
  links: [
    {field: 'order'},
    {field: 'paid', shows: 'Paid', how: 'The label is drawn only when `paid` is true.'},
    {field: 'total'},
    {field: 'book.title'},
    {field: 'book.author'},
  ],
})

page('After an error the page does not change', {id: 'no-message', from: ['run'], proof: 'refused', example: true, status: 'problem'},
  [12, 3, steps([
    {icon: 'cursor-click', tone: 'none', title: 'Mia clicks', text: 'She presses "Pay" with a card that has no money on it.'},
    {icon: 'warning-circle', tone: 'warn', title: 'The card is refused', text: 'The server answers 402 without a body.'},
    {icon: 'code', tone: 'bad', title: 'The script stops', text: 'It expects an order in the answer and finds nothing.'},
    {icon: 'eye-slash', tone: 'bad', title: 'The message is missing', text: 'The button stays on the page, and Mia does not learn the reason.'},
  ])],
  [6, 3, tile({icon: 'list-numbers', tone: 'good', title: 'Check the status first', text: 'The page should draw the card only after 201. The script also stops after 410 and 503.'})],
  [6, 3, tile({icon: 'chat-circle-text', tone: 'good', title: 'Explain what to do next', text: 'A buyer with a refused card needs another card. After a sold-out book another card does not help.'})])

page('The page draws the card without checking the status', {id: 'page-code', from: ['run'], proof: 'refused'},
  [8, 5, code({file: 'web/index.html', lines: ['1-14'], marks: {6: 1, 10: 2, 11: 3}, tone: 'c'})],
  [4, 5, notes([
    ['The only button', 'It can be pressed again during a payment.'],
    ['The request', 'The cart and the card are fixed in this example.'],
    ['The status is not checked', 'An answer without a body stops the script here.', 'problem'],
  ], 'c')],
  [12, 1, note('test-tube', 'You can see it yourself: let `server.js` answer `{status: 402}` instead of a payment, and press the button.')])

assessment(null, {}, [
  {grade: 'good', title: 'The book is on the card', text: 'The buyer can check at once what was paid for.', todo: 'Keep title and author on the card', from: 'run', proof: 'card'},
  {grade: 'good', title: 'The card only shows data', text: '`OrderCard` gets the answer and draws it, without any rules of the shop.', todo: 'Keep rules on the server', from: 'read'},
  {grade: 'better', title: 'The button reacts during a payment', text: 'Every impatient click sends another request.', todo: 'Switch it off until the answer arrives', from: 'idea'},
  {grade: 'better', title: 'The currency is fixed in the page', text: 'The answer has a total but no currency.', todo: 'Send the currency with the total', from: 'idea'},
  {grade: 'change', title: 'Errors are not shown', text: 'The buyer does not learn that the card was refused.', todo: 'Check the status before the card is drawn', from: 'run', proof: 'refused'},
  {grade: 'change', title: 'A title can bring its own HTML', text: 'The title of a book is put into the page unchecked.', todo: 'Insert it as text, not as HTML', from: 'read', at: 'OrderCard.js#showOrder'},
])

questions(null, {example: true}, [
  {icon: 'cursor-click', question: 'Mia writes that the button "Pay" does nothing. What is the likely cause?', hint: 'Look at the page about errors', answer: ['The payment ended with an error', 'The page shows no message after 402, 410 or 503.']},
  {icon: 'tag', question: 'The label "Paid" is missing on the card. Which field do you check?', hint: 'Follow the arrows between the card and the answer', answer: ['The field `paid`', '`OrderCard` draws the label only when it is true.']},
  {icon: 'pencil-simple', question: 'The card should also show the year of the book. Is a change in `OrderCard` enough?', hint: 'Look at the fields of the answer', answer: ['No, the answer has no year', 'The book in the cart needs this field first. The answer already sends the whole book.']},
])

chapter('The module from the outside', {
  icon: 'plugs-connected', art: 'art/blackbox.svg',
  text: 'One endpoint receives a cart and returns an order or an error.',
  goals: [['paper-plane-tilt', 'Send a payment request by hand'], ['list-numbers', 'Tell the errors apart by their status'], ['pencil-simple', 'Name the data that every step changes']],
})

request('One request pays for the cart', {id: 'pay', from: ['run'], proof: 'tests'}, {
  method: 'POST', route: '/orders', when: 'The button "Pay" on the page',
  request: '{\n  "cart": 77,\n  "card": "card"\n}',
  status: 'Answer 201', answer: '{\n  "order": 2071,\n  "paid": true,\n  "total": 18.5,\n  "book": {"title": "Night Train", "author": "Ida Holm"}\n}',
  errors: [
    ['receipt', '201 The same order', 'The cart is paid already, so nothing is charged.', 'good'],
    ['warning-circle', '402 Refused by the bank', 'The cart keeps its copy for another card.', 'warn'],
    ['bookmark-simple', '410 No copy is left', 'The card was not charged.', 'warn'],
    ['cloud-slash', '503 No answer of Stripe', 'It is unknown whether the card was charged.', 'bad'],
  ],
})

page('Only the last step saves the order', {id: 'steps', from: ['read']},
  [12, 5, matrix(['Step', 'Cart lock', 'Stock', 'Orders', 'Stripe'], [
    [['hourglass-medium', '`hold`: wait for the turn', 'd'], 'write', '', '', ''],
    [['magnifying-glass', '`findByCart`: find a finished order', 'none'], '', '', 'read', ''],
    [['bookmark-simple', '`setAside`: take one copy', 'b'], '', 'write', '', ''],
    [['credit-card', '`charge`: charge the card', 'a'], '', '', '', 'call'],
    [['receipt', '`save`: save the order', 'a'], '', '', 'write', ''],
  ], {write: ['pencil-simple', 'accent', 'writes'], read: ['eye', 'none', 'only reads'], call: ['cloud', 'warn', 'calls another system']})],
  [12, 1, key({write: ['pencil-simple', 'accent', 'writes'], read: ['eye', 'none', 'only reads'], call: ['cloud', 'warn', 'calls another system']})])

page('All data is kept in the memory of the server', {id: 'state', from: ['read']},
  [12, 5, map([
    {id: 'lock', at: [0, 0], icon: 'lock', tone: 'd', title: '`CartLock`', text: 'one list'},
    {id: 'wait', at: [5, 0], size: [5, 1], icon: 'hourglass-medium', tone: 'd', title: 'Waiting requests', text: 'removed after the last request of a cart'},
    {id: 'stock', at: [0, 1], icon: 'books', tone: 'b', title: '`Stock`', text: 'two lists'},
    {id: 'copies', at: [5, 1], size: [5, 1], icon: 'copy', tone: 'b', title: 'Copies left', text: 'one number for each book'},
    {id: 'held', at: [5, 2], size: [5, 1], icon: 'bookmark-simple', tone: 'b', title: 'One copy for each cart', text: 'added before the payment, never removed'},
    {id: 'memory', at: [0, 3], icon: 'database', title: '`memory`', text: 'two lists'},
    {id: 'carts', at: [5, 3], size: [5, 1], icon: 'shopping-cart', title: 'Carts', text: 'only read by the module'},
    {id: 'orders', at: [5, 4], size: [5, 1], icon: 'receipt', title: 'Orders', text: 'added after the payment, never changed'},
  ], [
    {from: 'lock', to: 'wait', tone: 'd'},
    {from: 'stock', to: 'copies', tone: 'b'},
    {from: 'stock', to: 'held', tone: 'b', down: true},
    {from: 'memory', to: 'carts'},
    {from: 'memory', to: 'orders', down: true},
  ])],
  [12, 1, note('info', 'A second server starts with its own lists. This is why it does not see the lock of the first one.')])

assessment(null, {}, [
  {grade: 'good', title: 'A repeated request is safe', text: 'A paid cart returns the same order again.', todo: 'Keep this check as the first step', from: 'run', proof: 'tests'},
  {grade: 'good', title: 'Every expected failure has its own status', text: 'The caller can tell a refused card from a sold-out book.', todo: 'Give a new error a new status', from: 'read'},
  {grade: 'better', title: 'Errors have no text', text: 'The answer contains only a number.', todo: 'Add a short code of the error to the body', from: 'idea'},
  {grade: 'better', title: 'A held copy is never released', text: 'A buyer who gives up keeps the last copy.', todo: 'Return unpaid copies after some time', from: 'idea'},
  {grade: 'change', title: 'An unknown cart stops the server', text: 'One wrong number stops the shop for everybody.', todo: 'Answer 404 when the cart is not found', from: 'run', proof: 'unknown'},
  {grade: 'change', title: 'Anybody can pay for any cart', text: 'The request is accepted without a check of the buyer.', todo: 'Check whose cart it is', from: 'read', at: 'routes.js:6'},
])

questions(null, {}, [
  {icon: 'cloud-slash', question: 'The answer was 503. May support tell the buyer that no money was taken?', hint: 'Look at the errors of the endpoint', answer: ['No, that is unknown', 'Stripe may have charged the card before its answer was lost.']},
  {icon: 'repeat', question: 'The same request is sent again an hour after a successful payment. What does it return?', hint: 'Look at the first row of the answers', answer: ['The same order', '`findByCart` finds it, and the card is not charged.']},
  {icon: 'bookmark-simple', question: 'A card was refused and the buyer left. Is the copy for sale again?', hint: 'Look at the assessment', answer: ['No, the cart still holds it', 'Nothing in the module returns a held copy to the stock.']},
])

chapter('The module from the inside', {
  icon: 'tree-structure', art: 'art/inside.svg',
  text: 'Four small classes share the work. `OrderService` calls the other three.',
  goals: [['path', 'Follow a payment through the classes'], ['git-fork', 'Say which class makes which decision'], ['folder-open', 'Find the place for a new rule']],
})

page('`OrderService` is the only class that calls the others', {id: 'classes', from: ['read']},
  [12, 5, map([
    {id: 'routes', at: [0, 2], icon: 'plugs-connected', tone: 'a', title: '`routes`', text: 'errors to status', file: 'routes.js'},
    {id: 'service', at: [4, 2], icon: 'flow-arrow', tone: 'a', title: '`OrderService`', text: 'the order of steps', main: true, file: 'OrderService.js'},
    {id: 'lock', at: [4, 0], icon: 'lock', tone: 'd', title: '`CartLock`', text: 'one at a time', file: 'CartLock.js'},
    {id: 'stock', at: [4, 4], icon: 'books', tone: 'b', title: '`Stock`', text: 'copies and carts', file: 'Stock.js'},
    {id: 'client', at: [9, 2], icon: 'cloud-arrow-up', tone: 'a', title: '`StripeClient`', text: 'request to Stripe', file: 'StripeClient.js'},
    {id: 'memory', at: [9, 3], icon: 'database', title: '`memory`', text: 'carts and orders', file: 'memory.js'},
  ], [
    {from: 'routes', to: 'service', text: '`pay`', tone: 'a'},
    {from: 'service', to: 'lock', text: '`hold`', tone: 'a'},
    {from: 'service', to: 'stock', text: '`setAside`', tone: 'a'},
    {from: 'service', to: 'client', text: '`charge`', tone: 'a'},
    {from: 'service', to: 'memory', text: '`save`', tone: 'a', down: true, shift: 130},
  ])],
  [12, 1, note('info', '`OrderService` receives the other objects from outside. The tests replace Stripe through the `post` given to `StripeClient`.')])

page('The card is charged after the book is set aside', {id: 'path', from: ['read']},
  [8, 6, sequence([['web', 'Website', 'browser', 'c', 'routes.js'], ['pay', 'Payments', 'credit-card', 'a', 'OrderService.js'], ['lock', 'Cart lock', 'lock', 'd', 'CartLock.js'], ['stock', 'Stock', 'books', 'b', 'Stock.js'], ['stripe', 'Stripe', 'logo:Stripe', 'none', 'StripeClient.js']], [
    ['web', 'pay', '`pay` the cart', '', 'c'],
    ['pay', 'lock', '`hold` the cart', '', 'a'],
    ['pay', 'stock', '`setAside` one copy', '', 'a'],
    ['pay', 'stripe', '`charge` the card', '', 'a'],
    ['stripe', 'pay', 'paid', 'back', 'good'],
    ['pay', 'web', 'the order', 'back', 'c'],
  ])],
  [4, 3, tile({icon: 'lock', tone: 'd', title: 'The lock is per cart', text: 'Requests of one cart run one after another. Other carts do not wait'})],
  [4, 3, tile({icon: 'bookmark-simple', tone: 'b', title: 'One copy per cart', text: 'If the payment fails, the cart keeps its copy for the next attempt. Nothing releases it yet'})])

page('An error travels back to the buyer as a status', {id: 'error-path', from: ['read']},
  [8, 6, sequence([['web', 'Website', 'browser', 'c'], ['routes', '`routes`', 'plugs-connected', 'a', 'routes.js'], ['pay', '`OrderService`', 'flow-arrow', 'a', 'OrderService.js'], ['client', '`StripeClient`', 'cloud-arrow-up', 'a', 'StripeClient.js'], ['stripe', 'Stripe', 'logo:Stripe']], [
    ['web', 'routes', 'pay the cart', '', 'c'],
    ['routes', 'pay', '`pay`', '', 'a'],
    ['pay', 'client', '`charge`', '', 'a'],
    ['client', 'stripe', 'charge the card', '', 'a'],
    ['stripe', 'client', '402', 'back', 'bad'],
    ['client', 'pay', 'CardRefused', 'back', 'bad'],
    ['pay', 'routes', 'CardRefused', 'back', 'bad'],
    ['routes', 'web', '402', 'back', 'bad'],
  ])],
  [4, 3, tile({icon: 'warning-circle', tone: 'warn', title: 'The error passes through', text: '`OrderService` does not catch it. The lock is released, and no order is saved.'})],
  [4, 3, tile({icon: 'plugs-connected', tone: 'a', title: '`routes` translates it', text: 'Only this file turns the class of an error into a status.'})])

page('Each decision is made in one class', {id: 'decisions', from: ['read']},
  [6, 3, tile({icon: 'lock', tone: 'd', title: '`CartLock`', text: 'Decides when a request may start. It gets a function and does not contain any rule of the shop.'})],
  [6, 3, tile({icon: 'books', tone: 'b', title: '`Stock`', text: 'Decides whether a copy is left. It throws `BookIsGone` when there is none.'})],
  [6, 3, tile({icon: 'cloud-arrow-up', tone: 'a', title: '`StripeClient`', text: 'Decides what an answer of Stripe means: refused, missing or paid. Any answer except 402 counts as paid.'})],
  [6, 3, tile({icon: 'plugs-connected', tone: 'a', title: '`routes`', text: 'Decides which status the caller gets for an error, and which fields for an order.'})])

page('Three files belong to the page of the shop', {id: 'web', from: ['read']},
  [12, 3, map([
    {id: 'html', at: [0, 1], icon: 'browser', tone: 'c', title: '`index.html`', text: 'the button "Pay"', main: true, file: 'index.html'},
    {id: 'card', at: [5, 1], icon: 'receipt', tone: 'c', title: '`OrderCard`', text: 'draws the order', file: 'OrderCard.js'},
    {id: 'css', at: [5, 2], icon: 'file-code', tone: 'c', title: '`shop.css`', text: 'colours and sizes'},
    {id: 'routes', at: [0, 0], icon: 'plugs-connected', tone: 'a', title: '`POST /orders`', text: 'pays and answers'},
  ], [
    {from: 'html', to: 'card', text: '`showOrder`', tone: 'c'},
    {from: 'html', to: 'css', tone: 'c', down: true},
    {from: 'html', to: 'routes', tone: 'c'},
  ])],
  [6, 3, tile({icon: 'play', tone: 'none', title: 'Start of the shop', text: '`server.js` stands outside the module. It starts the shop with one cart and three copies.'})],
  [6, 3, tile({icon: 'check-square', tone: 'none', title: 'Tests of the payment', text: '`orders.test.js` checks the module with a replaced Stripe and without the page.'})])

assessment(null, {}, [
  {grade: 'good', title: 'Parts can be replaced', text: '`OrderService` gets its parts in the constructor.', todo: 'Pass new parts the same way', from: 'read'},
  {grade: 'good', title: 'The lock is general', text: '`CartLock` does not depend on payments or books.', todo: 'Keep rules of the shop out of it', from: 'read'},
  {grade: 'good', title: 'Errors have names', text: '`CardRefused` says more than a number.', todo: 'Create a class for each new error', from: 'read'},
  {grade: 'better', title: 'The cart is searched without a check', text: 'The next line fails when there is no such cart.', todo: 'Throw an error with its own name', from: 'idea'},
  {grade: 'better', title: 'The number of the payment is not used', text: 'It is saved in the order, but no code reads it.', todo: 'Use it for refunds later', from: 'idea'},
  {grade: 'change', title: 'The amount has the wrong unit', text: 'Stripe expects whole cents and a currency, the code sends only dollars.', todo: 'Convert the total before the request', from: 'read', at: 'StripeClient.js#charge'},
])

questions(null, {}, [
  {icon: 'flag', question: 'A buyer should get at most two copies of a book. Which class gets this rule?', hint: 'Look at the page about decisions', answer: ['`Stock`', 'This class decides who gets a copy. It would also need the number of the buyer.']},
  {icon: 'cloud-arrow-up', question: 'The shop changes from Stripe to another service. Which class do you replace?', hint: 'Look at the map of the classes', answer: ['`StripeClient`', 'The new class needs the method `charge` and the same two errors.']},
  {icon: 'test-tube', question: 'How do the tests check a refused card without calling Stripe?', hint: 'Look at the remark under the map of the classes', answer: ['They pass in a replaced connection', 'The test gives `StripeClient` its own `post`, which answers 402.']},
])

chapter('Rules and failures', {
  icon: 'shield-check', art: 'art/failures.svg',
  text: 'The module prevents a double charge after two clicks on one server. This chapter shows where this protection ends.',
  goals: [['shield-check', 'Name what is guaranteed and where'], ['lightning', 'Say what follows from each failure'], ['magnifying-glass', 'Get from a complaint to its cause']],
})

page('Double charges are prevented only for clicks on one server', {id: 'rules', from: ['run'], proof: ['one-server', 'two-servers', 'lost']},
  [4, 2, stat('cursor-click', '{one_charge}', 'charge after two clicks', 'good')],
  [4, 2, stat('envelope-simple', '{lost_charges}', 'charges after a lost answer', 'bad')],
  [4, 2, stat('copy', '{two_charges}', 'charges with two servers', 'bad')],
  [6, 4, panel({icon: 'check-circle', tone: 'good', title: 'Guaranteed on one server'}, list([
    ['cursor-click', {title: 'Two clicks, one payment', text: '`CartLock` makes the second request wait.'}],
    ['books', {title: 'No payment for a sold-out book', text: '`setAside` runs before `charge`.'}],
    ['bookmark-simple', {title: 'One copy per cart', text: '`setAside` returns at once for a cart that holds a copy.'}],
  ], {tone: 'good', even: true}))],
  [6, 4, panel({icon: 'warning', tone: 'bad', title: 'Not guaranteed'}, list([
    ['play', {title: 'After a second server is started', text: 'Each server has its own lock.', status: 'open'}],
    ['envelope-simple', {title: 'After an answer of Stripe is lost', text: 'The next attempt charges the card again.', status: 'problem'}],
    ['power', {title: 'After a restart', text: 'All orders are gone, because they are kept in memory.', status: ['intended', 'README.md:3']}],
  ], {tone: 'bad', even: true}))])

whatIf(null, {id: 'whatif', from: ['run'], proof: ['tests', 'lost', 'unknown']}, {
  holds: [
    ['cursor-click', 'The buyer clicks twice', 'Both clicks get the same order.'],
    ['credit-card', 'The card is refused', 'The cart keeps its copy, the buyer can try again.'],
    ['bookmark-simple', 'The last copy is gone', 'The answer is 410, the card is not charged.'],
    ['cloud-slash', 'Stripe cannot be reached', 'Without other clicks, the answer is 503 after ten seconds at most.'],
  ],
  hands: [
    ['envelope-simple', 'The answer of Stripe is lost', 'The second attempt charges again. Refund one payment.', 'problem'],
    ['play', 'A second server is started', 'Double charges are possible. Return to one server.', 'open'],
    ['power', 'The server is restarted', 'The orders are gone. Compare with the payments in Stripe.', ['intended', 'README.md:3']],
    ['shopping-cart', 'The number of the cart is wrong', 'The server stops and loses all orders. Start it again.', 'problem'],
  ],
})

failure('With two servers the card can be charged twice again', {id: 'failure', from: ['run'], proof: 'two-servers', example: true, status: 'open', sub: 'No document says whether the shop may run on more than one server. Ask the team.'}, {
  steps: [
    {icon: 'cursor-click', tone: 'none', when: 'first click', title: 'Server A takes it', text: 'It locks the cart in its own memory.'},
    {icon: 'cursor-click', tone: 'warn', when: 'second click', title: 'Server B takes it', text: 'Server B has no access to the lock of server A.'},
    {icon: 'credit-card', tone: 'bad', when: 'a second later', title: 'Two payments', text: 'Both servers charge Mia\'s card.'},
    {icon: 'receipt', tone: 'bad', when: 'at the end', title: 'Two orders', text: 'Both are saved, and one payment has to be refunded.'},
  ],
  why: '`CartLock` keeps its list in memory, and every server has its own',
  threat: 'The double charge returns when the second server starts, and no test reports it',
  fix: 'Run one server for now. Before adding another, move the lock, the orders and the stock to a shared database',
})

failure('A lost answer of Stripe leads to a second charge', {id: 'lost', from: ['run'], proof: 'lost', example: true, status: 'problem'}, {
  steps: [
    {icon: 'credit-card', tone: 'a', when: 'first attempt', title: 'Stripe charges the card', text: 'Mia\'s money is taken, and Stripe sends its answer.'},
    {icon: 'cloud-slash', tone: 'bad', when: 'ten seconds later', title: 'The answer is lost', text: 'The module stops waiting and returns 503.'},
    {icon: 'repeat', tone: 'warn', when: 'second attempt', title: 'Mia tries again', text: 'There is no order yet, so the payment starts again.'},
    {icon: 'copy', tone: 'bad', when: 'at the end', title: 'Charged twice', text: 'There are two payments, but only one order.'},
  ],
  why: 'The module treats a lost answer as a payment that did not happen',
  threat: 'The shop has one order and does not notice the second payment',
  fix: 'Send Stripe an idempotency key. After a lost answer reuse it, after a refusal create a new one',
})

complaints(null, {id: 'complaints', from: ['run'], proof: ['lost', 'refused']}, {
  rows: [
    ['copy', 'I was charged twice', 'Payments in Stripe for the same card and total', 'Refund one if both paid for the same cart', 'bad'],
    ['cursor-click', 'The button "Pay" does nothing', 'Status of `POST /orders` in the browser: 402, 410 or 503', 'Tell the buyer the reason'],
    ['receipt', 'My order has disappeared', 'The time of the last restart, then the payments in Stripe', 'Refund the payment if the book was not sent', 'bad'],
    ['books', 'The book is sold out, but copies are on the shelf', 'Copies held by carts without an order, visible only in a debugger', 'Explain it to the buyer. The repair needs new code'],
  ],
  note: ['info', 'The module writes no log. For a payment, the list in Stripe is the only record that survives a restart.'],
})

assessment(null, {}, [
  {grade: 'good', title: 'A second click is safe', text: 'The lock and the check come before the payment.', todo: 'Keep the order of these steps', from: 'run', proof: 'tests'},
  {grade: 'good', title: 'A failed payment keeps the copy', text: 'The next attempt does not take another one.', todo: 'Keep the check at the start of `setAside`', from: 'run', proof: 'tests'},
  {grade: 'change', title: 'An error of Stripe counts as paid', text: 'If Stripe answers 500, the order is saved without a payment.', todo: 'Accept only a confirmed payment', from: 'run', proof: 'odd'},
  {grade: 'better', title: 'Nothing is logged', text: 'Support cannot see which payments failed.', todo: 'Log the cart and the status', from: 'idea'},
  {grade: 'change', title: 'A lost answer costs money', text: 'The buyer pays twice for one order.', todo: 'Send an idempotency key', from: 'run', proof: 'lost'},
  {grade: 'change', title: 'A second server breaks the lock', text: 'Two clicks can charge the card twice.', todo: 'Share the lock and the data before a second server starts', from: 'run', proof: 'two-servers'},
])

questions(null, {}, [
  {icon: 'envelope-simple', question: 'There are two payments in Stripe, but one order in the shop. The server was not restarted. What happened?', hint: 'Look at the two pages with failures', answer: ['The first answer of Stripe was lost', 'With two servers there would be two orders as well.']},
  {icon: 'shield-check', question: 'Would a shared lock for both servers be enough to prevent the double charge?', hint: 'Look at the second step of a payment', answer: ['No, the orders must be shared too', 'The second request finds the finished order only when both servers see the same list.']},
  {icon: 'timer', question: 'Stripe does not answer, and an impatient buyer clicks three times. How long does the last click wait?', hint: 'The clicks run one after another', answer: ['Up to half a minute', 'Each of the three requests waits ten seconds for Stripe.']},
])

chapter('Reading the code', {
  icon: 'code', art: 'art/reading.svg',
  text: 'Five short pieces of code contain all rules of the module.',
  goals: [['magnifying-glass', 'Read the main method line by line'], ['warning', 'Name the lines that must keep their order'], ['test-tube', 'Find the tests for the main rules']],
})

walkthrough('One method contains the main change', {id: 'code', from: ['run'], proof: 'tests'}, {
  file: 'src/OrderService.js', lines: ['3-20'],
  notes: [
    [10, 'The second request waits here', 'It goes on when the first one has finished.'],
    [[11, 12], 'It finds the finished order', 'The same order is returned, and the card stays untouched.'],
    [[15, 16], 'The order of these lines matters', 'In the reverse order, a buyer can pay for a sold-out book.'],
  ],
})

walkthrough('Requests of a cart form a chain', {id: 'lock-code', from: ['read']}, {
  file: 'src/CartLock.js', lines: ['1-17'], tone: 'd',
  notes: [
    [8, 'The last request of this cart', 'If there is none, the new one starts at once.'],
    [9, 'It starts after the one before', '`work` is passed twice, so it also runs when the request before it failed.'],
    [14, 'The last one cleans up', 'Without this line the list would grow with every cart.'],
  ],
})

walkthrough('A cart takes a copy only once', {id: 'stock-code', from: ['run'], proof: 'tests'}, {
  file: 'src/Stock.js', lines: ['3-18'], tone: 'b',
  notes: [
    [7, 'Who holds a copy', 'The number of a cart and the title of its book.'],
    [12, 'The cart holds a copy already', 'For a second attempt, the method ends here.'],
    [[14, 15, 16], 'The copy is refused or taken', 'Without a copy the payment stops at line 14.'],
  ],
})

walkthrough('No answer and a refused card are different errors', {id: 'stripe-code', from: ['read']}, {
  file: 'src/StripeClient.js', lines: ['1-18'],
  notes: [
    [1, 'The longest wait', 'The cart stays locked during this time.'],
    [13, 'Every failed request becomes "no answer"', 'After this line nobody can tell a lost answer from a request that never arrived.', 'problem'],
    [15, 'Stripe refused the card', 'This attempt certainly took no money.'],
  ],
})

walkthrough('The endpoint turns errors into status codes', {id: 'routes-code', from: ['run'], proof: 'tests'}, {
  file: 'src/routes.js', lines: ['1-17'],
  notes: [
    [9, 'The fields for the page', 'The card of the order needs all of them.'],
    [[11, 12, 13], 'Expected errors', 'Each one gets its status, but no text for the buyer.'],
    [14, 'All other errors', 'They are passed on. With an unknown cart this stops the server.', 'problem'],
  ],
})

walkthrough('One test sends two clicks at the same moment', {id: 'test-code', from: ['run'], proof: 'tests'}, {
  file: 'test/orders.test.js', lines: ['12-26'],
  notes: [
    [14, 'A shop for one test', 'It has one cart, and `post` plays the part of Stripe.'],
    [21, 'Stripe is replaced', 'The replacement counts its calls.'],
    [[23, 24, 25], 'The rule of the change', 'One charge, one order, one answer.'],
  ],
})

assessment(null, {}, [
  {grade: 'good', title: 'The main method reads like a list', text: 'Every step of `pay` takes one or two lines.', todo: 'Keep details in the other classes', from: 'read'},
  {grade: 'good', title: 'The main rules have tests', text: 'Clicks, stock, refusal and a missing answer are covered.', todo: 'Start a change with its test', from: 'run', proof: 'tests'},
  {grade: 'good', title: 'Comments explain the reason', text: 'The comment in `Stock` says why a cart keeps its copy.', todo: 'Write the reason, not the action', from: 'read'},
  {grade: 'better', title: 'One line of the lock is hard to read', text: 'It is not obvious why `work` is passed twice.', todo: 'Add a comment to this line', from: 'idea'},
  {grade: 'better', title: 'The page has no test', text: 'No test checks what the buyer sees after an error.', todo: 'Test the page with an answer 402', from: 'idea'},
  {grade: 'change', title: 'No test for an unknown cart', text: 'This is how the crash of the server was missed.', todo: 'Add the test together with the repair', from: 'run', proof: 'unknown'},
])

questions(null, {}, [
  {icon: 'link', question: 'A colleague shortens `then(work, work)` to `then(work)`. What breaks?', hint: 'Look at the code of the lock', answer: ['A click that waits behind a failed one', 'A waiting request would fail with the error of the request before it.']},
  {icon: 'arrows-down-up', question: 'The check for a finished order is moved out of the lock, above it. Do two clicks still make one payment?', hint: 'Look at the code of the main method', answer: ['No, the card is charged twice', 'Both clicks look for the order before the first one has saved it.']},
  {icon: 'test-tube', question: 'Which test shows why the copy must be taken before the charge?', hint: 'Look at the last lines of the tests', answer: ['The test with the sold-out book', 'It expects that a sold-out book is never charged.']},
])

chapter('Practice', {
  icon: 'list-checks', art: 'art/practice.svg',
  text: 'Now you start the shop, repeat a failure and make a first change.',
  goals: [['terminal-window', 'Start the shop and its tests'], ['pencil-simple', 'Make a small change and check it'], ['list-numbers', 'Say what should be repaired first']],
})

page('Two commands are enough to begin', {id: 'commands', from: ['run'], proof: ['tests', 'one-test']},
  [6, 2, example({title: 'All tests', lang: 'bash', text: 'node --test', proof: 'tests'})],
  [6, 2, example({title: 'Only the test with two clicks', lang: 'bash', text: 'node --test --test-name-pattern=clicks', proof: 'one-test'})],
  [12, 1, note('info', 'The replaced Stripe always answers "paid". No command here can charge a real card.')],
  [4, 3, tile({icon: 'play', tone: 'none', title: 'Start the shop', text: 'Run `npm start` and open the address from the first line of `server.js`.'})],
  [4, 3, tile({icon: 'bug', tone: 'none', title: 'First breakpoint', text: 'Set it in `pay`, on the line that calls `setAside`, and press the button twice.'})],
  [4, 3, tile({icon: 'repeat', tone: 'none', title: 'Repeat the payment', text: 'A paid cart stays paid. Restart the shop to pay once more.'})])

page('Three exercises lead from reading to a change', {id: 'exercises', from: ['idea']},
  [4, 5, panel({icon: 'magnifying-glass', tone: 'none', title: 'Find'}, list([
    ['flag', {title: 'Your task', text: 'Which line decides that a card was refused?'}],
    ['check-circle', {title: 'Done when', text: 'You can name the file, the line and the status for the buyer.'}],
  ], {tone: 'none', even: true}))],
  [4, 5, panel({icon: 'chat-circle-text', tone: 'none', title: 'Explain'}, list([
    ['flag', {title: 'Your task', text: 'Tell a colleague why a second click is safe, but a second server is not.'}],
    ['check-circle', {title: 'Done when', text: 'Your colleague can say where the lock is stored.'}],
  ], {tone: 'none', even: true}))],
  [4, 5, panel({icon: 'pencil-simple', tone: 'none', title: 'Change'}, list([
    ['flag', {title: 'Your task', text: 'Answer 404 for an unknown cart. Write the test first.'}],
    ['check-circle', {title: 'Done when', text: 'All tests pass, and the server survives the wrong number.'}],
  ], {tone: 'none', even: true}))],
  [12, 1, note('info', 'For the last exercise, compare your solution with `BookIsGone`. The new error can be made in the same way.')])

page('A change in one place needs a look at another', {id: 'checklist', from: ['read']},
  [6, 3, tile({icon: 'textbox', tone: 'none', title: 'A new field in the answer', text: 'Change `routes.js`, then `OrderCard.js`. Check that the order has the field.'})],
  [6, 3, tile({icon: 'warning-circle', tone: 'none', title: 'A new error', text: 'Create its class, give it a status in `routes.js` and add a test.'})],
  [6, 3, tile({icon: 'list-checks', tone: 'none', title: 'One more step', text: 'Decide whether it may run twice. After the check it runs once per attempt, after `save` once per order.'})],
  [6, 3, tile({icon: 'database', tone: 'none', title: 'A real database', text: 'Replace `memory.js` first, then the lists in `Stock` and `CartLock`.'})])

priorities(null, {id: 'priorities', from: ['run', 'idea'], proof: ['odd', 'lost', 'unknown', 'refused', 'two-servers']}, {rows: [
  ['The amount is sent in dollars', 'Real payments are refused or wrong', 'Convert it to cents', 'read in the code', 'bad'],
  ['The answer of Stripe is lost', 'The buyer pays twice for one order', 'Send an idempotency key', 'confirmed by running', 'bad'],
  ['Errors of Stripe count as paid', 'Orders are saved without a payment', 'Accept only a real payment', 'confirmed by running', 'bad'],
  ['An unknown cart stops the server', 'The shop is closed for everybody', 'Answer 404', 'confirmed by running', 'bad'],
  ['Errors are not shown', 'The buyer does not know what to do', 'Show a message for each status', 'confirmed by running'],
  ['Data is kept in memory', 'A restart deletes all orders', 'Add a database', 'confirmed by running'],
  ['Copies are never released', 'The last copy cannot be sold', 'Release unpaid copies later', 'suggestion'],
]})

questions(null, {}, [
  {icon: 'list-numbers', question: 'You have one hour before the first real sale. What do you repair first?', hint: 'Look at the first row of the priorities', answer: ['The amount that is sent to Stripe', 'It is wrong in every real payment. The other problems appear only in some cases.']},
  {icon: 'database', question: 'The orders are now in a database, the lock is still in memory. May a second server start?', hint: 'Look at the checklist for a database', answer: ['Not yet', 'Two clicks on two servers can still run at the same moment.']},
  {icon: 'chat-circle-text', question: 'Explain this pull request in two sentences. What do you say?', hint: 'Think of the lock and of the order of the steps', answer: ['One cart is paid once, and the book comes before the money', 'Requests of a cart wait for each other, and the copy comes before the charge. The page shows the book.']},
])
}
