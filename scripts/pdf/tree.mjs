// The files of the module as a tree, for a reader who has not opened the code. Built from the commit, never typed.
const ROWS = 15

const common = (files) => {
  const dirs = files.map((f) => f.split('/').slice(0, -1)), first = dirs[0] ?? []
  let n = 0
  while (n < first.length && dirs.every((d) => d[n] === first[n])) n++
  return first.slice(0, n).join('/')
}

/** source.scope without the tests: the folder all files share, and every folder below it with its own files. */
export function folders(files) {
  const root = common(files), cut = root ? root.length + 1 : 0, all = {'': []}
  for (const f of [...files].sort()) {
    const parts = f.slice(cut).split('/'), name = parts.pop()
    parts.forEach((_, i) => { all[parts.slice(0, i + 1).join('/')] ??= [] })
    all[parts.join('/')].push(name)
  }
  return {root, all: Object.fromEntries(Object.entries(all).sort(([a], [b]) => a.localeCompare(b)))}
}

/** The rows of the tree. start: {file name: tone}, files to read first; named: files the document talks about.
    code: paths of the files whose code the document shows. The files to read first and the ones with code get their room before all others.
    Every folder is shown. If not all files fit, the ones nobody talks about are counted instead. unnamed: files that had to be named and are not. */
export function treeRows({files, start, named, code = new Set()}) {
  const {root, all} = folders(files), stem = (n) => n.replace(/\.[^.]+$/, '')
  const pathOf = (dir, n) => [root, dir, n].filter(Boolean).join('/')
  const rank = (dir, n) => stem(n) in start || code.has(pathOf(dir, n)) ? 2 : named.has(stem(n)) ? 1 : 0
  const byRank = (dir) => (a, b) => rank(dir, b) - rank(dir, a) || a.localeCompare(b)
  const build = (least, most) => Object.entries(all).flatMap(([dir, names]) => {
    const depth = dir ? dir.split('/').length : 0
    // The most important files of a crowded folder stay, in the order of the alphabet.
    const keep = new Set([...names].filter((n) => rank(dir, n) >= least).sort(byRank(dir)).slice(0, Math.max(most, names.filter((n) => rank(dir, n) > 1).length)))
    const shown = names.filter((n) => keep.has(n)), rest = names.length - shown.length
    return [{kind: 'folder', dir, depth, name: dir ? dir.split('/').at(-1) : '', count: names.length},
      ...shown.map((name) => ({kind: 'file', dir, depth: depth + 1, name, tone: start[stem(name)], named: rank(dir, name) > 0})), ...(rest ? [{kind: 'rest', dir, depth: depth + 1, count: rest}] : [])]
  })
  let rows = build(0, Infinity)
  const room = ROWS * 2 - 1, talked = Math.max(...Object.entries(all).map(([dir, names]) => names.filter((n) => rank(dir, n)).length))
  // First the quiet files give way, evenly in every folder, then the ones the document only mentions.
  for (let most = 30; rows.length > room && most >= Math.max(1, talked); most--) rows = build(0, most)
  for (let most = 30; rows.length > room && most >= 0; most--) rows = build(1, most)
  // So many folders that their counts need the room: the count goes into the row of the folder,
  // and the rows that are left show the most important files, first one of every folder, then the second.
  if (rows.length > room) {
    const wanted = Object.entries(all).flatMap(([dir, names]) => names.filter((n) => rank(dir, n)).sort(byRank(dir)).map((name, turn) => ({dir, name, turn, rank: rank(dir, name)})))
      .sort((a, b) => b.rank - a.rank || a.turn - b.turn).slice(0, Math.max(0, room - Object.keys(all).length))
    rows = Object.entries(all).flatMap(([dir, names]) => {
      const depth = dir ? dir.split('/').length : 0, shown = names.filter((n) => wanted.some((w) => w.dir === dir && w.name === n))
      return [{kind: 'folder', dir, depth, name: dir ? dir.split('/').at(-1) : '', count: names.length, more: names.length - shown.length, shown: shown.length},
        ...shown.map((name) => ({kind: 'file', dir, depth: depth + 1, name, tone: start[stem(name)], named: true}))]
    })
  }
  const there = new Set(rows.slice(0, room).filter((r) => r.kind === 'file').map((r) => pathOf(r.dir, r.name)))
  const unnamed = Object.entries(all).flatMap(([dir, names]) => names.filter((n) => rank(dir, n) > 1).map((n) => pathOf(dir, n))).filter((f) => !there.has(f))
  return {root, rows: rows.slice(0, room), unnamed, lost: rows.slice(room).filter((r) => r.kind === 'folder').map((r) => r.dir)}
}

/** A path of at most 30 characters, so that the note beside it has room: whole, or its last folders. */
const ending = (dir) => {
  if (dir.length <= 30) return dir
  const parts = dir.split('/')
  let n = 1
  while (n < parts.length && parts.slice(-n - 1).join('/').length + 2 <= 30) n++
  return '…/' + parts.slice(-n).join('/')
}

/** Two columns. A folder that goes on in the second column is named there again. */
export function columns(rows) {
  if (rows.length <= ROWS) return [rows]
  // Break before a folder near the middle, rather before a big one than inside of it.
  const half = Math.ceil(rows.length / 2)
  const at = rows.map((r, i) => i).filter((i) => rows[i].kind === 'folder' && i <= ROWS && rows.length - i <= ROWS).sort((a, b) => Math.abs(a - half) + rows[a].depth * 4 - Math.abs(b - half) - rows[b].depth * 4)[0]
  if (at) return [rows.slice(0, at), [{...rows[at], name: ending(rows[at].dir)}, ...rows.slice(at + 1)]]
  const cut = Math.max(half, rows.length - ROWS + 1), open = rows.slice(0, cut).findLast((r) => r.kind === 'folder')
  return [rows.slice(0, cut), [{...open, name: ending(open.dir), again: true}, ...rows.slice(cut)]]
}
