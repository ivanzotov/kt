// Does the document teach? Somebody who has never seen the code reads it and answers questions its author has not seen.
// The command newcomer prepares a folder for each participant, one step after another, and keeps the result in newcomer.json.
// It starts no agent itself, so it works wherever the skill does.
import {createHash} from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import {inspect, print, python} from './engine.mjs'
import {repoFolder} from './facts.mjs'
import {skill} from './skill.mjs'
import {allPages, byAuthor, noPlace} from './truth.mjs'

const FILE = 'newcomer.json', ASKED = 10, LEAST = 6, KINDS = ['find', 'predict', 'run', 'change']
const mark = (s) => createHash('sha1').update(s).digest('hex').slice(0, 12)
const readJson = (file) => { try { return JSON.parse(fs.readFileSync(file, 'utf8')) } catch { return null } }
/** A file somebody else has written: nothing if it is not there, a clear message if it cannot be read. */
const given = (file) => { if (!fs.existsSync(file)) return null; try { return JSON.parse(fs.readFileSync(file, 'utf8')) } catch (e) { throw new Error(`${file} is not JSON: ${e.message}`) } }
const said = (x) => String(typeof x === 'object' && x ? x.answer ?? '' : x ?? '').trim()
/** What a page says, so that a later change is seen. */
export const pageMarks = (pages) => Object.fromEntries(pages.filter((p) => p.id).map((p) => [p.id, mark(JSON.stringify([(p.texts ?? []).map((t) => t.text), (p.data ?? []).filter((d) => ['file', 'example'].includes(d.kind))]))]))

const ONLY = 'Open nothing outside this folder'
const tasks = {
  questions: ({repo, commit, base, scope, name, purpose, first, subject}) => `# Write questions about a system
${subject ? `
The document teaches a technology: ${subject.name}. Where this task says "code", take the saved documentation in \`sources\` and the files that were tried. Ask what a developer has to know who will use it from tomorrow on. That a question could be answered from general knowledge does not matter here.
` : ''}
The system: ${name}.${purpose ? ` ${purpose}` : ''}
The code is in \`${repo}\`${subject ? '' : `, commit \`${commit}\``}${base ? `. It is a change, compare it with \`${base}\`` : ''}. The part that matters: ${scope.map((s) => `\`${s}\``).join(', ')}.

Somebody is writing a document that explains this code. **Do not look for that document, and open nothing outside the code except for this folder.** Your questions show whether the document teaches, so its author must not see them before they are answered.

Read the code. Then ${first > 1 ? `add questions ${first} to ${ASKED + first - 1} to \`questions.json\`, too many of the earlier ones could be guessed` : `write ${ASKED} questions into \`questions.json\` in this folder`}: what a developer has to know in the first week to work here alone.

- Each asks for something the reader has to do: \`find\` (where is it, where to look), \`predict\` (what happens if), \`run\` (how to start or check it), \`change\` (what to touch, what else breaks). Use every kind at least twice.
- Ask about what matters: the usual path, the main failure, the limits, the data, the common change. No trivia, no names to learn by heart.
- A good developer who has never seen this system must not be able to guess the answer. "What happens if the service does not answer?" can be guessed. Ask for what is special here.
- One of the \`predict\` questions is about the decisive step of the system: the same failure just before it or just after it, where a developer must act differently.
- One question asks one thing and is answered in one to three sentences.

\`\`\`json
[{"question": "...", "kind": "predict", "answer": "the whole answer", "one": "what is enough for one point of two", "at": ["File.java:31"]}]
\`\`\`

\`at\` names the lines or functions (\`File.java#method\`) that prove the answer. Check every answer in the code: a wrong key spoils the test.
`,
  control: ({name, purpose}) => `# Answer without knowing the system

The system: ${name}.${purpose ? ` ${purpose}` : ''}

That is all you may know. ${ONLY}: no code, no document, no search. Answer every question in \`questions.md\` as well as an experienced developer can guess. Always give your best guess in one to three sentences, never "I do not know". It shows which questions are too easy.

Write \`answers.json\` into this folder: \`{"1": "...", "2": "..."}\`.
`,
  newcomer: ({name, count, subject}) => `# Learn a system from a document

You are a developer who starts to work on ${name} today. You have never seen the code. ${ONLY}: no code, no search. What you know of similar systems is no answer.

1. Look at all ${count} pictures in \`pages\`, one after another, like a reader. Open \`questions.md\` only after that.
2. Answer every question in one to three sentences, only from the document. You may go back to the pages. If the document does not say it, write "not in the document".
3. ${subject ? `You may know ${subject.name} already. That does not count: an answer needs the number of the page that says it, and without that page it is "not in the document".
4. ` : ''}Say where you stumbled: pages that were hard to understand, words nobody explained, two pages that say different things.

Write \`answers.json\` into this folder: \`{"1": {"answer": "...", "page": 5}, "2": {"answer": "not in the document"}, "stumbled": ["page 7: ..."]}\`.
`,
  grade: () => `# Grade the answers

\`answers.md\` has questions about a system, the key and two answers to each, A and B. You do not know who gave them, and it does not matter. ${ONLY}. The key is right, you do not need the code.

- 2: the answer says what matters in the key. Other words are fine, and so is more than the key has if it does not contradict it.
- 1: the part named as enough for one point, or the right idea with a mistake beside it.
- 0: wrong, too general to act on, or no answer.

Grade every question alone. The letters change their owner from question to question.

Write \`grades.json\` into this folder: \`{"1": {"A": 2, "B": 0, "missing": "what the weaker answer lacks"}, ...}\`.
`,
}

/** The letters of the two answers, mixed by the question itself. */
const lettersOf = (question) => parseInt(mark(question)[0], 16) % 2 ? {newcomer: 'A', control: 'B'} : {newcomer: 'B', control: 'A'}

/** Is every question usable? Returns what is wrong. */
export function checkQuestions(questions, source) {
  if (!Array.isArray(questions)) return ['questions.json must be a list']
  const wrong = questions.flatMap((q, i) => {
    const n = `question ${i + 1}`
    if (!String(q?.question ?? '').trim() || !String(q?.answer ?? '').trim()) return [`${n} has no question or no answer`]
    if (!KINDS.includes(q.kind)) return [`${n}: kind is ${JSON.stringify(q.kind)}, use ${KINDS.join(', ')}`]
    const places = [].concat(q.at ?? [])
    return places.length ? places.map((at) => noPlace(at, source)).filter(Boolean).map((why) => `${n} ${why}`) : [`${n} names no place in the code that proves the answer`]
  })
  if (questions.length < ASKED) wrong.push(`${questions.length} questions, ${ASKED} are needed`)
  for (const k of KINDS) if (questions.filter((q) => q?.kind === k).length < 2) wrong.push(`the kind "${k}" needs at least two questions`)
  return wrong
}

/** Questions the control reader could answer do not count. */
export function countPoints({questions, grades}) {
  const problems = [], rows = questions.map((q, i) => {
    const n = i + 1, g = grades?.[n], letters = lettersOf(q.question), [points, control] = ['newcomer', 'control'].map((who) => g?.[letters[who]])
    if (![points, control].every((x) => [0, 1, 2].includes(x))) problems.push(`question ${n}: give A and B 0, 1 or 2 points`)
    return {n, question: q.question, kind: q.kind, points, control, ...(control === 2 && {guessed: true}), ...(points < 2 && control !== 2 && g?.missing && {missing: String(g.missing)})}
  })
  const left = rows.filter((r) => !r.guessed)
  return {problems, rows, left: left.length, points: left.reduce((n, r) => n + r.points, 0), control: left.reduce((n, r) => n + r.control, 0), most: left.length * 2}
}

/** What a finished test still asks from the author. now: the marks of the pages as they are today. */
export function openAnswers(test, now) {
  if (!test) return [`nobody who does not know the code has read the document. Run: ${skill.name}.mjs newcomer`]
  if ('skipped' in test) return String(test.skipped ?? '').trim().split(/\s+/).length > 2 ? [] : [`${FILE}: skipped needs a reason in a sentence`]
  if (!Array.isArray(test.questions) || test.left < LEAST) return [`${FILE}: only ${test.left ?? 0} questions count, ${LEAST} are needed. Run: ${skill.name}.mjs newcomer`]
  return test.questions.filter((q) => !q.guessed && q.points < 2).flatMap((q) => {
    const what = `${FILE}, question ${q.n} "${String(q.question).slice(0, 60)}"`
    if (q.fixed) return [].concat(q.fixed).flatMap((id) => !(id in now) ? [`${what}: there is no page "${id}"`] : test.pages?.[id] === now[id] ? [`${what}: the page "${id}" is the same as in the test`] : [])
    return String(q.why ?? '').trim().split(/\s+/).length > 2 ? [] : [`${what}: the reader got ${q.points} of 2. Correct a page and write "fixed": "<id of the page>", or say in "why" for what reason the document leaves it out`]
  })
}

/** The command: newcomer [folder] [--skip 'reason'] [--by people] [--again] */
export async function newcomer(rest, {option}) {
  const skip = option('--skip'), by = option('--by') ?? 'ai', again = rest.includes('--again')
  if (again) rest.splice(rest.indexOf('--again'), 1)
  if (!['ai', 'people'].includes(by)) throw new Error('--by is ai or people')
  const work = path.resolve(rest[0] ?? '.'), home = path.join(work, 'out/newcomer'), at = (...x) => path.join(home, ...x), result = path.join(work, FILE), me = `${skill.name}.mjs newcomer`
  const put = (file, text) => { fs.mkdirSync(path.dirname(file), {recursive: true}); fs.writeFileSync(file, text) }
  if (skip !== undefined) {
    const why = openAnswers({skipped: skip}, {})
    if (why.length) throw new Error(why[0])
    put(result, JSON.stringify({skipped: skip, at: new Date().toISOString()}, null, 1))
    console.log('Noted. Say it when you hand the document over: nobody has tried it out')
    return 0
  }
  if (again) { fs.rmSync(home, {recursive: true, force: true}); fs.rmSync(result, {force: true}) }
  const {pages, source, project} = await allPages(work), now = pageMarks(pages), done = readJson(result)
  if (done && !('skipped' in done)) {
    const open = openAnswers(done, now)
    console.log([resultLine(done), ...open, ...(open.length ? [] : ['Nothing is left to do here']), `A new test: ${me} --again`].join('\n'))
    return open.length ? 1 : 0
  }
  const purpose = pages.find((p) => p.pattern === 'essentials')?.texts.find((t) => t.body)?.text ?? ''
  const about = {name: project.title, purpose, repo: repoFolder(work, project), commit: source.commit, base: project.base, scope: project.scope ?? ['.'], subject: project.subject}
  const stop = (lines) => { console.log(lines.join('\n')); return 1 }

  // 1. The questions, from the code alone.
  const questions = given(at('1-questions/questions.json')), wrong = questions ? checkQuestions(questions, source) : []
  if (!questions || wrong.length) {
    if (!questions) put(at('1-questions/task.md'), tasks.questions({...about, first: 1}))
    return stop([...wrong, `Step 1 of 4. ${questions ? 'Let the same agent correct its questions' : 'Give this task to a fresh agent that has not seen the document'}: ${at('1-questions/task.md')}`, 'You have written the document, so do not open its questions.json before the answers are there', `Then: ${me} ${rest[0] ?? '.'}`])
  }
  // An agent knows a public technology without any document, so a control reader would only show that. What counts is whether the document says it.
  const known = !!project.subject, answers = {control: known ? Object.fromEntries(questions.map((_, i) => [i + 1, '(no answer)'])) : given(at('2-control/answers.json')), newcomer: given(at('3-newcomer/answers.json'))}
  if (known && answers.newcomer) for (const [n, a] of Object.entries(answers.newcomer)) if (n !== 'stumbled' && !(Number(a?.page) > 0)) answers.newcomer[n] = {answer: 'not in the document'}
  const lacks = (who) => questions.map((_, i) => i + 1).filter((n) => !said(answers[who]?.[n]))
  const list = questions.map((q, i) => `${i + 1}. ${q.question}`).join('\n') + '\n'

  // 2. Two readers: one with the document, one with nothing.
  if (lacks('control').length || lacks('newcomer').length) {
    const short = (project.versions ?? ['full', 'short']).includes('short'), folder = at('3-newcomer/pages')
    if (!fs.existsSync(folder)) {
      const seen = await inspect(work, 'check', {short, keep: true}), tag = short ? '-short' : ''
      if (seen.problems.length) return stop([...seen.problems.slice(0, 5).map((p) => `[${p.id}] ${p.text}`), 'Correct this first: the reader gets the pages as they are'])
      print(seen.out, tag)
      const drawn = python('look.py', path.join(seen.out, `printed${tag}.pdf`), folder)
      if (!drawn.ok) throw new Error(drawn.text)
      for (const f of fs.readdirSync(folder)) if (!f.startsWith('page-')) fs.rmSync(path.join(folder, f))
      put(at('test.json'), JSON.stringify({version: short ? 'short' : 'full', commit: source.commit, pages: now}))
    }
    if (!known) { put(at('2-control/task.md'), tasks.control(about)); put(at('2-control/questions.md'), list) }
    put(at('3-newcomer/task.md'), tasks.newcomer({...about, count: fs.readdirSync(folder).length})); put(at('3-newcomer/questions.md'), list)
    return stop([known ? 'Step 2 of 4. Give this task to a fresh agent that has not seen your work:' : `Step 2 of 4. Give each task to a fresh agent of its own, both at the same time. Neither may have seen the code, the document or your work:`,
      ...[['control', '2-control'], ['newcomer', '3-newcomer']].filter(([who]) => lacks(who).length).map(([who, f]) => `  ${at(f, 'task.md')}${answers[who] ? `    (no answer yet to ${lacks(who).join(', ')})` : ''}`), `Then: ${me} ${rest[0] ?? '.'}`])
  }

  // 3. The grades, from the key and without names.
  const grades = given(at('4-grade/grades.json')), sum = countPoints({questions, grades})
  if (!grades || sum.problems.length) {
    put(at('4-grade/task.md'), tasks.grade())
    put(at('4-grade/answers.md'), questions.map((q, i) => { const who = lettersOf(q.question), of = Object.fromEntries(Object.entries(who).map(([name, letter]) => [letter, said(answers[name][i + 1])])); return `## ${i + 1}. ${q.question}\n\nKey: ${q.answer}\n${q.one ? `\nEnough for one point: ${q.one}\n` : ''}\nProof: ${[].concat(q.at).join(', ')}\n\nA: ${of.A}\n\nB: ${of.B}\n` }).join('\n'))
    return stop([...(grades ? sum.problems : []), `Step 3 of 4. Give this task to a fresh agent: ${at('4-grade/task.md')}`, `Then: ${me} ${rest[0] ?? '.'}`])
  }
  if (sum.left < LEAST) {
    put(at('1-questions/task.md'), tasks.questions({...about, first: questions.length + 1}).replace(`questions ${questions.length + 1} to ${ASKED + questions.length}`, `${LEAST - sum.left + 2} questions, from number ${questions.length + 1} on,`))
    return stop([`${questions.length - sum.left} of ${questions.length} questions could be answered without the document, so only ${sum.left} count. ${LEAST} are needed`, `Let the author of the questions add new ones: ${at('1-questions/task.md')}`, `Then: ${me} ${rest[0] ?? '.'}    It asks the readers and the grader only for what is missing`])
  }

  // 4. The result, and what follows from it.
  const test = {at: new Date().toISOString(), by, ...(known && {known}), ...given(at('test.json')), asked: questions.length, left: sum.left, points: sum.points, most: sum.most, control: sum.control, stumbled: [].concat(answers.newcomer.stumbled ?? []).map(String), questions: sum.rows}
  put(result, JSON.stringify(test, null, 1))
  console.log(['Step 4 of 4.', resultLine(test), ...test.stumbled.map((x) => `Stumbled: ${x}`), ...openAnswers(test, now), `The answers are in ${at('3-newcomer/answers.json')}, the key in ${at('1-questions/questions.json')}. A page that is corrected now is not tested again`].join('\n'))
  return openAnswers(test, now).length ? 1 : 0
}

const resultLine = (t) => `A newcomer (${t.by === 'people' ? 'a person' : 'an AI agent, not a person'}) who had only the ${t.version} version got ${t.points} of ${t.most} points. ${t.known ? 'This shows that the document has the answers, not that a person understands it: an agent may have known the technology before' : `Without the document it was ${t.control}. ${t.left} of ${t.asked} questions count, the others can be guessed`}`

/** Runs with the strict check. */
export function checkNewcomer({pages, project, work, say, mode, short}) {
  if (mode !== 'build') return
  // Pages are corrected in both versions, so the question is asked once, when all of them are known.
  const versions = project.versions ?? ['full', 'short']
  if (short && versions.length > 1) return
  const test = readJson(path.join(work, FILE))
  const now = pageMarks(pages)
  // A page that only the short version has is not known here: it is no mistake to name it.
  const extra = versions.length > 1 ? Object.fromEntries([].concat(...(test?.questions ?? []).map((q) => q.fixed ?? [])).filter((id) => !(id in now) && shortHas(work, id)).map((id) => [id, 'short'])) : {}
  for (const text of openAnswers(test, {...now, ...extra})) say('newcomer', text)
}
const shortHas = (work, id) => { try { return new RegExp(`id: ['"\`]${id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}['"\`]`).test(fs.readFileSync(path.join(work, 'short.mjs'), 'utf8')) } catch { return false } }

/** What has to be said when the document is handed over: what was checked, by whom, and what was not. */
export function handOver({work, runs}) {
  const test = readJson(path.join(work, FILE)), pages = runs.flatMap((r) => r.pages.filter((p) => !p.reused)), {source} = runs[0]
  const own = byAuthor({work, pages, commit: source.commit}), now = pageMarks(pages), records = [...new Set(pages.flatMap((p) => p.proof ?? []))]
  const read = pages.filter((p) => p.from?.length && !p.from.includes('run')).length
  const later = test?.pages ? Object.keys(now).filter((id) => test.pages[id] !== now[id]) : []
  return ['Say in the hand-over:',
    records.length ? `- Confirmed by running: ${records.join(', ')}. ${read} pages come from reading alone` : '- Nothing was confirmed by running',
    own ? `- ${own} texts were compared with the code only by the author, not by a separate reader` : '- Every text was compared with the code by a separate reader (an AI agent, unless you asked a person)',
    !test || 'skipped' in test ? `- No newcomer has tried the document out: ${test?.skipped ?? 'the test is missing'}` : `- ${resultLine(test)}`,
    ...(later.length ? [`- Changed after the test and not tried out again: ${later.slice(0, 12).join(', ')}${later.length > 12 ? ` and ${later.length - 12} more` : ''}`] : []),
    ...(test?.questions ?? []).filter((q) => q.why).map((q) => `- Not in the document: "${q.question}" (${q.why})`),
    '- Ask which questions the reader could not answer']
}
