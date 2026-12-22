import assert from 'node:assert/strict'
import test from 'node:test'
import {Letters} from '../src/Letters.js'
import {OrderService} from '../src/OrderService.js'
import {routes} from '../src/routes.js'
import {KEEP_MINUTES, Stock} from '../src/Stock.js'
import {StripeClient} from '../src/StripeClient.js'

function shop(http, copies = 1) {
  const locks = new Map(), orders = [], charged = []
  const carts = {
    async lockById(id) {
      while (locks.has(id)) await locks.get(id).free
      const lock = {}
      lock.free = new Promise((open) => { lock.open = open })
      locks.set(id, lock)
      return {id, book: 'The Long Road', total: 12}
    },
    unlock(id) { const lock = locks.get(id); locks.delete(id); lock.open() },
  }
  const stock = new Stock([['The Long Road', copies]])
  const stripe = new StripeClient({post: async (path, body) => { const answer = await http(path, body); if (!answer.status) charged.push(body); return answer }})
  const table = {findByCart: async (cart) => orders.find((o) => o.cart === cart), save: async (cart, payment) => { const o = {id: 1041 + orders.length + 1, cart: cart.id, book: cart.book, paymentId: payment.id}; orders.push(o); return o }}
  const service = new OrderService({carts, stock, stripe, orders: table, payments: {save: async () => {}}})
  return {service, orders, charged, stock, post: routes(service)['POST /orders']}
}
const yes = async () => ({id: 'ch_1'})

test('paysOnce', async () => {
  const {service, charged} = shop(yes)
  const [a, b] = await Promise.all([service.pay(77, 'card'), service.pay(77, 'card')])
  assert.equal(a.id, b.id)
  assert.equal(charged.length, 1)
})
test('silentStripe keeps the book and saves no order', async () => {
  let silent = true
  const {post, orders, stock} = shop(async () => { if (silent) throw new Error('timeout'); return {id: 'ch_2'} })
  assert.equal((await post({cart: 77, card: 'card'})).status, 503)
  assert.equal(orders.length, 0)
  assert.ok(stock.kept.has(77))
  silent = false
  assert.equal((await post({cart: 77, card: 'card'})).status, 201)
})
test('a refused card', async () => assert.equal((await shop(async () => ({status: 402})).post({cart: 77})).status, 402))
test('no copies left', async () => assert.equal((await shop(yes, 0).post({cart: 77})).status, 410))
test('old books are released', async () => {
  const {service, stock} = shop(yes)
  await service.pay(77, 'card')
  stock.releaseOld(Date.now() + KEEP_MINUTES * 60_000 + 1)
  assert.equal(stock.copies.get('The Long Road'), 1)
})
test('a lost letter is written down', async () => {
  const log = []
  await new Letters(async () => { throw new Error('no such address') }, log).send('anna@example.com', 'paid')
  assert.equal(log.length, 1)
})
