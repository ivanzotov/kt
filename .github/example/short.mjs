// The short version for the reviewer of the pull request: its own first page and questions, the rest is taken from pages.mjs.
export default ({cover, essentials, questions, reuse}) => {

cover({title: 'One payment per cart', art: 'art/cover.svg'})

essentials(null, {from: ['read']}, {
  purpose: 'Two quick clicks on "Pay" charged the card twice. After this change the second click gets the order of the first one.',
  flow: 'The cart is locked and one copy of the book is set aside. Only then is the card charged.',
  start: 'Read `pay` in `OrderService`. This method sets the new order of the steps.',
  sure: 'The second click waits. After the order from the first click is saved, both clicks receive it.',
  breaks: 'The lock is kept in the memory of one server. With two servers, or when the answer of Stripe is lost, a double charge is still possible.',
  before: 'Decide whether the shop will ever run on more than one server.',
})

// Who talks to whom, and the buyer of the example.
reuse('map')
reuse('meet')
// One run: the same two clicks before and after the change.
reuse('run-1')
reuse('run-2')
reuse('change')
reuse('look')
reuse('screen')
// The two ideas behind it.
reuse('idea-lock')
reuse('idea-book')
// Where it is in the code.
reuse('tree')
reuse('code')
// What can still go wrong, and where nobody is told.
reuse('failure')
reuse('silent')
// Start it and change it.
reuse('commands')
reuse('checklist')
reuse('sheet')

questions(null, {}, [
  {icon: 'arrows-down-up', question: 'Someone moves the call to Stripe above the call to the stock. What can go wrong?', hint: 'Look at the code of the method', answer: ['A buyer pays for a sold-out book', 'The card is charged before anybody checks that a copy is left.']},
  {icon: 'cloud-slash', question: 'Stripe did not answer, and the buyer tries again. Is a second copy taken from the stock?', hint: 'Look at the code of `Stock`', answer: ['No, the cart keeps its copy', '`setAside` returns at once when the cart already holds a copy.']},
  {icon: 'copy', question: 'The shop needs a second server next month. Is this pull request enough?', hint: 'Look at the page with two servers', answer: ['No, the servers must share data first', 'Each server has its own lock, orders and stock, so two clicks can charge the card twice.']},
])
}
