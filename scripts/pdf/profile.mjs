// What makes this engine the knowledge transfer: its command, its sample, its pages and its checks.
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {checkFacts, facts} from './truth.mjs'
import {checkNewcomer, handOver, newcomer} from './newcomer.mjs'
import {EXPECTED, ROLES, SIDES, checkComplete, checkReasons, checkShort} from './complete.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))

export default {
  name: 'kt',
  entry: path.join(HERE, 'kt.mjs'),
  template: path.join(HERE, '../../assets/pdf'),
  expected: EXPECTED,
  checkComplete,
  checkShort,
  steps: [
    ['Make the files run', ['folder', 'settings', 'repo', 'colors', 'theme', 'import', 'content', 'order']],
    ['Make it true', ['name', 'claim', 'counted', 'proof', 'fact', 'example', 'lines', 'file', 'link', 'secret', 'stack', 'logo', 'origin', 'screen']],
    ['Forget nothing', ['chapters', 'story', 'ready', 'tree', 'coverage', 'short', 'art', 'unfinished', 'terms']],
    ['Use the blocks as they are meant', ['count', 'size', 'options', 'block', 'tone', 'parts', 'icon', 'color', 'html', 'notes', 'map', 'access', 'contrast', 'logic']],
    ['Make the text read well', ['wording', 'style', 'example', 'typography', 'language', 'text']],
    ['Make every page fit', ['layout']],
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
  settings: ['noPage'],
  reasons: ['noPage'],
  pageOptions: ['role', 'result'],
  page: ({role, result}, {problem, title}) => {
    if (role !== undefined && !Object.hasOwn(ROLES, role)) problem('options', `page "${title}": there is no role "${role}". Roles: ${Object.entries(ROLES).map(([k, v]) => `${k} (${v})`).join('; ')}`)
    const sides = result === undefined ? undefined : [].concat(result)
    if (sides && (role !== 'run' || !sides.length || sides.some((x) => !SIDES.includes(x)))) problem('options', `page "${title}": result is ${SIDES.map((x) => `'${x}'`).join(', ')} or both in a list, and only a page with role: 'run' has it`)
    return {record: {role, result: sides}}
  },
  // The steps of one run show one kind of thing after another.
  series: (page) => page.role === 'run' && 'run',
  // The run and the ideas come before the tree, and they show the code they are about.
  early: (page) => ['run', 'idea'].includes(page.role),
  commands: {facts, newcomer},
  checkPages: (all) => { checkReasons(all); checkFacts(all); checkNewcomer(all) },
  handOver,
  artifact: 'Knowledge transfer',
}
