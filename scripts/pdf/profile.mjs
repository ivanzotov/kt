// What makes this engine the knowledge transfer: its command, its sample, its pages and its checks.
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {EXPECTED, checkComplete, checkShort} from './complete.mjs'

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
    ['Forget nothing', ['chapters', 'ready', 'tree', 'coverage', 'short', 'art', 'unfinished', 'terms']],
    ['Use the blocks as they are meant', ['count', 'size', 'options', 'block', 'tone', 'parts', 'icon', 'color', 'html', 'notes', 'map', 'access', 'contrast', 'logic']],
    ['Make the text read well', ['wording', 'style', 'example', 'typography', 'language', 'text']],
    ['Make every page fit', ['layout']],
    ['Let somebody else read the texts', ['read']],
  ],
  start: {
    title: 'The pages are still the sample. Study the module, then replace it.',
    lines: (me, folder) => [
      `${me} survey ${folder}    lists the endpoints, tables, settings and tests of the module. Read the code as well`,
      'Set the brand colour and the fonts of the project, see references/design.md',
      'Plan the pages: every title says one thought, and the titles in a row tell the whole story',
      `Write five pages, then: ${me} sample ${folder}    Show the sample to the user and wait for the answer`,
    ],
  },
  handOver: 'Say what was confirmed by running and what was not checked, and ask which questions the reader could not answer',
  artifact: 'Knowledge transfer',
}
