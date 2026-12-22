import {ArrowsClockwise, Browser, CheckCircle, Code, Lock, Question, Stack, Warning, Wrench} from '@phosphor-icons/react'
import {siPostgresql, siStripe} from 'simple-icons'
import type {Part, Scene} from './types'

// SAMPLE: a made-up book shop. It shows every kind of scene once. Replace all of it.

export const parts: Part[] = [
  {title: 'Idea', from: 1},
  {title: 'Code', from: 4},
  {title: 'Assessment', from: 6},
]

export const scenes: Scene[] = [
  {
    title: 'Five seconds of Anna',
    sub: 'What this video is about',
    view: {
      kind: 'cards',
      cols: 3,
      items: [
        {at: 'the idea', icon: Stack, title: 'The idea', text: 'Who does what, without code', tone: 'accent'},
        {at: 'the code', icon: Code, title: 'The code', text: 'One request, one method', tone: 'accent'},
        {at: 'something breaks', icon: Warning, title: 'A failure', text: 'What Anna sees, and what we keep', tone: 'warn'},
      ],
    },
  },
  {
    title: 'Stripe takes the money, we keep the order',
    sub: 'Who takes part',
    view: {
      kind: 'map',
      cols: 3,
      rows: 2,
      nodes: [
        {id: 'web', col: 1, row: 1, at: 'browser', icon: Browser, title: 'Browser', text: 'Anna picks a book'},
        {id: 'svc', col: 2, row: 1, at: 'our shop', icon: Stack, title: 'Our shop', text: 'Knows the rules', tone: 'service'},
        {id: 'pay', col: 3, row: 1, at: 'Stripe', logo: siStripe, title: 'Stripe', text: 'Charges the card'},
        {id: 'db', col: 2, row: 2, at: 'PostgreSQL', logo: siPostgresql, title: 'PostgreSQL', text: 'Our orders'},
      ],
      edges: [
        {from: 'web', to: 'svc', at: 'sends', label: 'order'},
        {from: 'svc', to: 'pay', at: 'charge it', label: 'charge'},
        {from: 'pay', to: 'svc', at: 'the money is', label: 'paid', dashed: true},
        {from: 'svc', to: 'db', at: 'PostgreSQL', label: 'save'},
      ],
    },
  },
  {
    title: 'The order is accepted before it is paid',
    sub: 'The same path in time',
    view: {
      kind: 'sequence',
      actors: [
        {title: 'Browser', icon: Browser},
        {title: 'Our shop', icon: Stack, tone: 'service'},
        {title: 'Stripe', logo: siStripe},
      ],
      messages: [
        {from: 0, to: 1, at: 'browser calls', text: 'buy this book'},
        {from: 1, to: 2, at: 'asks for', text: 'charge the card'},
        {from: 1, to: 0, at: 'answers', text: 'accepted', reply: true, tone: 'warn'},
        {from: 2, to: 1, at: 'confirmed', text: 'payment confirmed', reply: true},
        {from: 0, to: 1, at: 'asks again', text: 'is it paid?'},
        {from: 1, to: 0, at: 'order is paid', text: 'paid', reply: true, tone: 'ok'},
      ],
    },
  },
  {
    title: 'One field in, two fields out',
    sub: 'The request',
    view: {
      kind: 'request',
      method: 'POST',
      path: '/orders',
      does: 'Buys one book',
      body: {at: 'one field', json: '{\n  "book": "The Long Road"\n}'},
      answers: [{at: 'The answer', status: '201 Created', json: '{\n  "order": 1042,\n  "paid": false\n}', tone: 'ok'}],
    },
  },
  {
    title: 'Lock, look, and only then charge',
    sub: 'OrderService.pay',
    view: {
      kind: 'code',
      file: 'OrderService.java',
      lang: 'java',
      adapted: 'made-up sample',
      code: `@Transactional
public Order pay(UUID cartId, Card card) {
    Cart cart = carts.lockById(cartId);

    Optional<Order> existing = orders.findByCart(cart.id());
    if (existing.isPresent()) {
        return existing.get();
    }

    stock.setAside(cart.book());
    Payment payment = payments.charge(card, cart.total());
    return orders.save(cart, payment);
}`,
      steps: [
        {at: 'lock', lines: [3], title: 'Lock the cart', text: 'A second click waits here'},
        {at: 'already exists', lines: [5, 6, 7, 8], title: 'Look for an order', text: 'A retry returns the same one'},
        {at: 'charge the card', lines: [10, 11, 12], title: 'Charge the card', text: 'Only when there is none', tone: 'ok'},
      ],
    },
  },
  {
    title: 'A failure keeps the book for Anna',
    sub: 'When the payment service is down',
    view: {
      kind: 'cards',
      cols: 2,
      items: [
        {at: 'set aside', icon: Lock, title: 'The book stays set aside', text: 'Nobody else can buy it', tone: 'ok'},
        {at: 'payment fails', icon: Warning, title: 'The payment fails', text: 'Anna sees an error', tone: 'bad'},
        {at: 'presses the button', icon: ArrowsClockwise, title: 'Anna tries again', text: 'The same button, the same cart'},
        {at: 'continues', icon: CheckCircle, title: 'The work continues', text: 'From the step that failed', tone: 'ok'},
      ],
    },
  },
  {
    title: 'Paying again is safe, refunds are not',
    sub: 'Assessment',
    view: {
      kind: 'verdict',
      columns: [
        {title: 'Good', icon: CheckCircle, tone: 'ok', items: [{at: 'Paying again', title: 'Paying again is safe', text: 'The lock and the check come first'}]},
        {title: 'Could be better', icon: Wrench, tone: 'warn', items: [{at: 'checks the stock', title: 'Stock is checked late', text: 'The shop says sorry after the click'}]},
        {title: 'Should change', icon: Warning, tone: 'bad', items: [{at: 'refunds are made', title: 'Refunds are made by hand', text: 'It is easy to forget one'}]},
      ],
    },
  },
  {
    title: 'Check yourself',
    view: {kind: 'question', icon: Question, text: 'Anna pressed the button twice. How many times will she pay?'},
  },
  {
    title: 'Anna pays once',
    sub: 'The answer',
    view: {
      kind: 'question',
      icon: Question,
      text: 'Anna pressed the button twice. How many times will she pay?',
      answer: {at: 'Just once', title: 'Just once', text: 'The second click waited for the lock and found the order.'},
    },
  },
]
