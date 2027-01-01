// What the project's code really has. Everything is read from a clean copy of the commit the document describes.
import {execFileSync, execSync} from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import {nearest} from './kit.mjs'
import {skill} from './skill.mjs'

export const git = (folder, ...args) => execFileSync('git', ['-C', folder, ...args], {encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe']}).trim()
export const repoFolder = (work, project) => path.resolve(work, String(project.repo ?? '').replace(/^~(?=\/)/, process.env.HOME ?? ''))

const SQL = new Set('select from where order by group having insert into values update set delete join left right inner outer on and or not null is in like limit offset as distinct count sum min max asc desc interval now between exists case when then else end with union all true false coalesce'.split(' '))
const IDENT = /[A-Za-z_$][\w$]*/g

/** The files of the last commit of a repository, unpacked into a folder of their own. */
function cleanCopy(repo, commit, folder) {
  const copy = path.join(folder, commit.slice(0, 12))
  if (!fs.existsSync(path.join(copy, '.done'))) {
    fs.rmSync(folder, {recursive: true, force: true})
    fs.mkdirSync(copy, {recursive: true})
    const tar = path.join(folder, 'code.tar')
    execFileSync('git', ['-C', repo, 'archive', '--format=tar', '-o', tar, 'HEAD'], {stdio: ['ignore', 'pipe', 'pipe']})
    execFileSync('tar', ['-xf', tar, '-C', copy], {stdio: ['ignore', 'pipe', 'pipe']})
    fs.rmSync(tar)
    fs.writeFileSync(path.join(copy, '.done'), '')
  }
  const walk = (at) => fs.readdirSync(at, {withFileTypes: true}).flatMap((e) => e.isDirectory() ? walk(path.join(at, e.name)) : e.isFile() && e.name !== '.done' ? [path.join(at, e.name)] : [])
  const files = [], texts = {}
  for (const full of walk(copy)) {
    const file = path.relative(copy, full).split(path.sep).join('/')
    files.push(file)
    if (fs.statSync(full).size > 2e6) continue
    const text = fs.readFileSync(full, 'utf8')
    if (!text.includes('\0')) texts[file] = text
  }
  return {copy, files, texts}
}

export function readSource({work, project, problem}) {
  const repo = repoFolder(work, project)
  let head
  const source = {facts: {}, proofs: {}, files: [], commit: '', asOf: '', read: () => null, text: () => null, has: () => false, checkExample() {}, checkName() {}, checkText() {}, words: new Set(), scope: [], numbers: new Set(), front: null, changed: null}
  try {
    skill.keepRepo?.({work, project, repo})
    head = git(repo, 'rev-parse', 'HEAD')
    source.commit = skill.commitOf?.({work, project, repo}) ?? head
  } catch {
    problem('repo', `project.json: repo "${project.repo}" is not a folder of a git repository`)
    return source
  }

  // ---- a clean copy of the commit
  const {copy, files, texts: byFile} = cleanCopy(repo, head, path.join(work, 'out/code'))
  // A skill may know files of the repository that are no code, like the plan it describes.
  const apart = skill.notCode?.({work, project, repo})
  if (apart) for (const f of files.filter(apart)) { files.splice(files.indexOf(f), 1); delete byFile[f] }
  const texts = Object.values(byFile)
  source.files.push(...files)
  for (const part of [...files, ...texts]) for (const w of part.match(IDENT) ?? []) source.words.add(w)
  // The screens may live in a repository of their own.
  if (project.frontend) try {
    const folder = repoFolder(work, {repo: project.frontend}), commit = git(folder, 'rev-parse', 'HEAD'), front = cleanCopy(folder, commit, path.join(work, 'out/front'))
    source.front = {commit, files: front.files, text: (file) => front.texts[file] ?? null}
  } catch { problem('repo', `project.json: frontend "${project.frontend}" is not a folder of a git repository`) }
  // For a change: {file: 'A' added, 'M' changed, 'D' removed}.
  if (project.base) try {
    // The code before the change. A run of it may stand beside a run of the new code.
    source.old = git(repo, 'merge-base', project.base, 'HEAD').trim()
    source.changed = Object.fromEntries(git(repo, 'diff', '--name-status', '--no-renames', `${project.base}...HEAD`).split('\n').filter(Boolean).map((l) => l.split('\t').reverse()))
  } catch { problem('repo', `project.json: base "${project.base}" is not a commit or branch the change started from`) }
  source.has = (part) => texts.some((t) => t.includes(part))
  source.text = (file) => byFile[file] ?? null
  const has = (part) => texts.some((t) => t.includes(part))
  source.read = (file) => source.files.includes(file) ? fs.readFileSync(path.join(copy, file), 'utf8').split('\n') : null

  const date = new Date(git(repo, 'show', '-s', '--format=%cI', 'HEAD'))
  source.asOf = String(project.words.asof ?? '').replace('{date}', new Intl.DateTimeFormat(project.language, {dateStyle: 'long', timeZone: 'UTC'}).format(date)).replace('{commit}', source.commit.slice(0, 8))

  // ---- the module itself
  const inside = (f) => project.scope.some((s) => f === s.replace(/\/$/, '') || f.startsWith(s.replace(/\/$/, '') + '/'))
  source.scope = source.files.filter(inside)
  for (const s of project.scope) if (!source.files.some((f) => f === s.replace(/\/$/, '') || f.startsWith(s.replace(/\/$/, '') + '/'))) problem('settings', `project.json: scope has "${s}", there is no such folder or file in the commit`)
  for (const f of source.scope) for (const n of (source.read(f) ?? []).join('\n').match(/\d[\d_]*(\.\d+)?/g) ?? []) source.numbers.add(n.replace(/_/g, ''))
  if (project.web === undefined) {
    let remote = ''
    try { remote = git(repo, 'remote', 'get-url', 'origin') } catch { /* no remote, no links */ }
    const at = remote.match(/github\.com[:/](.+?)(\.git)?$/)
    if (at) project.web = `https://github.com/${at[1]}/blob`
  }

  // ---- recorded runs
  const folder = path.join(work, 'proofs')
  if (fs.existsSync(folder)) for (const f of fs.readdirSync(folder).filter((x) => x.endsWith('.json'))) source.proofs[f.slice(0, -5)] = JSON.parse(fs.readFileSync(path.join(folder, f), 'utf8'))
  for (const [name, run] of Object.entries(source.proofs)) for (const line of run.changed ?? []) if (inside(line.slice(3))) problem('proof', `the run "${name}" was made with a changed ${line.slice(3)}. Run it on the code of the commit`)

  // What a run printed is as real as the code, where the document is about what was run.
  if (skill.runsAreSource?.(project)) for (const run of Object.values(source.proofs)) if (!failed('', run)) { for (const w of `${run.command}\n${run.output}`.match(IDENT) ?? []) source.words.add(w); for (const n of run.output.match(/\d[\d_]*(\.\d+)?/g) ?? []) source.numbers.add(n) }

  // ---- numbers: a command, or a match in the output of a recorded run
  const format = new Intl.NumberFormat(project.language, {maximumFractionDigits: 1})
  for (const [name, fact] of Object.entries(project.facts ?? {})) {
    let value
    if (typeof fact === 'string') {
      if (/^\s*(echo|printf|:|true)\b/.test(fact)) { problem('counted', `fact "${name}" only prints a number. Give a command that counts it in the code`); continue }
      try { value = execSync(fact, {cwd: copy, encoding: 'utf8', shell: '/bin/bash', stdio: ['ignore', 'pipe', 'pipe'], timeout: 20000}).trim() } catch (e) { problem('counted', `fact "${name}": the command failed: ${String(e.stderr || e.message).trim().split('\n')[0]}`); continue }
    } else {
      const run = source.proofs[fact.proof]
      if (!run) { problem('proof', `fact "${name}": there is no recorded run "${fact.proof}"`); continue }
      if (run.commit !== source.commit) problem('proof', `fact "${name}": the run "${fact.proof}" was made on another commit. Run it again`)
      value = new RegExp(fact.match).exec(run.output)?.[1]
    }
    if (!/^\d+(\.\d+)?$/.test(value ?? '') ) problem('counted', `fact "${name}" gave "${String(value).slice(0, 40)}", not a number`)
    else source.facts[name] = format.format(Number(value))
  }

  // ---- names
  const allowed = new Set(Object.keys(project.notInCode ?? {}))
  const known = (w) => source.words.has(w) || allowed.has(w)
  const list = [...source.words]
  const near = (w) => nearest(w, list.filter((x) => Math.abs(x.length - w.length) < 6 && x[0]?.toLowerCase() === w[0]?.toLowerCase()))
  const tell = (what, w, say) => say('name', `${what} "${w}" is not in the code. Close: ${near(w) || 'nothing'}. If it is right, explain it in notInCode of project.json`)
  /** A name in code type. */
  source.checkName = (name, say) => {
    if (allowed.has(name)) return
    name = name.replace(/^(GET|POST|PUT|PATCH|DELETE) (?=\/)/, '')
    const file = name.match(/^[\w.@-]+(\/[\w.@$-]+)+\.\w+$/)
    if (file) { if (!source.files.some((f) => f.endsWith(name))) say('name', `there is no file ${name} in the project`); return }
    if (/^\/[\w{}:.*/-]*$/.test(name) && name.length > 1) {
      // A route may be put together from the path of the class and the path of the method.
      const clean = name.replace(/\/$/, '')
      const cuts = [...clean.matchAll(/\//g)].map((m) => m.index).filter(Boolean)
      if (!has(clean) && !cuts.some((i) => has(clean.slice(0, i)) && has(clean.slice(i)))) say('name', `the path ${name} is not in the code`)
      return
    }
    if (name.includes('…')) {
      const parts = name.split('…').map((x) => x.match(/[\w$]*/g).filter(Boolean))
      const start = parts[0].at(-1) ?? '', end = parts[1]?.[0] ?? ''
      if (/^[\w$]*…[\w$]*$/.test(name) && !list.some((w) => w.startsWith(start) && w.endsWith(end))) tell('the name', name, say)
      return
    }
    for (const w of name.match(IDENT) ?? []) if (w.length > 2 && !known(w)) tell('the name', w, say)
  }
  /** ClassNames and table_names inside ordinary text. */
  source.checkText = (text, say) => {
    const open = text.replace(/`[^`]*`/g, ' ').replace(/\]\([^)]*\)/g, ' ').replace(/https?:\S+/g, ' ')
    for (const w of open.match(/(?<![\p{L}\w])(?:[A-Z][a-z0-9]+(?:[A-Z][a-z0-9]*)+|[a-z]+[a-z0-9]*(?:_[a-z0-9]+)+|[A-Z]+(?:_[A-Z0-9]+)+)(?![\p{L}\w])/gu) ?? [])
      if (!known(w) && !(w in project.logos)) tell('the name', w, say)
  }
  source.checkExample = (lang, body, say) => {
    if (lang === 'json') {
      // `…` marks what is left out, on a line of its own or inside one: {"order": 1042, …}. In a text it is a letter like any other.
      const strict = body.replace(/"(?:[^"\\]|\\.)*"|:\s*…|…/g, (x) => x[0] === '"' ? x : x[0] === ':' ? ': null' : '').replace(/,(?=\s*,)/g, '').replace(/([{[]\s*),/g, '$1').replace(/,(\s*[}\]])/g, '$1')
      try { JSON.parse(strict) } catch (e) { say('example', `the JSON is broken: ${e.message}`) }
      for (const [, k] of body.matchAll(/"([^"]+)"\s*:/g)) {
        const camel = k.replace(/_([a-z])/g, (_, c) => c.toUpperCase())
        if (!known(k) && !known(camel) && !(k in (project.numbers ?? {}))) tell('the field', k, say)
      }
    }
    if (lang === 'sql') for (const w of body.replace(/'[^']*'|:\w+/g, ' ').match(IDENT) ?? []) if (w.length > 2 && !SQL.has(w.toLowerCase()) && !known(w)) tell('the name', w, say)
  }
  return source
}

const MOST = 20000
const flat = (s) => String(s).replace(/\s+/g, ' ')
/** The expected lines that an output does not have. How they are broken into lines does not matter. */
const lacking = (output, expect) => expect.filter((line) => !flat(output).includes(flat(line).trim()))
const PROVE = () => `${skill.name}.mjs prove <name> [--in <folder>] --expect '<what the output must say>' -- <command>`

/** The command prove: runs a command and writes down what happened, and whether the output says what was expected.
    Without a command it looks for the expected lines in the record that is there. */
export function prove({work, project, name, folder, command, expect = []}) {
  if (!/^[a-z][\w-]*$/.test(name ?? '') || (!command && !expect.length)) throw new Error(PROVE())
  const file = path.join(work, 'proofs', name + '.json')
  for (const line of expect) if (line.replace(/[^\p{L}\d]/gu, '').length < 3) throw new Error(`--expect '${line}' is too short to prove anything. Take words that only a good result prints`)
  if (!command) {
    if (!fs.existsSync(file)) throw new Error(`there is no recorded run "${name}". Record it: ${PROVE()}`)
    const run = JSON.parse(fs.readFileSync(file, 'utf8')), missing = lacking(run.output, expect)
    // A wrong guess must not spoil a good record, so it is only reported.
    if (missing.length) throw new Error(`the record "${name}" does not say "${missing[0]}"${run.cut ? '. It holds only the end of the output, so run the command again with --expect' : ''}. Nothing was changed`)
    run.expect = [...new Set([...run.expect ?? [], ...expect])]
    fs.writeFileSync(file, JSON.stringify(run, null, 1))
    return run
  }
  // The folder of the project itself, named with --in, is no other code.
  if (folder && path.resolve(folder) === path.resolve(repoFolder(work, project))) folder = null
  const where = path.resolve(folder ?? repoFolder(work, project))
  if (!folder) skill.keepRepo?.({work, project, repo: where})
  const commit = (!folder && skill.commitOf?.({work, project, repo: where})) || git(where, 'rev-parse', 'HEAD')
  const started = new Date()
  let exit = 0, output = ''
  try { output = execSync(command + ' 2>&1', {cwd: where, encoding: 'utf8', shell: '/bin/bash', maxBuffer: 1 << 28}) } catch (e) { exit = e.status ?? 1; output = String(e.stdout ?? e.message) }
  output = output.replace(/\x1b\[[0-9;]*m/g, '')
  const missing = lacking(output, expect)
  const run = {command, exit, expect, ...(missing.length && {missing}), commit, changed: git(where, 'status', '--porcelain').split('\n').filter(Boolean), at: started.toISOString(), seconds: Math.round((Date.now() - started) / 1000), ...(output.length > MOST && {cut: true}), output: output.slice(-MOST)}
  fs.mkdirSync(path.dirname(file), {recursive: true})
  fs.writeFileSync(file, JSON.stringify(run, null, 1))
  return run
}

/** Why a record proves nothing, or an empty text. */
export function failed(name, run) {
  if (run.exit !== 0) return `the run "${name}" failed with code ${run.exit}`
  if (run.missing?.length) return `the run "${name}" ended without an error, but its output does not say "${run.missing[0]}"`
  if (!run.expect?.length) return `the run "${name}" does not say what its output had to show. An exit code of 0 is no proof: a server may have answered 404. Add it without a new run: ${skill.name}.mjs prove ${name} --expect '<words of the good result>'`
  return ''
}

/** The values of an example that the records do not have, as the reader sees them. … stands for what is left out.
    A value of JSON is looked for together with its name, everything else line by line. */
export function unrecorded(text, lang, outputs) {
  // Quotes and their escapes differ between a page, a log and JSON inside of JSON.
  const bare = (s) => String(s).replace(/\\+[nrt]/g, ' ').replace(/[\\"'`]/g, '').replace(/\s+/g, ' ').trim()
  const all = outputs.map(bare), quote = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const near = (key, value) => {
    const whole = !/…$/.test(value), pieces = value.split('…').map((x) => x.trim()).filter(Boolean)
    if (!pieces.length) return true
    const middle = pieces.map(quote).join('[\\s\\S]*?')
    const re = new RegExp(`${key === null ? '(?<![\\p{L}\\d_])' : `(?<![\\p{L}\\d_])${quote(key)}\\s*[:=]\\s*${/^…/.test(value) ? '[\\s\\S]*?' : ''}`}${middle}${whole ? '(?![\\p{L}\\d_]|[.,]\\d)' : ''}`, 'u')
    return all.some((x) => re.test(x))
  }
  if (lang === 'json') {
    let body
    try { body = JSON.parse(text.replace(/\[…\]/g, '[]').replace(/\{…\}/g, '{}').replace(/,?\s*…(?=\s*(?:[}\]]|$))/g, '').replace(/^\s*…\s*$/gm, '').replace(/,(\s*[}\]])/g, '$1')) } catch { return [] }
    const lost = []
    const walk = (x, key) => {
      if (Array.isArray(x)) x.forEach((y) => walk(y, null))
      else if (x && typeof x === 'object') Object.entries(x).forEach(([k, y]) => walk(y, k))
      else if (!near(key, bare(x))) lost.push(key === null ? JSON.stringify(x) : `${key}: ${JSON.stringify(x)}`)
    }
    walk(body, null)
    return lost
  }
  return text.split('\n').map(bare).filter((l) => /[\p{L}\d]/u.test(l) && !near(null, l.replace(/^[^\p{L}\d…]+/u, ''))).map((l) => `"${l}"`)
}

/** The names that a recorded answer has beside the ones of the example, if the example does not say that something is left out. */
export function silentlyCut(text, outputs) {
  if (text.includes('…')) return []
  let shown
  try { shown = JSON.parse(text) } catch { return [] }
  if (!shown || typeof shown !== 'object' || Array.isArray(shown)) return []
  const keys = Object.keys(shown), extra = []
  for (const out of outputs) for (let i = out.indexOf('{'); i >= 0; i = out.indexOf('{', i + 1)) {
    let depth = 0, end = i, inside = false
    for (; end < out.length; end++) {
      const c = out[end]
      if (inside) { if (c === '\\') end++; else if (c === '"') inside = false } else if (c === '"') inside = true
      else if (c === '{') depth++
      else if (c === '}' && !--depth) break
    }
    let body
    try { body = JSON.parse(out.slice(i, end + 1)) } catch { continue }
    if (!keys.length || !keys.every((k) => JSON.stringify(body[k]) === JSON.stringify(shown[k]))) continue
    const more = Object.keys(body).filter((k) => !keys.includes(k))
    if (!more.length) return []
    extra.push(more)
  }
  return extra[0] ?? []
}

/** Do these words stand at this place, letter by letter? Spaces and the signs of a comment do not count. Returns what is wrong, or nothing. */
export function notQuoted(text, at, source) {
  const flat = (s) => String(s).replace(/^\s*(\/\/+|\/\*+|\*+\/?|#+|--|<!--|;+|>)\s?/gm, ' ').replace(/\*\/|-->/g, ' ').replace(/\s+/g, ' ').trim()
  const [, file, line] = String(at ?? '').trim().match(/^([^#:]+)(?:#[\w$]+|:(\d+)(?:-\d+)?)?$/) ?? []
  const own = [source, source.front].filter(Boolean).flatMap((s) => s.files.filter((f) => f === file || f.endsWith('/' + file)).map((f) => s.text(f) ?? ''))
  if (!file || !own.length) return `the place "${at ?? ''}" names no file of the project`
  const want = flat(text), near = (t) => line ? t.split('\n').slice(Math.max(0, line - 3), Number(line) + 8).join('\n') : t
  if (!want) return 'the quote is empty'
  if (own.some((t) => flat(near(t)).includes(want))) return ''
  const there = line ? flat(own[0].split('\n').slice(line - 1, Number(line) + 2).join('\n')).slice(0, 160) : ''
  return `the words do not stand ${line ? `at line ${line}` : 'in this file'} letter by letter${there ? `. There stands: "${there}"` : ''}. Copy them exactly, or leave the quote out`
}
/** A quote is one thought of somebody else, not a paragraph. */
export const QUOTE_WORDS = 30
