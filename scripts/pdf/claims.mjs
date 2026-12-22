// Compares what a page claims about the code with the code: who calls whom, who changes which table, where a weak spot is.
import path from 'node:path'

const quote = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const plain = (s) => String(s).replace(/[`*]/g, '').trim()

/** The text of a function, all its overloads together. Braces and indented languages. */
export function bodyOf(lines, name) {
  const all = lines.join('\n'), found = []
  for (const m of all.matchAll(new RegExp(`(?<![\\w$.])${quote(name)}\\s*(?:<[^>(]*>)?\\(|(?<![\\w$])${quote(name)}\\s*[:=]\\s*(?:async\\s*)?(?:function\\b[^(]*)?\\(`, 'g'))) {
    const start = all.lastIndexOf('\n', m.index) + 1
    let at = m.index + m[0].length - 1, depth = 0
    for (; at < all.length; at++) { if (all[at] === '(') depth++; else if (all[at] === ')' && !--depth) break }
    const after = all.slice(at + 1), line = all.slice(0, m.index).split('\n').length
    if (/^\s*(def|async def)\s/.test(all.slice(start))) {
      const indent = all.slice(start).match(/^ */)[0].length, rest = all.slice(start).split('\n')
      const end = rest.findIndex((l, i) => i && l.trim() && !/^\s*\)/.test(l) && l.match(/^ */)[0].length <= indent)
      found.push({line, text: rest.slice(0, end < 0 ? undefined : end).join('\n')})
      continue
    }
    // Between the parameters and the body only a return type, throws or an arrow may stand.
    const open = after.match(/^[^;{}()=]*(?:=>\s*)?\{/)
    if (!open) continue
    let end = at + open[0].length, level = 0
    for (; end < all.length; end++) { if (all[end] === '{') level++; else if (all[end] === '}' && !--level) break }
    found.push({line, text: all.slice(start, end + 1)})
  }
  return found
}

const JAVA = /^(java|javax|jdk|sun|kotlin|scala)\./
/** The packages of other people that the module imports: {package: a file that imports it}. Java, Kotlin, Scala, JavaScript, TypeScript, Python, Go. */
export function libraries(source) {
  const found = {}, manifests = source.files.filter((f) => /(^|\/)(package\.json|pyproject\.toml|requirements[\w.-]*\.txt|setup\.(py|cfg)|Pipfile)$/.test(f)).map((f) => (source.text(f) ?? '').toLowerCase()).join('\n')
  const add = (name, file) => { found[name] ??= file }
  for (const f of source.scope) {
    const text = source.text(f) ?? ''
    if (/\.(java|kt|kts|scala)$/.test(f)) for (const [, name] of text.matchAll(/^import\s+(?:static\s+)?([a-z][\w]*(?:\.\w+)+)/gm)) {
      const start = name.split('.').slice(0, 3).join('/') + '/'
      if (!JAVA.test(name) && !source.files.some((x) => x.includes('/' + start))) add(name, f)
    }
    if (/\.([mc]?[jt]sx?|vue|svelte)$/.test(f)) for (const [, name] of text.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\(\s*)['"]([^'"\n]+)['"]/g)) {
      const pack = name.split('/').slice(0, name[0] === '@' ? 2 : 1).join('/')
      if (manifests.includes(`"${pack.toLowerCase()}"`)) add(pack, f)
    }
    if (/\.py$/.test(f)) for (const [, name] of text.matchAll(/^\s*(?:from|import)\s+([a-zA-Z_]\w*)/gm))
      if (new RegExp(`(^|[^\\w-])${name.toLowerCase().replace(/_/g, '[_-]')}([^\\w-]|$)`, 'm').test(manifests)) add(name, f)
    if (/\.go$/.test(f)) for (const [, name] of text.matchAll(/^\s*(?:import\s+)?(?:[\w.]+\s+)?"([\w-]+\.[\w.-]+\/[^"]+)"/gm))
      if (!source.files.some((x) => /(^|\/)go\.mod$/.test(x) && name.startsWith((source.text(x) ?? '').match(/^module\s+(\S+)/m)?.[1] ?? '\0'))) add(name, f)
  }
  return found
}

/** Libraries the module imports and the page about the stack does not name. */
export function checkStack({source, project, used, say}) {
  if (!used.stack) return
  const shown = used.stack.flatMap((x) => [].concat(x?.seen ?? [])).map((x) => String(x).replace(/^[^\s>]+ > /, ''))
  const left = Object.keys(project.notInStack ?? {}), needed = new Set(), lost = {}
  for (const [name, file] of Object.entries(libraries(source))) {
    if (shown.some((s) => name.startsWith(s))) continue
    const why = left.find((k) => name === k || name.startsWith(k + '.') || name.startsWith(k + '/'))
    if (why) needed.add(why)
    else (lost[/^\w+(\.\w+){2}/.test(name) && !name.includes('/') ? name.split('.').slice(0, 3).join('.') : name] ??= file)
  }
  for (const [name, file] of Object.entries(lost)) say('stack', `${file.split('/').pop()} imports ${name}, and the stack does not show it. Add it, put "${name}" into seen of the item it belongs to, or explain in notInStack of project.json why the reader does not need it`)
  for (const k of left) if (!needed.has(k)) say('settings', `project.json: notInStack["${k}"] is not needed`)
  const names = used.stack.map((x) => x?.name)
  for (const n of new Set(names.filter((x, i) => names.indexOf(x) !== i))) say('stack', `"${n}" is in the stack twice`)
  if (!used.stack.some((x) => ['standard', 'approach'].includes(x?.kind))) say('stack', 'the stack has only tools and libraries. Name the standards and the approaches too, such as OAuth 2.0, REST, idempotent requests or a row lock')
}

/** Opens every link of the stack. A page that is gone is a mistake, a silent network is only a remark. */
export async function checkLinks(web, say) {
  const remarks = []
  await Promise.all([...web].map(async ([url, name]) => {
    try {
      const {status} = await fetch(url, {redirect: 'follow', signal: AbortSignal.timeout(15000), headers: {'user-agent': 'Mozilla/5.0'}})
      if (status === 404 || status === 410) say('link', `tech "${name}": ${url} answers ${status}, there is no such page`)
      else if (status >= 400) remarks.push(`${url} answers ${status}, open it yourself`)
    } catch (e) {
      if (e.cause?.code === 'ENOTFOUND') say('link', `tech "${name}": there is no site ${new URL(url).host}, or this computer is offline`)
      else remarks.push(`${url} did not answer, open it yourself`)
    }
  }))
  return remarks
}

export function makeClaims({project, source, problem}) {
  const used = new Set()
  const files = (name) => source.files.filter((f) => f === name || f.endsWith('/' + name))
  /** 'File.java', 'File.java#method', 'File.java:31' */
  const place = (ref, what) => {
    const [, file, method, line] = String(ref ?? '').match(/^([^#:]+)(?:#([\w$]+)|:(\d+))?$/) ?? []
    const hits = file ? files(file) : []
    if (hits.length !== 1) { problem('claim', `${what}: ${hits.length ? `${hits.length} files are called ${file}, give more of the path` : `there is no file "${file ?? ref}" in the project`}`); return null }
    const lines = source.read(hits[0])
    if (line && !lines[line - 1]?.trim()) { problem('claim', `${what}: line ${line} of ${file} is empty or does not exist`); return null }
    if (!method) return {file: hits[0], text: lines.join('\n'), line: Number(line) || 1, exact: !!line}
    const bodies = bodyOf(lines, method)
    if (!bodies.length) { problem('claim', `${what}: ${file} has no function ${method} with a body`); return null }
    return {file: hits[0], text: bodies.map((b) => b.text).join('\n'), line: bodies[0].line, exact: true}
  }
  /** An exception with a reason: "from > to" in indirect of project.json. */
  const excused = (from, to) => {
    const key = `${plain(from)} > ${plain(to)}`
    if (!(key in (project.indirect ?? {}))) return false
    used.add(key)
    return true
  }
  const way = (from, to) => `If the code does it in a way a script cannot see, add "${plain(from)} > ${plain(to)}" with the reason to indirect of project.json`

  /** An arrow from one file to another. label may name the called function in code type. */
  const call = ({from, to, fromFile, toFile, label = '', back}) => {
    if (back) return
    const name = label.match(/`([a-zA-Z_$][\w$]*)(?:\(\))?`/)?.[1], what = `the arrow "${plain(from)}" to "${plain(to)}"`
    if (name && !fromFile) return problem('claim', `${what} calls \`${name}\`, so say in which file the caller is. A value or a state goes without code type`)
    const a = fromFile && place(fromFile, what), b = toFile && place(toFile, what)
    if (!a || (toFile && !b)) return
    if (name) {
      const n = quote(name)
      if (!new RegExp(`(\\.|::)${n}\\b|(?<![\\w$])${n}\\s*\\(`).test(a.text) && !excused(from, to)) problem('claim', `${what}: ${path.basename(a.file)} never calls ${name}. ${way(from, to)}`)
      if (b && !new RegExp(`(?<![\\w$])${n}(?![\\w$])`).test(b.text) && !excused(from, to)) problem('claim', `${what}: ${path.basename(b.file)} has no ${name}. ${way(from, to)}`)
      return
    }
    if (!b) return
    const own = path.basename(b.file).replace(/\.[^.]+$/, '')
    const roles = [...b.text.matchAll(/\b(?:implements|extends)\s+([\w$.,\s<>]+)/g)].flatMap((m) => m[1].match(/[A-Z][\w$]*/g) ?? [])
    // An object is usually called like its class: stock for Stock.
    const called = [own, ...roles].flatMap((n) => [n, n[0].toLowerCase() + n.slice(1)])
    if (!called.some((n) => new RegExp(`(?<![\\w$])${quote(n)}(?![\\w$])`).test(a.text)) && !excused(from, to)) problem('claim', `${what}: ${path.basename(a.file)} never mentions ${own}. ${way(from, to)}`)
  }

  // ---- tables

  let tables
  const allTables = () => tables ??= [...new Set(source.files.filter((f) => !/\.(md|txt|lock|svg|html)$/.test(f)).flatMap((f) => [...(source.text(f) ?? '').matchAll(/create\s+table\s+(?:if\s+not\s+exists\s+)?(?:["'`]?\w+["'`]?\.)?["'`]?(\w+)|@Table\(\s*(?:name\s*=\s*)?"(\w+)"|createTable\(\s*['"`](\w+)|__tablename__\s*=\s*['"](\w+)/gi)].map((m) => (m[1] ?? m[2] ?? m[3] ?? m[4]).toLowerCase())))]
  const tableOf = (title) => {
    const name = plain(title).toLowerCase().split('.').pop()
    if (allTables().includes(name)) return name
    const ends = allTables().filter((t) => t.endsWith('_' + name))
    return ends.length === 1 ? ends[0] : null
  }
  /** What a piece of code does to a table: SQL, a query builder, or a repository named after the table. */
  const does = (code, table) => {
    const camel = table.replace(/_(\w)/g, (_, c) => c.toUpperCase()), one = camel.replace(/ies$/, 'y').replace(/s$/, '')
    let name = `(?:${table}|${camel})_?`
    const other = [...code.matchAll(new RegExp(`(\\w+)\\s*=\\s*(?:\\w+\\.)*${name}\\s*[;\\n]`, 'gi'))].map((m) => m[1])
    if (other.length) name = `(?:${name}|${other.join('|')})`
    const target = `[\\s("'\`]*(?:["'\`]?\\w+["'\`]?\\.)*["'\`]?${name}(?![\\w])`
    const through = (verbs) => `(?<![\\w])(?:${camel}|${one})(?:Repository|Repo|Dao|Store|Table|Mapper)?\\.(?:${verbs})\\w*\\(`
    const has = (...all) => all.some((x) => new RegExp(x, 'i').test(code))
    return {
      write: has(`(?:insert\\s*into|insert|update|upsert|merge\\s*into|replace\\s+into)${target}`, through('save|insert|update|upsert|create|add|mark|set|lock')),
      remove: has(`(?:delete\\s*from|delete|truncate(?:\\s+table)?)${target}`, through('delete|remove|destroy')),
      read: has(`(?<!delete\\s*)(?:from|join|using)${target}`, through('find|get|fetch|select|exists|count|list|load|read|lock')),
      named: has(`(?<![\\w])${name}(?![\\w])`),
    }
  }
  /** Every row says in which code its work is done. Its marks must be the same as what that code does. */
  const operations = ({head = [], rows = [], code = []}) => {
    if (code.length !== rows.length) return problem('claim', `operations: ${rows.length} rows need ${rows.length} entries in code, each a place like 'File.java#method' or a list of places. Now ${code.length}`)
    const columns = head.map((title, i) => i ? tableOf(title) : null)
    if (!columns.some(Boolean)) return problem('claim', `operations: no column is a table of the project. Tables: ${allTables().slice(0, 20).join(', ') || 'none found, so make this page of blocks and explain it in ownDesign'}`)
    rows.forEach(([name, ...marks], i) => {
      const row = plain(Array.isArray(name) ? name[1] : name)
      const places = [].concat(code[i]).map((ref) => place(ref, `operations, "${row}"`))
      if (places.includes(null)) return
      const body = places.map((x) => x.text).join('\n')
      marks.forEach((mark, n) => {
        const table = columns[n + 1]
        if (!table) return
        const seen = does(body, table), title = plain(head[n + 1]), real = ['remove', 'write', 'read'].filter((k) => seen[k])
        const wrong = mark === 'read' ? (!seen.read && !seen.named ? 'never touches it' : seen.write || seen.remove ? `does "${real[0]}"` : '')
          : mark === 'write' || mark === 'remove' ? (seen[mark] ? '' : real.length ? `only does "${real.join('", "')}"` : 'never touches it')
          : real.length ? `does "${real[0]}"` : ''
        if (wrong && !excused(row, title)) problem('claim', `operations: "${row}" has ${mark ? `"${mark}"` : 'nothing'} for ${title}, but ${[].concat(code[i]).join(', ')} ${wrong}. Correct the mark or the place. ${way(row, title)}`)
      })
    })
  }

  /** Where a weak spot can be seen: a line, a function or a page on the web. */
  const evidence = (at, what) => {
    if (/^https:\/\/\S+$/.test(String(at))) return
    const x = place(at, what)
    if (x && !x.exact) problem('claim', `${what}: "${at}" is a whole file. Name the function or the line: File.java#method, File.java:31`)
  }
  /** A technology leaves a trace in the code. seen: 'a piece of text' in the module, or 'pom.xml > a piece of text' elsewhere; a list if it has several. */
  const seen = (given, what) => {
    for (const one of [].concat(given ?? [])) {
      const [, file, text] = String(one).match(/^([^\s>]+) > (.+)$/) ?? [null, null, String(one)]
      if (text.trim().length < 4) { problem('claim', `${what}: seen "${text}" is too short to prove anything`); continue }
      if (file) { const x = place(file, what); if (x && !x.text.includes(text)) problem('claim', `${what}: ${file} has no "${text}"`) }
      else if (!source.scope.some((f) => source.text(f)?.includes(text))) problem('claim', `${what}: the module has no "${text}". Name something its code really contains, or another file: 'package.json > ${text}'`)
    }
  }
  const unused = () => Object.keys(project.indirect ?? {}).filter((k) => !used.has(k))
  const isFile = (name) => source.files.some((f) => path.basename(f).replace(/\.[^.]+$/, '') === name)
  return {call, operations, evidence, seen, unused, isFile, fileOf: (name) => source.files.filter((f) => path.basename(f).replace(/\.[^.]+$/, '') === name).map((f) => f)[0]}
}
