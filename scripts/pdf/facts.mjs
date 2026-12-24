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
  const source = {facts: {}, proofs: {}, files: [], commit: '', asOf: '', read: () => null, text: () => null, has: () => false, checkExample() {}, checkName() {}, checkText() {}, words: new Set(), scope: [], numbers: new Set(), front: null, changed: null}
  try {
    source.commit = git(repo, 'rev-parse', 'HEAD')
  } catch {
    problem('repo', `project.json: repo "${project.repo}" is not a folder of a git repository`)
    return source
  }

  // ---- a clean copy of the commit
  const {copy, files, texts: byFile} = cleanCopy(repo, source.commit, path.join(work, 'out/code'))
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
      const strict = body.replace(/^\s*…\s*$/gm, '').replace(/,(\s*[}\]])/g, '$1')
      try { JSON.parse(strict) } catch (e) { say('example', `the JSON is broken: ${e.message}`) }
      for (const [, k] of body.matchAll(/"([^"]+)"\s*:/g)) {
        const camel = k.replace(/_([a-z])/g, (_, c) => c.toUpperCase())
        if (!known(k) && !known(camel)) tell('the field', k, say)
      }
    }
    if (lang === 'sql') for (const w of body.replace(/'[^']*'|:\w+/g, ' ').match(IDENT) ?? []) if (w.length > 2 && !SQL.has(w.toLowerCase()) && !known(w)) tell('the name', w, say)
  }
  return source
}

/** The command prove <name> [--in folder] -- <command>: runs it and writes down what happened. */
export function prove({work, project, name, folder, command}) {
  const where = path.resolve(folder ?? repoFolder(work, project))
  if (!/^[a-z][\w-]*$/.test(name ?? '') || !command) throw new Error(`${skill.name}.mjs prove <name> [--in <folder>] -- <command>`)
  const commit = git(where, 'rev-parse', 'HEAD')
  const started = new Date()
  let exit = 0, output = ''
  try { output = execSync(command + ' 2>&1', {cwd: where, encoding: 'utf8', shell: '/bin/bash', maxBuffer: 1 << 28}) } catch (e) { exit = e.status ?? 1; output = String(e.stdout ?? e.message) }
  const run = {command, exit, commit, changed: git(where, 'status', '--porcelain').split('\n').filter(Boolean), at: started.toISOString(), seconds: Math.round((Date.now() - started) / 1000), output: output.replace(/\x1b\[[0-9;]*m/g, '').slice(-20000)}
  fs.mkdirSync(path.join(work, 'proofs'), {recursive: true})
  fs.writeFileSync(path.join(work, 'proofs', name + '.json'), JSON.stringify(run, null, 1))
  return run
}
