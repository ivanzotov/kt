// Four weak spots of the shop, tried out: risks.mjs <shop> lost | unknown | refused | odd
import path from 'node:path'
import {spawn} from 'node:child_process'
import {pathToFileURL} from 'node:url'
const shop = path.resolve(process.argv[2]), what = process.argv[3]
if (what !== 'unknown') {
  const load = (f) => import(pathToFileURL(path.join(shop, 'src', f)))
  const [{carts, orders}, {OrderService}, {routes}, {Stock}, {StripeClient}] = await Promise.all(['memory.js', 'OrderService.js', 'routes.js', 'Stock.js', 'StripeClient.js'].map(load))
  let charged = 0
  // lost: Stripe charges the card, but its first answer never arrives. refused: Stripe refuses the card. odd: Stripe answers with an error of its own.
  const post = async () => { if (what === 'refused') return {status: 402}; if (what === 'odd') return {status: 500}; charged++; if (charged === 1) throw new Error('the answer is lost'); return {id: `ch_${charged}`} }
  const table = orders(), service = new OrderService({carts: carts([{id: 77, book: {title: 'Night Train', author: 'Ida Holm'}, total: 18.5}]), orders: table, stock: new Stock([['Night Train', 3]]), stripe: new StripeClient({post})})
  const pay = () => routes(service)['POST /orders']({cart: 77, card: 'card'})
  if (what === 'refused') {
    // What server.js sends and what web/index.html does with it.
    const answer = await pay(), sent = new Response(JSON.stringify(answer.body), {status: answer.status})
    const seen = await sent.json().then(() => 'an order card', (error) => `nothing, the script of the page stops: ${error.message}`)
    console.log(`the card is refused: status ${answer.status}, the buyer sees ${seen}`)
    process.exit()
  }
  if (what === 'odd') {
    const answer = await pay()
    console.log(`Stripe answers 500: status ${answer.status}, paid: ${answer.body.paid}, payment number: ${table.all[0].payment}`)
    process.exit()
  }
  const answers = [(await pay()).status, (await pay()).status]
  console.log(`the first answer is lost: statuses ${answers.join(' and ')}, the card is charged ${charged} times, ${table.all.length} order`)
} else {
  // A cart that does not exist, sent to the running server.
  const server = spawn('node', ['server.js'], {cwd: shop, env: {...process.env, PORT: 4893}, stdio: 'ignore'})
  const end = new Promise((done) => server.on('exit', done))
  await new Promise((r) => setTimeout(r, 700))
  const got = await fetch('http://127.0.0.1:4893/orders', {method: 'POST', body: JSON.stringify({cart: 5, card: 'card'})}).then((r) => `status ${r.status}`, () => 'no answer')
  const stopped = await Promise.race([end, new Promise((r) => setTimeout(() => r(null), 1500))])
  console.log(`an unknown cart: ${got}, the server ${stopped === null ? 'keeps running' : `stops with code ${stopped}`}`)
  server.kill()
}
