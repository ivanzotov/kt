// The illustrations: every object in every scene with 1 to 4 parts and in every layout of a topic. No name may be hidden or too small,
// no two things may stand in one place, no object may be covered. Planted mistakes prove that the check sees them.
//   node .github/scripts/test_art.mjs
import fs from 'node:fs'

const file = new URL('../../scripts/pdf/art.mjs', import.meta.url), art = await import(file), source = fs.readFileSync(file, 'utf8')
const {CHAPTER_SCENES, CODE_SCENES, OBJECTS, draw, drawObject, drawTopicArt, inspect, objectFor} = art
const all = Object.keys(OBJECTS), scenes = [...new Set(['cover', ...CHAPTER_SCENES, ...CODE_SCENES])]
let drawings = 0, faults = 0, planted = 0
const wrong = (text) => { if (++faults <= 25) console.log(`WRONG: ${text}`) }
const look = (where, ...call) => { drawings++; try { for (const f of inspect(...call)) wrong(`${where}: ${f.kind}. ${f.text}`) } catch (e) { wrong(`${where}: ${e.stack}`) } }

// Names as authors give them, short and long, with and without a place to go on in the next line.
const NAMES = [
  ['Токены', 'Authentication', 'Хранилище данных', 'Orders'],
  ['UserFederationProvider', 'Идентификация пользователей', 'AuthenticationFlow', 'Подтверждение платежей'],
  ['Маршрутизация запросов', 'payment_intent_created', 'Internationalization', 'SubscriptionManager'],
]
all.forEach((object, i) => {
  for (const turned of [false, true]) if (/NaN|undefined/.test(drawObject(object, 'abcd'[i % 4], turned))) wrong(`${object} alone has a broken line`)
  for (const [s, scene] of scenes.entries()) for (const n of [1, 2, 3, 4]) {
    const names = NAMES[(i + s) % NAMES.length], parts = names.slice(0, n).map((name, k) => ({name, object: all[(i + k * 7) % all.length]})), more = (i + n) % 3 ? {} : {object: all[(i + 11) % all.length]}
    look(`${scene} with ${parts.map((p) => p.object).join(', ')}${more.object ? ` about ${more.object}` : ''}`, scene, parts, more)
  }
  // Each object takes each of the three places.
  for (const layout of [0, 1, 2, 3]) for (const place of [0, 1, 2]) { const three = [7, 23, 41].map((k) => all[(i + k) % all.length]); three[place] = object; look(`topic ${layout} with ${three.join(', ')}`, three, layout) }
})
// The bulky ones and the wide ones together.
const hard = ['chain', 'conveyor', 'safe', 'cabinet', 'building', 'container', 'storefront', 'truck', 'server', 'person'].filter((x) => all.includes(x))
for (const a of hard) for (const b of hard) for (const c of hard) if (a !== b && b !== c && a !== c) for (const layout of [0, 1, 2, 3]) look(`topic ${layout} with ${a}, ${b}, ${c}`, [a, b, c], layout)
hard.forEach((_, i) => { for (const scene of scenes) { const parts = [0, 1, 2, 3].map((k) => ({name: NAMES[1][k], object: hard[(i + k * 3) % hard.length]})); look(`${scene} with ${parts.map((p) => p.object).join(', ')}`, scene, parts) } })

// What is drawn is only what was asked for.
const one = [{name: 'Realm', object: 'building'}], texts = (svg) => [...svg.matchAll(/<text[^>]*>([^<]*)</g)].map((m) => m[1])
for (const scene of ['cover', 'run', 'blocks', 'ideas', 'files']) {
  const names = ['Alpha', 'Beta', 'Gamma', 'Delta']
  for (const n of [1, 2, 3, 4]) { const got = texts(draw(scene, names.slice(0, n).map((name) => ({name})))).sort().join(' '), want = names.slice(0, n).sort().join(' '); if (got !== want) wrong(`${scene} with ${n} parts shows the names ${got}, not ${want}`) }
}
for (const scene of scenes) if (/NaN|undefined/.test(draw(scene, one))) wrong(`${scene} has a broken line`)
if (/NaN|undefined/.test(drawTopicArt(['chain', 'safe', 'truck'], 5))) wrong('a topic has a broken line')

// The object that a name gets.
for (const [name, object] of Object.entries({
  Producers: 'mailbox', Consumers: 'visitor', Taxes: 'coins', Offsets: 'flag', Topics: 'queue', Migrations: 'truck', Scheduler: 'clock', Payments: 'till', Invoices: 'receipt', LoadBalancer: 'switch', 'API Gateway': 'gate', 'Sign-in': 'door', Metrics: 'monitor',
  Схема: 'document', Маршрутизация: 'switch', Клиент: 'visitor', 'Политики доступа': 'shield', Токены: 'ticket', Вход: 'door', Хранилище: 'database', Счета: 'receipt', Налоги: 'coins', Планировщик: 'clock', Миграции: 'truck', Склад: 'shelf', Фильтры: 'funnel', Магазин: 'storefront',
})) if (objectFor(name) !== object) wrong(`${name} gets the object ${objectFor(name)}, not ${object}`)

/** A copy of the kit with one mistake in it must complain in the right way. */
async function plant(what, kind, from, to, ...call) {
  planted++
  if (source.split(from).length !== 2) return wrong(`the planted case "${what}" does not find its place in art.mjs any more`)
  const copy = await import(`data:text/javascript;charset=utf-8,${encodeURIComponent(source.replace(from, () => to))}`)
  if (!copy.inspect(...call).some((f) => f.kind === kind)) wrong(`the planted case "${what}" is not noticed`)
}
const three = ['Payments', 'Orders', 'Stock'].map((name) => ({name}))
await plant('a safe before a name', 'hidden', `s.put('person', 'g', 28, 282, [156, 100, 122])`, `s.put('safe', 'g', 60, 170, [120, 90, 122])`, 'cover', three)
await plant('names in tiny letters', 'small', 'const px = Math.max(least, Math.min(', 'const px = .5 * Math.max(least, Math.min(', 'cover', three)
await plant('two objects in one place', 'cut', `s.put('person', 'g', 28, 282,`, `s.put('person', 'g', W - 150, 296,`, 'cover', three)
await plant('a server before the others', 'covered', `s.put('visitor', 'g', 34, 212, [70, 66, 122], {most: 1.2})`, `s.put('server', 'g', 330, 200, [160, 120, 240], {most: 3})`, ['chain', 'conveyor', 'safe'], 1)
planted++; if (!inspect('cover', [...three, {name: 'x'.repeat(90)}]).some((f) => f.kind === 'shortened')) wrong('a name that is cut off is not noticed')

console.log(faults ? `${faults} faults in ${drawings} drawings.` : `Good: ${drawings} drawings with ${all.length} objects in ${scenes.length} scenes and 4 layouts, ${planted} planted mistakes noticed.`)
process.exitCode = faults ? 1 : 0
