// The only command of the HTML document and the PDF. It lives in the skill and works on a folder that holds nothing but the content.
//
//   node kt.mjs new <folder> --repo <project>   a folder with a sample of every block
//   node kt.mjs new <folder> --learn "Keycloak" [--repo <project>]   a folder for a document that teaches a technology
//   node kt.mjs source <https address> [folder] [--from <file>]   keeps a page of its documentation as a source
//   node kt.mjs cards [folder]                  all open questions at once
//   node kt.mjs check [folder]                  every check except "is anything missing"; use it after each chapter
//   node kt.mjs check [folder] --advice         the same with the advice: what could be better and stops nothing
//   node kt.mjs look [folder] [pages]           pictures of the pages in out/look, for example: look . 12-20
//   node kt.mjs prove <name> [--in <folder>] --expect '<words>' -- <command>   runs a command and records the result as a proof, if the output has the words
//   node kt.mjs prove <name> --expect '<words>'   the same for a run that is recorded already
//   node kt.mjs screen <name> <url> [--select '.card'] [--data 'GET /orders/1'] [--in <folder of the app>]   records what the user sees, and the answer behind it
//   node kt.mjs sample [folder]                 out/sample.html, marked SAMPLE, before the whole document is ready
//   node kt.mjs build [folder]                  the finished document, only when there is not a single problem
//   node kt.mjs compare <old.pdf> [folder]     after a change in the skill: which pages look different, side by side in out/compare
//   node kt.mjs next [folder]                   the one step to do now. Run it again after every step, until it says that nothing is left
//   node kt.mjs survey [folder]                 what a script finds in the module: endpoints, tables, settings, tests
//   node kt.mjs read [folder]                   the texts nobody has read yet, as a list. --answers <file.json> takes the answers
//   node kt.mjs facts [folder]                  the texts nobody has compared with the code yet, page by page. --answers <file.json> takes the answers, --by author if you gave them yourself
//   node kt.mjs newcomer [folder]               the test on somebody who has never seen the code, step by step. --skip '<reason>' if no other agent can be started, --by people, --again
//   node kt.mjs logic [folder]                  which rules of logic were tested on the pages, and what breaks them
//   node kt.mjs colors <#brand> [--page #hex]    prints the palette of a brand colour, for a video
//   node kt.mjs recolor <file.svg> [folder]     puts the palette into an illustration instead of typed colours
//   node kt.mjs grid [folder]                   out/grid.pdf with the grid drawn over every page
//   build makes the formats and versions that project.json asks for: result.html with both versions, or result.pdf and result-short.pdf. The others take --short for the short one.
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
import {main} from './engine.mjs'
import {use} from './skill.mjs'
import profile from './profile.mjs'

use(profile)
export {inspect, next, python, tryHtml} from './engine.mjs'
export const TEMPLATE = profile.template

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) main(process.argv.slice(2)).then((code) => process.exit(code), (e) => { console.error(e.message); process.exit(1) })
