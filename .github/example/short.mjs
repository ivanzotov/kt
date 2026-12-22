// A document for the reviewer of one pull request: only the short version, so every page is written here.
export default ({beforeAfter, complaints, cover, essentials, failure, list, map, meet, note, page, panel, questions, screenData, sequence, tile, tree, walkthrough}) => {

cover({title: 'One payment per cart', art: 'art/till.svg'})

essentials(null, {from: ['read']}, {
  purpose: 'Two quick clicks on "Pay" charged the card twice. After this change they charge it once.',
  flow: 'The cart is locked and one copy of the book is set aside. Only then is the card charged.',
  start: 'Read `pay` in `OrderService`. This method sets the new order of the steps.',
  sure: 'The second click waits. If the first payment succeeded, it gets the same order.',
  breaks: 'The lock is kept in the memory of one server. With two servers, or when the answer of Stripe is lost, a double charge is still possible.',
  before: 'Decide whether the shop will ever run on more than one server.',
})

page('What changes for the buyer and for the shop', {id: 'change', from: ['run'], proof: 'before'},
  [6, 5, panel({icon: 'x-circle', tone: 'bad', title: 'Before'}, list([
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

tree(null, {id: 'tree', from: ['read']}, {notes: {src: 'payments and stock', web: 'what the buyer sees'}})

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

walkthrough('One method contains the main change', {id: 'code', from: ['run'], proof: 'tests'}, {
  file: 'src/OrderService.js', lines: ['3-20'],
  notes: [
    [10, 'The second request waits here', 'It goes on when the first one has finished.'],
    [[11, 12], 'It finds the finished order', 'The same order is returned, and the card stays untouched.'],
    [[15, 16], 'The order of these lines matters', 'In the reverse order, a buyer can pay for a sold-out book.'],
  ],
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
  method: 'POST', route: '/orders', when: 'The button "Pay" in the cart',
  screen: 'card', alt: 'The card of a paid order with arrows from the fields of the answer', component: 'web/OrderCard.js',
  links: [
    {field: 'order'},
    {field: 'paid', shows: 'Paid', how: 'The label appears only when `paid` is true.'},
    {field: 'total'},
    {field: 'book.title'},
    {field: 'book.author'},
  ],
})

failure('With two servers the card can be charged twice again', {id: 'failure', from: ['run'], proof: 'two-servers', example: true}, {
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

questions(null, {}, [
  {icon: 'arrows-down-up', question: 'Someone moves the call to Stripe above the call to the stock. What can go wrong?', hint: 'Look at the code of the method', answer: ['A buyer pays for a sold-out book', 'The card is charged before anybody checks that a copy is left.']},
  {icon: 'cloud-slash', question: 'Stripe did not answer, and the buyer tries again. Is a second copy taken from the stock?', hint: 'Look at the steps of the payment', answer: ['No, the cart keeps its copy', '`setAside` returns at once when the cart already holds a copy.']},
  {icon: 'copy', question: 'The shop needs a second server next month. Is this pull request enough?', hint: 'Look at the page with two servers', answer: ['No, the servers must share data first', 'Each server has its own lock, orders and stock, so two clicks can charge the card twice.']},
])
}
