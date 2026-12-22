// node render.mjs [--draft]   out/video.mp4 with even loudness, plus subtitles (video.srt) and chapters (chapters.txt)
import {bundle} from '@remotion/bundler'
import {renderMedia, selectComposition} from '@remotion/renderer'
import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import {scenesInTime} from './times.mjs'

const draft = process.argv.includes('--draft')
const scenes = scenesInTime()
const silent = scenes.filter((s) => !s.audio).length
if (silent && !draft) {
  console.error(`${silent} scenes have no voice yet. Run "npm run voice", or pass --draft for a silent version.`)
  process.exit(1)
}
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts')})
const inputProps = {audit: false}
const composition = await selectComposition({serveUrl, id: 'Video', inputProps})
fs.mkdirSync('out', {recursive: true})
let shown = 0
await renderMedia({
  serveUrl, composition, inputProps, codec: 'h264', crf: draft ? 26 : 18, scale: draft ? 0.5 : 1, imageFormat: 'jpeg', jpegQuality: 92,
  colorSpace: 'bt709', outputLocation: 'out/raw.mp4',
  onProgress: ({progress}) => { if (progress * 10 >= shown + 1) console.log(`${(shown = Math.floor(progress * 10)) * 10}%`) },
})
const name = draft ? 'out/draft.mp4' : 'out/video.mp4'
if (silent === scenes.length) fs.renameSync('out/raw.mp4', name)
else {
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', 'out/raw.mp4', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-movflags', '+faststart', name])
  fs.rmSync('out/raw.mp4')
}

const stamp = (t, ms = true) => {
  const x = new Date(Math.round(t * 1000)).toISOString()
  return ms ? x.slice(11, 23).replace('.', ',') : x.slice(11, 19)
}
const subs = scenes.flatMap((s) => s.subs.map((x) => ({t: x.t, s: s.speech + x.s, e: s.speech + x.e})))
fs.writeFileSync('out/video.srt', subs.map((x, i) => `${i + 1}\n${stamp(x.s)} --> ${stamp(x.e)}\n${x.t}\n`).join('\n'))
const {script} = JSON.parse(fs.readFileSync('project.json', 'utf8'))
const titles = [...fs.readFileSync(script, 'utf8').matchAll(/^### \d+\. (.*)$/gm)].map((m) => m[1])
fs.writeFileSync('out/chapters.txt', scenes.map((s, i) => `${stamp(s.start, false)} ${titles[i]}`).join('\n') + '\n')
console.log(name, stamp(scenes.at(-1).end, false))
