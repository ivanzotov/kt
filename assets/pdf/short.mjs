// SAMPLE: the short version. The fifth of the pages that gives most of the understanding. Replace all of it.
// reuse('id') takes a page of pages.mjs as it is. Everything else is made with the same blocks as there.
export default ({cover, essentials, questions, reuse}) => {

cover({title: 'How an order is paid', text: 'For a developer who needs the main thing in ten minutes.', art: 'art/shop.svg'})

essentials('Paying in six sentences', {from: ['read']}, [
  {icon: 'compass', title: 'What it is for', text: 'Anna pays for her cart exactly once, and the shop keeps the order.'},
  {icon: 'path', title: 'How it goes', text: 'Lock the cart, set the book aside, charge the card, save the order.'},
  {icon: 'folder-open', title: 'Where to start', text: 'Open `OrderService` and read `pay`. The rest hangs on it.'},
  {icon: 'shield-check', tone: 'good', title: 'What holds', text: 'A second click waits for the first one and gets the same order.'},
  {icon: 'warning', tone: 'bad', title: 'What breaks', text: 'If Stripe answers too late, Anna paid and has no order.'},
  {icon: 'wrench', tone: 'warn', title: 'What to know first', text: 'Money goes back only by hand, and it is easy to forget that.'},
])

reuse('map')
reuse('words')
reuse('stack')
reuse('path')
reuse('code')
reuse('failure')
reuse('complaints')

questions('Three questions about the main thing', {}, [
  {icon: 'cursor-click', question: 'Anna pressed the button twice. How many times does she pay?', hint: 'Look at the first page', answer: ['Once', 'The second click waits for the lock and gets the same order.']},
  {icon: 'folder-open', question: 'You have ten minutes with the code. What do you open?', hint: 'Look at the first page', answer: ['`OrderService`', 'The whole payment is in its function `pay`.']},
  {icon: 'magnifying-glass', question: 'A buyer paid and has no order. Where do you look?', hint: 'Look at the complaints', answer: ['In `payments`', 'A row without an order means that the answer came too late.']},
])
}
