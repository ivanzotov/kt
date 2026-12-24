// What a script can find in the module without understanding it: endpoints, tables, things that start by themselves, settings, tests.
// The list is a floor, not a ceiling. The document must show every endpoint and table of it, and may show more.
import {skill} from './skill.mjs'

const METHODS = 'GET|POST|PUT|PATCH|DELETE'
const join = (...parts) => ('/' + parts.map((p) => String(p ?? '').replace(/^\/+|\/+$/g, '')).filter(Boolean).join('/')).replace(/\/+/g, '/')
/** {id} and :id are the same place in a route. */
export const sameRoute = (route) => route.replace(/\{[^}]*\}|:[A-Za-z_]\w*|<[^>]*>/g, '{}').replace(/\/+$/, '') || '/'
const lineOf = (text, index) => text.slice(0, index).split('\n').length
// ${api.prefix:/api} is /api, ${api.prefix} is nothing.
const plainPath = (p) => String(p ?? '').replace(/\$\{[^}:]*:([^}]*)\}/g, '$1').replace(/\$\{[^}]*\}/g, '')
// "/{id:" + PATTERN + "}/nodes" is /{id}/nodes: the pieces are put together, and what a constant says is left out.
const first = (args) => {
  const start = args.match(/["'`][^"'`]*["'`](?:\s*\+\s*(?:[\w.]+|["'`][^"'`]*["'`]))*/)?.[0] ?? ''
  return [...start.matchAll(/["'`]([^"'`]*)["'`]/g)].map((m) => m[1]).join('').replace(/(?<!\$)\{(\w+):[^}]*\}/g, '{$1}')
}

/** Endpoints of one file: [{method, route, line}]. */
function endpointsOf(file, text) {
  const found = [], add = (method, route, index) => found.push({method: method.toUpperCase(), route: join(plainPath(route)), bare: join(String(route).replace(/\$\{[^}]*\}/g, '')), line: lineOf(text, index)})
  if (/\.(java|kt|groovy|scala)$/.test(file)) {
    // Spring: the path of the class goes before the path of the method.
    const head = text.match(/@RequestMapping\s*\(([^)]*)\)[\s\S]{0,400}?\b(?:class|interface)\s/)
    const prefix = head ? first(head[1]) : ''
    for (const m of text.matchAll(/@(Get|Post|Put|Patch|Delete)Mapping\b\s*(?:\(([^)]*)\))?/g)) add(m[1], join(prefix, first(m[2] ?? '')), m.index)
    for (const m of text.matchAll(/@RequestMapping\s*\(([^)]*RequestMethod\.(GET|POST|PUT|PATCH|DELETE)[^)]*)\)/g)) add(m[2], join(prefix, first(m[1])), m.index)
    // JAX-RS
    const root = text.match(/@Path\s*\(\s*"([^"]*)"\s*\)[\s\S]{0,300}?\bclass\s/)
    if (root || /@(GET|POST|PUT|PATCH|DELETE)\b/.test(text)) for (const m of text.matchAll(/@(GET|POST|PUT|PATCH|DELETE)\b((?:\s*@\w+(?:\([^)]*\))?)*)/g)) add(m[1], join(root?.[1], m[2].match(/@Path\s*\(\s*"([^"]*)"/)?.[1]), m.index)
  }
  if (/\.([mc]?[jt]sx?)$/.test(file)) {
    // NestJS
    const controller = text.match(/@Controller\s*\(\s*(?:['"`]([^'"`]*)['"`])?/)
    if (controller) for (const m of text.matchAll(/@(Get|Post|Put|Patch|Delete)\s*\(\s*(?:['"`]([^'"`]*)['"`])?/g)) add(m[1], join(controller[1], m[2]), m.index)
    // Express, Fastify, Koa, Hono: app.get('/x', ...), router.post('/x', ...)
    for (const m of text.matchAll(/\b(?:app|router|server|api|route|routes|fastify|\w+Router)\s*\.\s*(get|post|put|patch|delete)\s*\(\s*['"`](\/[^'"`]*)['"`]/g)) add(m[1], m[2], m.index)
    // 'POST /orders': handler
    for (const m of text.matchAll(new RegExp(`['"\`](${METHODS}) (\\/[^'"\`\\s]*)['"\`]\\s*[:,]`, 'g'))) add(m[1], m[2], m.index)
  }
  if (/\.py$/.test(file)) {
    for (const m of text.matchAll(/@\w+\.(get|post|put|patch|delete)\s*\(\s*['"]([^'"]*)['"]/g)) add(m[1], m[2], m.index)
    for (const m of text.matchAll(/@\w+\.route\s*\(\s*['"]([^'"]*)['"]([^)]*)\)/g)) for (const method of m[2].match(new RegExp(METHODS, 'g')) ?? ['GET']) add(method, m[1], m.index)
  }
  if (/\.go$/.test(file)) {
    for (const m of text.matchAll(/\.\s*(GET|POST|PUT|PATCH|DELETE|Get|Post|Put|Patch|Delete)\s*\(\s*"(\/[^"]*)"/g)) add(m[1], m[2], m.index)
    for (const m of text.matchAll(new RegExp(`\\.Handle(?:Func)?\\s*\\(\\s*"(${METHODS}) (\\/[^"]*)"`, 'g'))) add(m[1], m[2], m.index)
  }
  if (/\.rb$/.test(file)) for (const m of text.matchAll(/^\s*(get|post|put|patch|delete)\s+['"](\/?[^'"]*)['"]/gm)) add(m[1], m[2], m.index)
  if (/\.php$/.test(file)) for (const m of text.matchAll(/Route::(get|post|put|patch|delete)\s*\(\s*['"]([^'"]*)['"]/g)) add(m[1], m[2], m.index)
  if (/\.cs$/.test(file)) {
    const prefix = text.match(/\[Route\s*\(\s*"([^"]*)"\s*\)\][\s\S]{0,300}?\bclass\s/)?.[1]
    for (const m of text.matchAll(/\[Http(Get|Post|Put|Patch|Delete)(?:\s*\(\s*"([^"]*)"\s*\))?\]/g)) add(m[1], join(prefix, m[2]), m.index)
  }
  return found
}

const STARTS = [
  [/@(KafkaListener|RabbitListener|SqsListener|JmsListener|EventListener|TransactionalEventListener|StreamListener)\b/g, 'listens'],
  [/@(Scheduled|Schedules)\b/g, 'runs on a schedule'],
  [/@(ActivityInterface|WorkflowInterface)\b/g, 'runs as a workflow'],
  [/\b(?:cron\.schedule|setInterval|schedule\.every|@periodic_task|@shared_task|@celery\.task|@app\.task)\b/g, 'runs in the background'],
  [/\.(?:subscribe|consume|addEventListener)\s*\(\s*['"`][\w.:-]+['"`]|\.on\(\s*['"`](?:message|event)['"`]/g, 'listens'],
]
const SETTINGS = [/@Value\s*\(\s*"\$\{([\w.-]+)/g, /@ConfigurationProperties\s*\(\s*(?:prefix\s*=\s*)?"([\w.-]+)"/g, /process\.env\.([A-Z][A-Z0-9_]+)/g, /process\.env\[['"]([A-Z][A-Z0-9_]+)['"]\]/g, /os\.(?:environ(?:\.get)?|getenv)\s*[\[(]\s*['"]([A-Z][A-Z0-9_]+)['"]/g, /os\.(?:Getenv|LookupEnv)\s*\(\s*"([A-Z][A-Z0-9_]+)"/g, /System\.getenv\s*\(\s*"([A-Z][A-Z0-9_]+)"/g, /ENV\[['"]([A-Z][A-Z0-9_]+)['"]\]/g]
export const TEST = /(^|\/)(tests?|__tests__|spec)\/|[._-](test|spec)\.[a-z]+$|Tests?\.(java|kt|cs)$|_test\.(go|py)$|(^|\/)test_[^/]+\.py$/
const TESTS_IN = /@(?:Test|ParameterizedTest|RepeatedTest)\b|^\s*(?:it|test)\s*\(\s*['"`]|^\s*def test_|^func Test\w+\(|\[(?:Fact|Test|Theory)\]/gm

const DRAWN = /\.(css|scss|sass|less|styl|jsx|tsx|vue|svelte|astro|html?|hbs|ejs|erb|jinja2?|twig|mustache|storyboard|xib)$/i
const DRAWS = {js: /\.innerHTML\b|document\.createElement|customElements\.define/, ts: /\.innerHTML\b|document\.createElement|customElements\.define|@Component\s*\(/, mjs: /\.innerHTML\b|document\.createElement|customElements\.define/, swift: /:\s*View\s*\{/, kt: /@Composable\b/, dart: /extends\s+\w*(?:Widget|State)\b/}
/** A file that decides what the user sees. */
export const isVisual = (file, text) => !TEST.test(file) && (DRAWN.test(file) || !!DRAWS[file.split('.').pop()]?.test(text ?? ''))
const FRONT = /\.([mc]?[jt]sx?|html?|vue|svelte|astro|dart|swift)$/

/** Endpoints whose path stands in the code of a screen: [{...endpoint, seen: [files]}]. */
function usedOnScreen(source, endpoints) {
  const place = source.front ?? source, own = new Set(endpoints.map((e) => e.file))
  const files = place.files.filter((f) => FRONT.test(f) && !TEST.test(f) && (source.front || !own.has(f)))
  if (!files.length || !place.files.some((f) => isVisual(f, place.text(f)))) return []
  const calls = files.flatMap((file) => {
    const text = place.text(file) ?? ''
    return [...text.matchAll(/(["'`])(?:(GET|POST|PUT|PATCH|DELETE) )?(?:https?:\/\/[^/"'`\s]+|\$\{[^}]*\})?(\/(?:\$\{[^}]*\}|[^"'`\s$])*)\1/g)].map((m) => {
      const near = text.slice(Math.max(0, m.index - 40), m.index).match(/\.(get|post|put|patch|delete)\s*(?:<[^>]*>)?\(\s*$/i)?.[1] ?? text.slice(m.index, m.index + 160).match(/^[^;]*?\bmethod:\s*['"`](\w+)/)?.[1]
      return {file, method: (m[2] ?? near)?.toUpperCase(), path: sameRoute(m[3].replace(/\$\{[^}]*\}/g, '{}').replace(/[?#].*/, ''))}
    }).filter((c) => /[a-z]{3}/i.test(c.path))
  })
  return endpoints.flatMap((e) => {
    const routes = [e.route, e.bare].map(sameRoute), twins = endpoints.filter((x) => sameRoute(x.route) === sameRoute(e.route)).length
    const seen = calls.filter((c) => routes.some((r) => r === c.path || r.endsWith(c.path)) && (c.method ? c.method === e.method : twins === 1 || e.method === 'GET')).map((c) => c.file)
    return seen.length ? [{...e, seen: [...new Set(seen)]}] : []
  })
}

/** source: see facts.mjs. Returns what the module has; every list is sorted, so the same commit gives the same survey. */
export function survey(source) {
  const scope = new Set(source.scope), text = (f) => source.text(f) ?? ''
  const code = source.scope.filter((f) => !TEST.test(f))
  const endpoints = code.flatMap((file) => endpointsOf(file, text(file)).map((e) => ({...e, file})))
    .filter((e, i, all) => all.findIndex((x) => x.method === e.method && sameRoute(x.route) === sameRoute(e.route)) === i)
    .sort((a, b) => a.route.localeCompare(b.route) || a.method.localeCompare(b.method))

  // A table belongs to the module when the module creates it, maps it or names it in a query.
  const created = {}
  for (const file of source.files) if (/\.(sql|ddl)$/i.test(file) || scope.has(file)) for (const m of text(file).matchAll(/\bcreate\s+table\s+(?:if\s+not\s+exists\s+)?(?:["`\w]+\.)?["`]?(\w+)["`]?/gi)) created[m[1].toLowerCase()] ??= {file, line: lineOf(text(file), m.index)}
  const mapped = {}
  for (const file of code) for (const m of text(file).matchAll(/@Table\s*\(\s*(?:name\s*=\s*)?"(\w+)"|@Entity\s*\(\s*(?:\{\s*name:\s*)?['"](\w+)['"]|__tablename__\s*=\s*['"](\w+)['"]|\btableName:\s*['"](\w+)['"]|^model\s+(\w+)\s*\{/gm)) mapped[(m[1] ?? m[2] ?? m[3] ?? m[4] ?? m[5]).toLowerCase()] ??= {file, line: lineOf(text(file), m.index)}
  const all = code.map(text).join('\n')
  const named = (name) => new RegExp(`(?<![\\w])${name.toUpperCase()}_?(?![\\w])|\\b(?:from|into|update|join|table)\\s+["\`]?${name}\\b|["'\`]${name}["'\`]`, name === name.toUpperCase() ? 'i' : '').test(all) || new RegExp(`\\b(?:from|into|update|join|table)\\s+["\`]?${name}\\b`, 'i').test(all)
  const tables = Object.entries({...created, ...mapped}).filter(([name, at]) => scope.has(at.file) || name in mapped || named(name))
    .map(([name, at]) => ({name, file: (created[name] ?? at).file, line: (created[name] ?? at).line})).sort((a, b) => a.name.localeCompare(b.name))

  const starts = code.flatMap((file) => STARTS.flatMap(([pattern, what]) => [...text(file).matchAll(pattern)].map((m) => ({what, how: m[0].replace(/\s+/g, ' ').slice(0, 60), file, line: lineOf(text(file), m.index)}))))
  const settings = [...new Set(code.flatMap((file) => SETTINGS.flatMap((p) => [...text(file).matchAll(p)].map((m) => m[1]))))].sort()

  // Tests: inside the module, or named after one of its files.
  const names = new Set(code.map((f) => f.split('/').pop().replace(/\.[^.]+$/, '')))
  const stem = (f) => f.split('/').pop().replace(/\.[^.]+$/, '').replace(/(IntegrationTest|Tests?|IT|Spec)$|[._-](test|spec)$|^test_/i, '')
  const roots = source.scope.length ? [...new Set(source.scope.map((f) => f.split('/').slice(-2, -1)[0]).filter(Boolean))] : []
  const tests = source.files.filter((f) => TEST.test(f) && /\.\w+$/.test(f) && (scope.has(f) || names.has(stem(f)) || roots.some((r) => f.includes(`/${r}/`) && source.scope.some((s) => f.endsWith(s.split('/').slice(-2).join('/').replace(/\.[^.]+$/, '') ))))).sort()
    .map((file) => ({file, count: (text(file).match(TESTS_IN) ?? []).length})).filter((t) => t.count)

  const lines = code.reduce((n, f) => n + (text(f) ? text(f).replace(/\n$/, '').split('\n').length : 0), 0)
  // What the user sees of it. For a change only what the change touches.
  const {changed} = source, touched = (f) => !changed || f in changed
  const visual = (changed ? Object.keys(changed) : code).filter((f) => touched(f) && isVisual(f, source.text(f))).sort()
  const onScreen = usedOnScreen(source, endpoints).filter((e) => touched(e.file))
  return {files: code.length, lines, endpoints, tables, starts, settings, tests, visual, onScreen, changed}
}

/** What the document forgot. shown: the text of all pages. leaveOut: {name: reason} of project.json. */
export function checkSurvey({found, shown, project, say}) {
  const out = project.leaveOut ?? {}, flat = shown.replace(/\s+/g, ' '), same = sameRoute(flat)
  for (const e of found.endpoints) {
    const name = `${e.method} ${e.route}`
    if (name in out) continue
    // A prefix that comes from a setting may be left out.
    const routes = [...new Set([e.route, e.bare])].map((x) => sameRoute(x).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')
    if (!new RegExp(`\\b${e.method}\\s+(?:${routes})(?![\\w/{-])`).test(same)) say('coverage', `the document never shows the endpoint ${name} (${e.file}:${e.line}). Show it as \`${name}\`, or explain in leaveOut of project.json why not`)
  }
  for (const t of found.tables) if (!(t.name in out) && !new RegExp(`(?<![\\w])${t.name}(?![\\w])`, 'i').test(flat)) say('coverage', `the document never names the table ${t.name} (${t.file}:${t.line}). Say what one row of it means, or explain in leaveOut of project.json why not`)
  // An endpoint drawn with another method than the code has.
  for (const [, method, route] of flat.matchAll(new RegExp(`\\b(${METHODS})\\s+(\\/[\\w{}:./*-]*)`, 'g'))) {
    const twins = found.endpoints.filter((e) => [e.route, e.bare].some((x) => sameRoute(x) === sameRoute(route)))
    if (twins.length && !twins.some((e) => e.method === method)) say('claim', `the document shows ${method} ${route}, but the code has ${twins.map((e) => `${e.method} ${e.route}`).join(' and ')} (${twins[0].file}:${twins[0].line})`)
  }
}

/** The survey as a text for the one who writes the document. */
export function surveyText(found, libraries) {
  const list = (title, items, none) => [`${title}: ${items.length || none}`, ...items.map((x) => '  ' + x)]
  return [
    `Files: ${found.files}, lines: ${found.lines}. In a text write {files}, {lines}, {endpoints}, {tables}: the numbers are counted for you.`,
    ...list('Endpoints', found.endpoints.map((e) => `${e.method} ${e.route}   ${e.file}:${e.line}`), 'none found'),
    ...list('Tables', found.tables.map((t) => `${t.name}   ${t.file}:${t.line}`), 'none found'),
    ...list('Starts by itself', found.starts.map((s) => `${s.what}: ${s.how}   ${s.file}:${s.line}`), 'nothing found'),
    ...list(found.changed ? 'Changes what the user sees' : 'Draws what the user sees', found.visual, 'nothing found'),
    ...list('Its answers are used by screens', found.onScreen.map((e) => `${e.method} ${e.route}   ${e.seen.slice(0, 3).join(', ')}`), 'none found. Are the screens in another repository? Set frontend in project.json'),
    ...list('Settings it reads', found.settings, 'none found'),
    ...list('Tests', found.tests.map((t) => `${t.file}   ${t.count} tests`), 'none found'),
    ...list('Libraries it imports', [...new Set(Object.keys(libraries).map((n) => /^\w+(\.\w+){2}/.test(n) && !n.includes('/') ? n.split('.').slice(0, 3).join('.') : n))].sort(), 'none found'),
    '',
    ...(found.visual.length || found.onScreen.length ? [`What the user sees must be shown: record it with ${skill.name}.mjs screen, then use beforeAfter(...) for a changed look and screenData(...) for an answer on a screen.`] : []),
    'The document must show every endpoint and every table, or give the reason in leaveOut of project.json.',
    'A script finds only what is written in a usual way. Read the code as well: what you find and the list does not have belongs in the document too.',
  ].join('\n')
}
