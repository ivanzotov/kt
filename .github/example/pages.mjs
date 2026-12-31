// The full version for a developer who will work with this code. The short version takes its best pages from here.
export default ({myths, sheet, assessment, bars, beforeAfter, chapter, code, complaints, cover, example, failure, firstFiles, glossary, key, legend, list, map, matrix, meet, note, notes, page, panel, priorities, questions, request, screenData, sequence, stack, stat, steps, tile, tree, walkthrough, whatIf, endpoint, table}) => {

cover({title: 'One payment per cart', art: 'art/cover.svg'})

chapter('What the module does', {
  icon: 'compass', art: 'art/purpose.svg',
  text: 'The module turns a cart into a paid order. After the order from the first click is saved, the second click receives it too.',
  goals: [['chat-circle-text', 'Explain the change to a colleague in two minutes'], ['map-trifold', 'Say which part calls which'], ['folder-open', 'Open the right file first']],
  ask: ['The pull request wants two clicks to charge the card once. Where do you expect its lock to be?', 'map'],
})

legend(null, {from: ['read']}, {
  parts: {Payments: 'the steps of a payment', Stock: 'copies of the books', Website: 'what the buyer sees', 'Cart lock': 'the order of the requests'},
  grades: ['keep it as it is', 'works, but costs time or invites mistakes', 'can harm the buyer or the shop'],
  origins: {run: 'the code was started and gave this result', read: 'the code says so, it was not started', idea: 'a proposal of this document, not a plan of the team'},
})

page('What changes for the buyer and for the shop', {id: 'change', from: ['run'], proof: ['clicks-before', 'clicks']},
  [6, 5, panel({icon: 'x-circle', tone: 'bad', title: 'Before', status: 'solved'}, list([
    ['cursor-click', {title: 'Every click charged the card', text: 'Two clicks made two payments and two orders.'}],
    ['credit-card', {title: 'The payment came first', text: 'A sold-out book was noticed only after the payment.'}],
    ['user', {title: 'The buyer saw only an order number', text: 'The page did not say which book was paid for.'}],
  ], {tone: 'bad', even: true}))],
  [6, 5, panel({icon: 'check-circle', tone: 'good', title: 'Now'}, list([
    ['hourglass-medium', {title: 'The second click waits', text: 'After the order from the first click is saved, both clicks receive it.'}],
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
  ['receipt', 'Order', 'The record of a payment for a cart. On one server, a cart has at most one order.'],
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

tree(null, {id: 'tree', from: ['read']}, {notes: {src: 'payments and stock', web: 'what the buyer sees. A new file also goes into the list `files` of `server.js`'}})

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
  {icon: 'folder-open', question: 'You have ten minutes to understand the change. Which file do you open?', hint: 'Look at the files to read first', answer: ['`OrderService.js`', 'Its method `pay` calls the lock, the stock and Stripe in the right order.']},
  {icon: 'power', question: 'The server was restarted at night. Which orders can you find in the morning?', hint: 'Look at the assessment', answer: ['None from the day before', 'Orders are kept in memory, and a restart deletes them.']},
])

chapter('What the buyer sees', {
  icon: 'monitor', art: 'art/scenarios.svg',
  text: 'This chapter shows the page after a payment and what happens when the payment fails.',
  goals: [['eye', 'Describe what the buyer sees after a payment'], ['link', 'Find the field behind every text on the card'], ['warning-circle', 'Name the errors that the page does not show']],
  ask: ['A buyer clicks "Pay" twice at once. What do you expect the second click to receive?', 'run-2'],
})

meet(null, {id: 'meet'}, {
  who: [{icon: 'user', title: 'Mia', text: 'A buyer with a slow phone who often presses a button twice.'}, {icon: 'books', tone: 'b', title: 'Night Train', text: 'The book in her cart. It costs $18.50.'}],
  story: [
    {icon: 'cursor-click', tone: 'none', title: 'Two clicks', text: 'Mia presses "Pay", sees no change and presses it again.'},
    {icon: 'receipt', tone: 'good', title: 'One order', text: 'She gets one order and sees the book on it.'},
    {icon: 'copy', tone: 'warn', title: 'Two servers', text: 'Later the shop grows and gets a second server.'},
  ],
})

// One real run: the same two clicks, sent to the code before and after the pull request.
page('Two clicks send the same cart twice', {id: 'run-1', role: 'run', from: ['run'], proof: ['clicks-before', 'clicks'], example: true},
  [12, 1, endpoint('POST', '/orders', 'Mia presses the button "Pay" twice')],
  [5, 2, example({title: 'What each click sends', lang: 'json', text: '{\n  "cart": 77,\n  "card": "card"\n}'})],
  [7, 5, panel({icon: 'code', tone: 'a', title: 'What the code does now'}, list([
    ['plugs-connected', {title: 'Endpoint', text: '`routes.js` passes the cart and the card to `pay` in `OrderService`.'}],
    ['lock', {title: 'Lock', text: '`hold` starts the first request. The second request of the cart waits.'}, 'd'],
    ['bookmark-simple', {title: 'Copy of the book', text: '`setAside` takes one copy for the cart, before the payment.'}, 'b'],
  ], {tone: 'none', even: true}))],
  [5, 3, tile({icon: 'clock', tone: 'warn', title: 'Before the change', text: 'Both requests started at once, and each of them went to Stripe.', status: 'solved'})])

page('The second click gets the order of the first one', {id: 'run-2', role: 'run', result: ['before', 'after'], from: ['run'], proof: ['clicks-before', 'clicks']},
  [6, 2, example({title: 'Before: what the second click got', lang: 'json', proof: 'clicks-before', text: '{\n  "order": 2072\n}'})],
  [6, 2, example({title: 'Now: what both clicks get', lang: 'json', proof: 'clicks', text: '{\n  "order": 2071,\n  …\n}'})],
  [12, 3, steps([
    {icon: 'credit-card', tone: 'a', title: 'The card is charged', text: '`charge` sends the card and the total to Stripe.'},
    {icon: 'receipt', tone: 'a', title: 'The order is saved', text: '`save` keeps the order with its payment number.'},
    {icon: 'hourglass-medium', tone: 'd', title: 'The second click starts', text: 'The lock lets it run after the first request ends.'},
    {icon: 'magnifying-glass', tone: 'good', title: 'It finds the order', text: '`findByCart` returns it, and Stripe is not called.'},
  ])],
  [12, 1, note('info', 'Before the change nothing looked for a finished order. The second click made a payment and an order of its own.')])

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
  ask: ['A payment has several steps. Which of them do you expect to save the order?', 'steps'],
})

request('One request pays for the cart', {id: 'pay', from: ['run'], proof: ['tests', 'card']}, {
  method: 'POST', route: '/orders', when: 'The button "Pay" on the page',
  request: '{\n  "cart": 77,\n  "card": "card"\n}',
  status: 'Answer 201', answer: '{\n  "order": 2071,\n  "paid": true,\n  "total": 18.5,\n  "book": {"title": "Night Train", "author": "Ida Holm"}\n}',
  errors: [
    ['receipt', '201 The same order', 'No error: the cart is paid already, nothing is charged.', 'good'],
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
  {grade: 'good', title: 'A paid cart is not charged again', text: 'A repeated request returns its order.', todo: 'Keep this check as the first step', from: 'run', proof: 'tests'},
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
  ask: ['A book is set aside and a card is charged. Which do you expect to happen first?', 'idea-book'],
})

// The ideas: how it works, why it is so, what breaks without it. The reason names its source.
page('Requests of one cart run one after another', {id: 'idea-lock', role: 'idea', from: ['read', 'run'], proof: 'clicks-before'},
  [12, 3, steps([
    {icon: 'cursor-click', tone: 'none', title: 'A request arrives', text: '`hold` looks for an earlier request of the same cart.'},
    {icon: 'hourglass-medium', tone: 'd', title: 'It waits', text: 'It starts when the earlier one ends, also after an error.'},
    {icon: 'magnifying-glass', tone: 'a', title: 'It looks for an order', text: 'This is the first step of `pay` under the lock.'},
  ])],
  [4, 3, tile({icon: 'question', tone: 'none', title: 'Why it is so', text: 'A cart becomes an order exactly once, says the comment above `OrderService`.'})],
  [4, 3, tile({icon: 'copy', tone: 'bad', title: 'What happened without it', text: 'Two clicks made two payments and two orders.', status: 'solved'})],
  [4, 3, tile({icon: 'cloud', tone: 'warn', title: 'The limit', text: 'The lock is in the memory of one server. A second server does not see it.', status: ['intended', 'https://github.com/ivanzotov/kt-example/pull/1']})])

page('A cart gets its copy of the book before the payment', {id: 'idea-book', role: 'idea', from: ['read', 'run'], proof: 'tests'},
  [7, 4, code({file: 'src/Stock.js', lines: ['10-17'], marks: {12: 1, 14: 2, 16: 3}, tone: 'b'})],
  [5, 4, notes([
    ['One copy for each cart', 'A second attempt never takes another copy.'],
    ['A payment needs a copy', 'The payment stops at this line.'],
    ['The cart holds a copy', 'Nothing returns it after a failed payment.', 'problem'],
  ], 'b')],
  [6, 2, tile({wide: true, icon: 'question', tone: 'none', title: 'Why it is so', text: 'A sold-out book is never paid for, says the pull request.'})],
  [6, 2, tile({wide: true, icon: 'warning', tone: 'bad', title: 'What happened without it', text: 'The card was charged first, also for a sold-out book.', status: 'solved'})])

// What sounds right and is not.
myths('The lock belongs to one server, not to the shop', {id: 'myths', from: ['read']}, {rows: [
  ['A second click on "Pay" is refused', 'The second click waits and receives the first order if that order was saved', '`OrderService.js`'],
  ['Two servers share one lock', 'Each server keeps its own lock in its memory', '`CartLock.js`'],
  ['Stripe did not answer, so it took no money', 'Stripe may have charged the card before its answer was lost', '`StripeClient.js`'],
]})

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
  [12, 1, note('info', '`OrderService` receives the other objects from outside; it can create only the lock itself. The tests replace Stripe through the `post` given to `StripeClient`.')])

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
  text: 'On one server, a cart with an order is never charged again. This chapter shows where this protection ends.',
  goals: [['shield-check', 'Name what is guaranteed and where'], ['lightning', 'Say what follows from each failure'], ['magnifying-glass', 'Get from a complaint to its cause']],
  ask: ['The shop runs on two servers. Do you expect the lock to stop a second charge?', 'failure'],
})

page('Double charges are prevented only for clicks on one server', {id: 'rules', from: ['run'], proof: ['one-server', 'two-servers', 'lost']},
  [4, 2, stat('cursor-click', '{one_charge}', 'charge after two clicks', 'good')],
  [4, 2, stat('envelope-simple', '{lost_charges}', 'charges after a lost answer', 'bad')],
  [4, 2, stat('copy', '{two_charges}', 'charges with two servers', 'bad')],
  [6, 4, panel({icon: 'check-circle', tone: 'good', title: 'Guaranteed on one server'}, list([
    ['cursor-click', {title: 'No second charge after an order', text: '`CartLock` makes the second click wait for it.'}],
    ['books', {title: 'No payment for a sold-out book', text: '`setAside` runs before `charge`.'}],
    ['bookmark-simple', {title: 'One copy per cart', text: '`setAside` returns at once for a cart that holds a copy.'}],
  ], {tone: 'good', even: true}))],
  [6, 4, panel({icon: 'warning', tone: 'bad', title: 'Not guaranteed'}, list([
    ['play', {title: 'After a second server is started', text: 'Each server has its own lock.', status: ['intended', 'https://github.com/ivanzotov/kt-example/pull/1']}],
    ['envelope-simple', {title: 'After an answer of Stripe is lost', text: 'The next attempt charges the card again.', status: 'problem'}],
    ['power', {title: 'After a restart', text: 'All orders are gone, because they are kept in memory.', status: ['intended', 'README.md:3']}],
  ], {tone: 'bad', even: true}))])

whatIf(null, {id: 'whatif', from: ['run'], proof: ['tests', 'lost', 'unknown']}, {
  holds: [
    ['cursor-click', 'The buyer clicks twice', 'After the order from the first click is saved, both clicks receive it.'],
    ['credit-card', 'The card is refused', 'The cart keeps its copy, the buyer can try again.'],
    ['bookmark-simple', 'The last copy is gone', 'The answer is 410, the card is not charged.'],
    ['cloud-slash', 'Stripe cannot be reached', 'The request fails, and the module answers 503.'],
  ],
  hands: [
    ['envelope-simple', 'The answer of Stripe is lost', 'The second attempt charges again. Refund one payment.', 'problem'],
    ['play', 'A second server is started', 'Double charges are possible. Return to one server.', ['intended', 'https://github.com/ivanzotov/kt-example/pull/1']],
    ['power', 'The server is restarted', 'The orders are gone. A real Stripe still lists the payments.', ['intended', 'README.md:3']],
    ['shopping-cart', 'The number of the cart is wrong', 'The server stops and loses all orders. Start it again.', 'problem'],
  ],
})

page('In four cases something goes wrong and nobody is told', {id: 'silent', role: 'silent', from: ['run', 'read'], proof: ['refused', 'odd', 'unknown', 'lost'], status: 'problem'},
  [12, 5, table(['What happens', 'Where in the code', 'What the data looks like', 'Where the cause can be seen'], [
    [['warning-circle', 'The payment fails, the page shows nothing'], '`index.html` does not check the status', 'No order. After 402 and 503 the cart holds a copy', 'In the browser: 402 refused, 410 sold out, 503 no answer'],
    [['cloud-slash', 'Stripe answers with an error, such as 500'], '`charge` in `StripeClient` checks only 402', 'An order without a payment number, shown as paid', 'Only in Stripe: the payment is missing'],
    [['envelope-simple', 'The card is charged, the answer is lost'], '`charge` in `StripeClient`', 'After a second attempt: one order, two payments', 'Two payments in Stripe'],
    [['shopping-cart', 'The cart does not exist'], '`pay` in `OrderService` does not check it', 'The server stops, all orders are gone', 'The output of the server'],
  ], [28, 24, 25, 23])],
  [12, 1, note('info', 'The module writes no log. Payments can be checked only in a real Stripe: `server.js` replaces Stripe and stores no payments.')])

failure('With two servers the card can be charged twice again', {id: 'failure', from: ['run'], proof: 'two-servers', example: true, status: ['intended', 'https://github.com/ivanzotov/kt-example/pull/1'], sub: 'The pull request names it as a known limit. The lock is kept in memory, so it works for one server only.'}, {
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
    {icon: 'cloud-slash', tone: 'bad', when: 'a moment later', title: 'The answer is lost', text: 'The request ends without an answer, and the module returns 503.'},
    {icon: 'repeat', tone: 'warn', when: 'second attempt', title: 'Mia tries again', text: 'There is no order yet, so the payment starts again.'},
    {icon: 'copy', tone: 'bad', when: 'at the end', title: 'Charged twice', text: 'There are two payments, but only one order.'},
  ],
  why: 'The module treats a lost answer as a payment that did not happen',
  threat: 'The shop has one order and does not notice the second payment',
  fix: 'Send Stripe an idempotency key. After a lost answer reuse it, after a refusal create a new one',
})

complaints(null, {id: 'complaints', from: ['idea', 'run'], proof: ['lost', 'refused']}, {
  rows: [
    ['copy', 'I was charged twice', 'Payments in Stripe for the same card and total', 'Ask the buyer how many books they wanted, then refund the extra payment', 'bad'],
    ['cursor-click', 'The button "Pay" does nothing', 'Status of `POST /orders` in the browser: 402, 410 or 503', 'Tell the buyer the reason. After a 503, first check whether the card was charged'],
    ['receipt', 'My order has disappeared', 'The time of the last restart, then the payments in Stripe', 'Refund the payment if the book was not sent', 'bad'],
    ['books', 'The book is sold out, but copies are on the shelf', 'Copies held by carts without an order, visible only in a debugger', 'Explain it to the buyer. The repair needs new code'],
  ],
  note: ['info', 'The module writes no log. Only the payment list in a real Stripe survives a restart. The replacement in `server.js` keeps no payments.'],
})

assessment(null, {}, [
  {grade: 'good', title: 'A second click is safe', text: 'The lock and the check come before the payment.', todo: 'Keep the order of these steps', from: 'run', proof: 'tests'},
  {grade: 'good', title: 'A failed payment keeps the copy', text: 'The next attempt does not take another one.', todo: 'Keep the check at the start of `setAside`', from: 'run', proof: 'tests'},
  {grade: 'change', title: 'An error of Stripe counts as paid', text: 'If Stripe answers 500, the order is saved without a payment.', todo: 'Accept only a confirmed payment', from: 'run', proof: 'odd'},
  {grade: 'better', title: 'Nothing is logged', text: 'Support cannot see which payments failed.', todo: 'Log the cart and the status', from: 'idea'},
  {grade: 'change', title: 'A lost answer costs money', text: 'The next attempt can charge the card a second time.', todo: 'Send an idempotency key', from: 'run', proof: 'lost'},
  {grade: 'change', title: 'A second server breaks the lock', text: 'Two clicks can charge the card twice.', todo: 'Share the lock and the data before a second server starts', from: 'run', proof: 'two-servers'},
])

questions(null, {}, [
  {icon: 'envelope-simple', question: 'There are two payments in Stripe, but one order in the shop. The server was not restarted. What happened?', hint: 'Look at the two pages with failures', answer: ['The first answer of Stripe was lost', 'With two servers there would be two orders as well.']},
  {icon: 'shield-check', question: 'Would a shared lock for both servers be enough to prevent the double charge?', hint: 'Look at the second step of a payment', answer: ['No, the orders must be shared too', 'The second request finds the finished order only when both servers see the same list.']},
  {icon: 'timer', question: 'Each request to Stripe fails after ten seconds, and an impatient buyer clicks three times at once. How long does the last click wait?', hint: 'The clicks run one after another', answer: ['Half a minute', 'The requests run one after another, and each one waits ten seconds.']},
])

chapter('Reading the code', {
  icon: 'code', art: 'art/reading.svg',
  text: 'Five short pieces of code contain all rules of the module.',
  goals: [['magnifying-glass', 'Read the main method line by line'], ['warning', 'Name the lines that must keep their order'], ['test-tube', 'Find the tests for the main rules']],
  ask: ['Three requests of one cart arrive at once. How do you expect the code to make them wait?', 'lock-code'],
})

walkthrough('One method contains the main change', {id: 'code', from: ['run'], proof: 'tests'}, {
  file: 'src/OrderService.js', lines: ['3-20'],
  notes: [
    [10, 'The second request waits here', 'It goes on when the first one has finished.'],
    [[11, 12], 'It looks for a finished order', 'If there is one, it is returned and the card is not charged.'],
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
    [1, 'The limit for an answer, in seconds', 'The limit goes with the request, which keeps the cart locked until it ends.'],
    [13, 'A request that fails becomes "no answer"', 'After this line nobody can tell a lost answer from a request that never arrived.', 'problem'],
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
  {grade: 'change', title: 'No test for an unknown cart', text: 'No test notices that the server stops.', todo: 'Add the test together with the repair', from: 'run', proof: 'unknown'},
])

questions(null, {}, [
  {icon: 'link', question: 'A colleague shortens `then(work, work)` to `then(work)`. What breaks?', hint: 'Look at the code of the lock', answer: ['A click that waits behind a failed one', 'A waiting request would fail with the error of the request before it.']},
  {icon: 'arrows-down-up', question: 'The check for a finished order is moved out of the lock, above it. Do two clicks still make one payment?', hint: 'Look at the code of the main method', answer: ['No, the card is charged twice', 'Both clicks look for the order before the first one has saved it.']},
  {icon: 'test-tube', question: 'Which test shows why the copy must be taken before the charge?', hint: 'Look at the names of the tests', answer: ['The test with the sold-out book', 'It expects that a sold-out book is never charged.']},
])

chapter('Practice', {
  icon: 'list-checks', art: 'art/practice.svg',
  text: 'Now you start the shop, repeat a failure and make a first change.',
  goals: [['terminal-window', 'Start the shop and its tests'], ['pencil-simple', 'Make a small change and check it'], ['list-numbers', 'Say what should be repaired first']],
  ask: ['You want to see the change work. What do you expect to run first?', 'commands'],
})

page('Run the tests first, then the shop', {id: 'commands', role: 'local', from: ['run', 'read'], proof: ['tests', 'one-test']},
  [6, 2, example({title: 'All tests', lang: 'bash', text: 'node --test', proof: 'tests'})],
  [6, 2, example({title: 'Only the test with two clicks', lang: 'bash', text: 'node --test --test-name-pattern=clicks', proof: 'one-test'})],
  [12, 1, note('info', 'The shop uses a fake Stripe that always answers and lists no payments. The test with two clicks counts one charge and one order.')],
  [3, 3, tile({icon: 'play', tone: 'none', title: 'Start the shop', text: 'Run `npm start` and open the address from the first line of `server.js`.'})],
  [3, 3, tile({icon: 'bug', tone: 'none', title: 'First breakpoint', text: 'Set it in `pay`, on the line that calls `setAside`, and press the button twice.'})],
  [3, 3, tile({icon: 'repeat', tone: 'none', title: 'Repeat the payment', text: 'A paid cart stays paid. Restart the shop to pay once more.'})],
  [3, 3, tile({icon: 'prohibit', tone: 'none', title: 'Refuse the card', text: 'In `server.js`, let `post` return `{status: 402}`. Then restart the shop.'})])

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

page('A change in one place needs a look at another', {id: 'checklist', role: 'change', from: ['read']},
  [12, 5, table(['Change', 'What to edit', 'What else is affected', 'Which test shows it'], [
    [['textbox', 'A new field in the answer'], '`routes.js`', '`OrderCard.js` draws it, and `save` must keep it in the order', 'None yet: the tests check only the number of the order'],
    [['warning-circle', 'A new error'], 'A new class and its status in `routes.js`', 'Add a message in `index.html`: it shows none for an error', '`a refused card` is a model for the new test'],
    [['arrow-u-up-left', 'Free the copy after a refused card'], 'In `pay`, increase `Stock.copies` and remove the cart from `Stock.held`', 'After any 503 the cart must keep its copy: the card may be charged', 'No test yet. `the book waits for a second attempt` covers the 503'],
    [['database', 'A real database', 'none'], '`memory.js`, and `OrderService`, which calls it without `await`', 'The lists in `Stock` and `CartLock` stay in memory', '`two clicks charge the card once`'],
  ], [20, 26, 29, 25])],
  [12, 1, note('info', 'Before a new step in `pay`, decide whether it may run twice: a second attempt starts from the beginning.')])

priorities(null, {id: 'priorities', from: ['run', 'idea'], proof: ['odd', 'lost', 'unknown', 'refused', 'two-servers']}, {rows: [
  ['The amount is sent in dollars', 'Real payments are refused or wrong', 'Convert it to cents', 'read in the code', 'bad'],
  ['The answer of Stripe is lost', 'The buyer may pay twice', 'Send an idempotency key', 'confirmed by running', 'bad'],
  ['Errors of Stripe count as paid', 'Orders are saved without a payment', 'Accept only a real payment', 'confirmed by running', 'bad'],
  ['An unknown cart stops the server', 'The shop is closed for everybody', 'Answer 404', 'confirmed by running', 'bad'],
  ['Errors are not shown', 'The buyer does not know what to do', 'Show a message for each status', 'confirmed by running'],
  ['Data is kept in memory', 'A restart deletes all orders', 'Add a database', 'read in the code'],
  ['Copies are never released', 'The last copy cannot be sold', 'Release unpaid copies later', 'suggestion'],
]})

// One page to keep at hand. It only repeats what other pages say.
sheet(null, {id: 'sheet', from: ['read']}, {
  start: [['test-tube', 'All tests', '`node --test`'], ['cursor-click', 'Only the test with two clicks', '`node --test --test-name-pattern=clicks`']],
  fails: [['copy', 'I was charged twice', 'Ask the buyer how many books they wanted, then refund the extra payment'], ['cursor-click', 'The button "Pay" does nothing', 'Tell the buyer the reason. After a 503, first check whether the card was charged'],
    ['receipt', 'My order has disappeared', 'Refund the payment if the book was not sent'], ['books', 'The book is sold out, but copies are on the shelf', 'Explain it to the buyer. The repair needs new code', 'b']],
})

questions(null, {}, [
  {icon: 'list-numbers', question: 'You have one hour before the first real sale. What do you repair first?', hint: 'Look at the first row of the priorities', answer: ['The amount that is sent to Stripe', 'It is wrong in every real payment. The other problems appear only in some cases.']},
  {icon: 'database', question: 'The orders are now in a database, the lock is still in memory. May a second server start?', hint: 'Look at the table of changes', answer: ['Not yet', 'Two clicks on two servers can still run at the same moment.']},
  {icon: 'chat-circle-text', question: 'Explain this pull request in two sentences. What do you say?', hint: 'Think of the lock and of the order of the steps', answer: ['A paid cart is not charged again, and the book comes before the money', 'Requests of a cart wait for each other, and the copy comes before the charge. The page shows the book.']},
])
}
