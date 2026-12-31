// Writes the filled cards of a sample into a work folder: fill.mjs <work folder> <file with the cards>
import fs from 'node:fs'
import path from 'node:path'
import {pathToFileURL} from 'node:url'

const [work, file] = process.argv.slice(2), {default: cards} = await import(pathToFileURL(path.resolve(file)))
fs.mkdirSync(path.join(work, 'cards'), {recursive: true})
for (const [id, card] of Object.entries(cards)) fs.writeFileSync(path.join(work, 'cards', id + '.json'), JSON.stringify(card, null, 2) + '\n')
