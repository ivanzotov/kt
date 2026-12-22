// SAMPLE: the short version. The fifth of the pages that gives most of the understanding. Replace all of it.
// reuse('id') takes a page of pages.mjs as it is. Everything else is made with the same blocks as there.
export default ({cover, essentials, questions, reuse}) => {

cover({title: 'Order payment', art: 'art/shop.svg'})

essentials(null, {from: ['read']}, {
  purpose: 'The module charges the buyer exactly once and saves the order.',
  flow: 'It locks the cart, reserves the book, charges the card and then saves the order.',
  start: 'Open `OrderService` and read the method `pay`. It contains the whole payment.',
  sure: 'A second click waits for the first one and returns the same order.',
  breaks: 'If Stripe answers too late, the buyer has paid but has no order.',
  before: 'Money is returned only manually, so an error in the payment creates work for support.',
})

reuse('map')
reuse('words')
reuse('stack')
reuse('tree')
reuse('path')
reuse('code')
reuse('meet')
reuse('screen')
reuse('failure')
reuse('complaints')

questions(null, {}, [
  {icon: 'cursor-click', question: 'A buyer pressed the button twice. How many times is the card charged?', hint: 'Look at the first page', answer: ['Once', 'The second request waits for the lock and returns the same order.']},
  {icon: 'folder-open', question: 'You have ten minutes to study the code. Which file do you open?', hint: 'Look at the first page', answer: ['`OrderService`', 'The whole payment is in its method `pay`.']},
  {icon: 'magnifying-glass', question: 'A buyer has paid but has no order. Where do you look for the cause?', hint: 'Look at the page with complaints', answer: ['In the table `payments`', 'A row without an order means that the answer came too late.']},
])
}
