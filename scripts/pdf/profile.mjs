// What makes this engine the knowledge transfer: its command, its sample, its pages and its checks.
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {checkFacts, facts} from './truth.mjs'
import {checkNewcomer, handOver, newcomer} from './newcomer.mjs'
import {checkFollow, follow, followed} from './follow.mjs'
import {BLOCKS, WORDS, cardOf, drawCode, planCode, seriesOf, settle} from './forms.mjs'
import {checkCopied, checkLearn, checkUses, drawLearn, keepLab, keepSource, labCommit, learnWords, newLesson, planLearn, settleLearn} from './learn.mjs'
import {EXPECTED, ROLES, SIDES, checkComplete, checkLong, checkReasons, checkShort, checkTeaching} from './complete.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))

/** A page somebody has written by hand may have a reason to begin without a lead, so this is advice. The cards ask for it. */
const checkLeads = ({pages, advise, plain}) => { const bare = pages.filter((p) => p.kinds && !p.lead && !p.kinds.every((k) => k === 'ask') && p.kind !== 'answers'); if (bare.length) advise(`${bare.length} pages have no lead, the sentences under the title that say who acts, on what, when, from where and to where: ${bare.slice(0, 5).map((p) => `"${plain(p.title)}"`).join(', ')}. Write lead: '...' into the options of the page`) }

export default {
  name: 'kt',
  entry: path.join(HERE, 'kt.mjs'),
  template: path.join(HERE, '../../assets/pdf'),
  expected: EXPECTED,
  checkComplete: (all) => { all.project.subject ? checkLearn(all) : checkComplete(all); checkLong(all) },
  checkShort: (all) => { checkShort(all); if (all.project.subject) checkUses(all) },
  steps: [
    ['Make the files run', ['folder', 'settings', 'repo', 'colors', 'theme', 'import', 'content', 'order']],
    ['Make it true', ['name', 'claim', 'counted', 'proof', 'fact', 'example', 'lines', 'file', 'link', 'secret', 'stack', 'logo', 'origin', 'screen', 'quote']],
    ['Forget nothing', ['chapters', 'story', 'ready', 'tree', 'coverage', 'short', 'art', 'unfinished', 'terms', 'teaching', 'length']],
    ['Use the blocks as they are meant', ['count', 'size', 'options', 'block', 'tone', 'parts', 'icon', 'color', 'html', 'notes', 'map', 'access', 'contrast', 'logic']],
    ['Make the text read well', ['wording', 'style', 'example', 'typography', 'language', 'text']],
    ['Make every page fit', ['layout']],
    ['Let somebody read the pages in their order and name every word that is not explained yet', ['follow']],
    ['Let somebody else compare the texts with the code', ['facts']],
    ['Let somebody else read the texts', ['read']],
    ['Let somebody who does not know the code try the document out', ['newcomer']],
  ],
  start: {
    title: 'The pages are still the sample. Study the module, then replace it.',
    lines: (me, folder) => [
      'Set repo, scope and title in project.json, for a pull request or a branch also base. Until then they are those of the sample',
      `${me} survey ${folder}    lists the endpoints, tables, settings and tests of the module. Read the code as well`,
      'Set the brand colour and the fonts of the project, see references/design.md',
      'Plan the pages: every title says one thought, and the titles in a row tell the whole story',
      `Write five pages, then: ${me} sample ${folder}    Show the sample to the user and wait for the answer`,
    ],
  },
  // Why the document has no page of a role that is not always needed: {limits: 'a reason in words'}.
  // subject: {name, version, home}: the document teaches a technology, see learn.mjs.
  // maxPages: how long the full version may get, a number or 'all'. Without it 100.
  settings: ['noPage', 'subject', 'maxPages'],
  // A technology is read in its documentation and tried in the lab.
  origins: {lab: 'folder-open'},
  reasons: ['noPage'],
  pageOptions: ['role', 'result'],
  page: ({role, result}, {problem, title}) => {
    if (role !== undefined && !Object.hasOwn(ROLES, role)) problem('options', `page "${title}": there is no role "${role}". Roles: ${Object.entries(ROLES).map(([k, v]) => `${k} (${v})`).join('; ')}`)
    const sides = result === undefined ? undefined : [].concat(result)
    if (sides && (role !== 'run' || !sides.length || sides.some((x) => !SIDES.includes(x)))) problem('options', `page "${title}": result is ${SIDES.map((x) => `'${x}'`).join(', ')} or both in a list, and only a page with role: 'run' has it`)
    return {record: {role, result: sides}}
  },
  // The steps of one run show one kind of thing after another, a long table goes on over several pages.
  series: (page) => page.role === 'run' ? 'run' : seriesOf(page),
  // The run and the ideas come before the tree, and they show the code they are about.
  early: (page) => ['run', 'idea'].includes(page.role),
  words: WORDS,
  moreWords: learnWords,
  newFolder: newLesson,
  keepRepo: keepLab,
  commitOf: labCommit,
  runsAreSource: (project) => !!project.subject,
  screens: (project) => !project.subject,
  cards: (all) => (all.project.subject ? planLearn : planCode)(all),
  settleCards: (all) => (all.project.subject ? settleLearn : settle)(all),
  drawCards: (all) => (all.project.subject ? drawLearn : drawCode)(all),
  cardOf,
  cardBlocks: BLOCKS,
  commands: {follow, facts, newcomer, source: keepSource},
  checkPages: (all) => { checkLeads(all); checkReasons(all); checkTeaching(all); checkCopied(all); checkFollow(all); checkFacts(all); checkNewcomer(all) },
  handOver: (all) => { const [first, ...rest] = handOver(all); return [first, ...followed(all.work), ...rest] },
  artifact: 'Knowledge transfer',
}
