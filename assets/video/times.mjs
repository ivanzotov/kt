// Scene times for the scripts. Keep in step with src/time.ts.
import fs from 'node:fs'

const LEAD = 0.6
const TAIL = 2.5

export const scenesInTime = () => {
  const words = JSON.parse(fs.readFileSync('src/words.json', 'utf8'))
  const {pause} = JSON.parse(fs.readFileSync('project.json', 'utf8'))
  const keys = Object.keys(words)
  let t = 0
  return keys.map((k, i) => {
    const start = t
    const lead = i === 0 ? LEAD : 0
    t += words[k].duration + words[k].hold + pause + lead + (i === keys.length - 1 ? TAIL : 0)
    return {n: i + 1, start, end: t, speech: start + lead, ...words[k]}
  })
}
