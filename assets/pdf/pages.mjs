// SAMPLE: a made-up book shop. It shows one page of every kind. Replace all of it.
import {appendix, ask, bars, chapter, code, cover, endpoint, judge, key, list, map, matrix, note, notes, page, panel, sequence, stat, steps, table, tile} from './kit.mjs'

cover({title: 'How an order is paid', text: 'For a developer who has never seen the payment code of the book shop.', small: 'Sample book shop. Code as of 31 January 2026, commit `1a2b3c4`', art: 'art/shop.svg'})

chapter(1, 'What the module is for', {
  icon: 'compass', art: 'art/shop.svg',
  text: 'Anna buys a novel. The module takes her money exactly once and keeps the order.',
  goals: [['chat-circle-text', 'Explain the module to a colleague in two minutes'], ['map-trifold', 'Show who talks to whom'], ['folder-open', 'Open the right file first']],
})

page('Only one service talks to Stripe', {kind: 'map', from: ['read']},
  [12, 5, map([
    {id: 'anna', at: [0, 0], icon: 'user', title: 'Anna', text: 'picks a book'},
    {id: 'web', at: [0, 2], icon: 'browser', tone: 'c', title: 'Shop website', text: 'cart and checkout'},
    {id: 'pay', at: [5, 2], icon: 'credit-card', tone: 'a', title: 'Payments', text: 'our module', main: true},
    {id: 'stripe', at: [9, 2], icon: 'logo:Stripe', title: 'Stripe', text: 'charges the card'},
    {id: 'db', at: [5, 4], icon: 'logo:PostgreSQL', title: 'PostgreSQL', text: 'orders, payments'},
    {id: 'stock', at: [5, 0], icon: 'books', tone: 'b', title: 'Stock', text: 'sets books aside'},
    {id: 'mail', at: [9, 4], icon: 'envelope', tone: 'd', title: 'Letters', text: 'sends the receipt'},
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

page('Six words that mean exactly one thing', {kind: 'tiles', from: ['read']},
  [4, 3, tile({icon: 'shopping-cart', title: 'Cart', text: 'Books Anna picked but has not paid for. Table `carts`'})],
  [4, 3, tile({icon: 'receipt', title: 'Order', text: 'A paid cart. It never changes again. Table `orders`'})],
  [4, 3, tile({icon: 'credit-card', tone: 'b', title: 'Payment', text: 'One attempt to charge a card. An order may have several. Table `payments`'})],
  [4, 3, tile({icon: 'lock', tone: 'c', title: 'Cart lock', text: 'Makes a second click wait until the first one is done'})],
  [4, 3, tile({icon: 'books', tone: 'b', title: 'Set aside', text: 'The book is kept for Anna for 15 minutes, nobody else can buy it'})],
  [4, 3, tile({icon: 'arrow-u-up-left', tone: 'd', title: 'Refund', text: 'Money goes back to the card. Today a person does it by hand'})])

page('The module is small: start with three files', {kind: 'numbers', from: ['run']},
  [4, 2, stat('files', '14', 'files of working code')],
  [4, 2, stat('check-square', '61', 'tests, all green', 'good')],
  [4, 2, stat('database', '3', 'tables', 'b')],
  [12, 4, bars('Where the 900 lines are', [
    ['lock', '`OrderService`: the main path', 320, 'a', '320 lines'],
    ['credit-card', '`StripeClient`: requests to Stripe', 240, 'b', '240 lines'],
    ['arrow-u-up-left', '`RefundService`: money back', 130, 'd', '130 lines'],
    ['files', 'The other 11 files', 210, 'none', '210 lines'],
  ])])

page('A second click used to cost Anna a second payment', {kind: 'compare', from: ['doc']},
  [6, 5, panel({icon: 'x-circle', tone: 'bad', title: 'Before'}, list([
    ['cursor-click', {title: 'Every click paid', text: 'Two clicks on the button charged the card twice.'}],
    ['books', {title: 'The book could be gone', text: 'Stock was checked after the payment.'}],
    ['phone', {title: 'Support found out first', text: 'People called and asked for their money back.'}],
  ], {tone: 'bad', even: true}))],
  [6, 5, panel({icon: 'check-circle', tone: 'good', title: 'Now'}, list([
    ['lock', {title: 'The cart is locked', text: 'The second click waits and gets the same order.'}],
    ['bookmark-simple', {title: 'The book is set aside first', text: 'Payment starts only when the book is there.'}],
    ['bell-ringing', {title: 'The log shows every failure', text: 'A failed payment is visible within a minute.'}],
  ], {tone: 'good', even: true}))],
  [12, 1, note('chat-circle-text', '**In two minutes:** lock the cart, set the book aside, charge the card, save the order. In this order.')])

page('Three questions to check yourself', {kind: 'questions'},
  [12, 2, ask('1.1', 'credit-card', 'A colleague wants to keep card numbers in our database to pay faster. What do you say?', 'Look at the map of the module', '[Answer](#answers)')],
  [12, 2, ask('1.2', 'cursor-click', 'Anna pressed the button twice and sees one order. Is it a mistake?', 'Think about the cart lock', '[Answer](#answers)')],
  [12, 2, ask('1.3', 'clock', 'Anna went for a tea and came back in 20 minutes. Is the book still hers?', 'Look at the six words', '[Answer](#answers)')])

chapter(2, 'How it works and breaks', {
  icon: 'gear-six', art: 'art/code.svg',
  text: 'We follow one payment through the code, and then see what happens when Stripe is silent.',
  goals: [['path', 'Follow a payment from the click to the database'], ['warning-circle', 'Predict what a failure does'], ['code', 'Name the line that protects from paying twice']],
})

page('The order is saved only after Stripe says yes', {kind: 'sequence', from: ['read']},
  [8, 6, sequence(8, 6, [['web', 'Website', 'browser', 'c'], ['pay', 'Payments', 'credit-card', 'a'], ['db', 'PostgreSQL', 'logo:PostgreSQL'], ['stripe', 'Stripe', 'logo:Stripe']], [
    ['web', 'pay', 'pay the cart', '', 'c'],
    ['pay', 'db', 'lock the cart', '', 'a'],
    ['pay', 'db', 'set the book aside', '', 'a'],
    ['pay', 'stripe', 'charge', '', 'a'],
    ['stripe', 'pay', 'paid', 'back', 'good'],
    ['pay', 'db', 'save the order', '', 'a'],
    ['pay', 'web', 'order 1042', 'back', 'c'],
  ])],
  [4, 3, tile({icon: 'lock', title: 'One at a time', text: 'The lock is held until the order is saved, so a second click has to wait'})],
  [4, 3, tile({icon: 'warning-circle', tone: 'warn', title: 'The slow part', text: 'Stripe answers in about a second. All this time the cart stays locked'})])

page('Paying takes one request', {kind: 'endpoint', id: 'pay', from: ['run']},
  [12, 1, endpoint('POST', '/orders', 'The button "Pay" in the cart')],
  [6, 2, code({file: 'Request', lang: 'json', link: false, text: '{\n  "cart": 77\n}'})],
  [6, 5, panel({icon: 'warning-circle', tone: 'warn', title: 'What can go wrong'}, list([
    ['receipt', {title: '409 Already paid', text: 'The cart has an order. Show it, do not pay again.'}, 'warn'],
    ['books', {title: '410 The book is gone', text: 'Somebody bought the last copy.'}, 'bad'],
    ['credit-card', {title: '402 The card was refused', text: 'The book stays set aside, Anna can try another card.'}, 'warn'],
    ['plugs', {title: '503 Stripe is silent', text: 'Nothing was charged. The same button works again.'}, 'bad'],
  ], {even: true}))],
  [6, 3, code({file: 'Answer 201', lang: 'json', link: false, text: '{\n  "order": 1042,\n  "book": "The Long Road",\n  "paid": true\n}'})])

page('Who changes which table', {kind: 'matrix', from: ['read']},
  [12, 5, matrix(['Action', 'carts', 'payments', 'orders', 'Stripe', 'Letter'], [
    [['shopping-cart', 'Add a book', 'c'], 'write', '', '', '', ''],
    [['credit-card', 'Pay', 'a'], 'write', 'write', 'write', 'call', 'write'],
    [['arrow-clockwise', 'Pay again', 'a'], 'read', 'read', 'read', '', ''],
    [['arrow-u-up-left', 'Refund', 'd'], '', 'write', 'read', 'call', 'write'],
    [['clock', 'Release books at night', 'b'], 'write', 'read', '', '', ''],
  ], {write: ['pencil-simple', 'accent'], read: ['eye', 'none'], call: ['paper-plane-tilt', 'warn']})],
  [12, 1, key({write: ['pencil-simple', 'accent', 'writes'], read: ['eye', 'none', 'only reads'], call: ['paper-plane-tilt', 'warn', 'calls another system']})])

page('Lock, look, and only then charge', {kind: 'code', from: ['read']},
  [8, 4, code({file: 'OrderService.java', lang: 'java', from: 31, marks: {33: 1, 35: 2, 36: 2, 38: 3, 39: 4, 40: 4}, text: `
@Transactional
public Order pay(UUID cartId, Card card) {
    Cart cart = carts.lockById(cartId);

    Optional<Order> paid = orders.findByCart(cart.id());
    if (paid.isPresent()) return paid.get();

    stock.setAside(cart.book());
    Payment payment = stripe.charge(card, cart.total());
    return orders.save(cart, payment);
}`})],
  [4, 4, notes([
    ['The second click waits here', 'It continues when the first one is saved.'],
    ['Then it finds the order', 'And leaves without paying.'],
    ['First the book', 'No book, no payment.'],
    ['Then the money', 'A failure here keeps the book for Anna.'],
  ])],
  [6, 2, tile({icon: 'warning', tone: 'warn', wide: true, title: 'Easy to break', text: 'Move line 33 below line 35, and two clicks pay twice again'})],
  [6, 2, tile({icon: 'flask', tone: 'good', wide: true, title: 'The test to open first', text: '`paysOnce` clicks twice at the same moment and expects one payment'})])

page('Stripe is silent, and Anna sees an error', {kind: 'failure', from: ['run']},
  [12, 3, steps([
    {icon: 'cursor-click', tone: 'accent', when: '14:00:00', title: 'Anna pays', text: 'The cart is locked and the book is set aside.'},
    {icon: 'plugs', tone: 'bad', when: '14:00:10', title: 'No answer', text: 'After ten seconds the module stops waiting.'},
    {icon: 'warning-circle', tone: 'warn', when: '14:00:10', title: 'An error', text: 'Anna sees "Try again". No order is saved.'},
    {icon: 'check-circle', tone: 'good', when: '14:01:00', title: 'Second try', text: 'The same button works, the book is still hers.'},
  ])],
  [4, 3, tile({icon: 'question', tone: 'none', title: 'Why it happens', text: 'Stripe is another system and may be slow. Waiting longer would lock the cart'})],
  [4, 3, tile({icon: 'fire', tone: 'bad', title: 'What it threatens', text: 'If the charge went through after all, Anna paid and has no order'})],
  [4, 3, tile({icon: 'wrench', tone: 'good', title: 'What to do', text: 'Find the payment in Stripe by the cart number and save the order by hand'})])

page('From a complaint to the cause', {kind: 'table', from: ['run']},
  [12, 6, table(['What people say', 'Where to look', 'Likely cause', 'What to do'], [
    [['credit-card', 'I paid, but there is no order', 'bad'], '`payments` without an order', 'Stripe answered too late', 'Save the order by hand'],
    [['copy', 'I was charged twice', 'bad'], 'Two rows in `payments`', 'Two different carts', 'Refund one of them'],
    [['books', 'My book disappeared', 'warn'], '`carts`, time of the last change', '15 minutes have passed', 'Add the book again'],
    [['envelope', 'No receipt', 'warn'], 'The log of letters', 'A mistake in the address', 'Send it again'],
    [['hourglass-medium', 'The button does nothing', 'warn'], 'Locks in `carts`', 'The first click is still waiting', 'Wait ten seconds'],
  ], [31, 26, 23, 20])])

page('Paying is safe, refunds are not', {kind: 'judge'},
  [4, 3, judge('good', 'A second click is safe', 'The lock and the check stand first.', 'Keep the order of the steps', 'run')],
  [4, 3, judge('good', 'One door to Stripe', 'Only `StripeClient` knows its address.', 'Send new requests through it', 'read')],
  [4, 3, judge('better', 'The lock is long', 'The cart waits together with Stripe.', 'Save the attempt first, then charge', 'idea')],
  [4, 3, judge('better', 'Two names for one thing', 'The website calls an order a purchase.', 'Agree on one word', 'doc')],
  [4, 3, judge('change', 'Late answers get lost', 'Anna paid, and the shop does not know.', 'Compare with Stripe every night', 'plan')],
  [4, 3, judge('change', 'Refunds by hand', 'It is easy to forget one.', 'Give support a button', 'plan')])

page('Three questions about failures', {kind: 'questions'},
  [12, 2, ask('2.1', 'list-numbers', 'What happens if the book is set aside after the payment?', 'Read lines 38 and 39 again', '[Answer](#answers)')],
  [12, 2, ask('2.2', 'plugs', 'Stripe was silent for ten seconds. Can you be sure that Anna was not charged?', 'Look at what the failure threatens', '[Answer](#answers)')],
  [12, 2, ask('2.3', 'magnifying-glass', 'A buyer paid and has no order. Which table do you open first?', 'Look at the table of complaints', '[Answer](#answers)')])

appendix()
page('Answers', {kind: 'answers', id: 'answers'},
  [6, 6, panel({icon: 'compass', title: 'Chapter 1'}, list([
    ['credit-card', {title: '1.1 No card numbers', text: 'Only Stripe keeps them. We would have to protect them ourselves.'}],
    ['cursor-click', {title: '1.2 It is not a mistake', text: 'The second click waited for the lock and got the same order.'}],
    ['clock', {title: '1.3 Not any more', text: 'A book is set aside for 15 minutes. If nobody bought it, Anna can add it again.'}],
  ], {even: true}))],
  [6, 6, panel({icon: 'gear-six', title: 'Chapter 2'}, list([
    ['list-numbers', {title: '2.1 Anna may pay for nothing', text: 'Somebody else can buy the last copy while Stripe charges the card.'}],
    ['plugs', {title: '2.2 No', text: 'We only know that there was no answer. Look for the payment in Stripe.'}],
    ['magnifying-glass', {title: '2.3 `payments`', text: 'A row without an order means that the answer came too late.'}],
  ], {even: true}))])
