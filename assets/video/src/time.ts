/** Everything about time. Scene numbers are 1-based, times are seconds from the start of the video. */
import {Easing, interpolate} from 'remotion'
import project from '../project.json'
import raw from './words.json'

type Word = {w: string; s: number; e: number}
type Timing = {duration: number; audio: boolean; words: Word[]; subs: {t: string; s: number; e: number}[]; hold: number}
const DATA = raw as Record<string, Timing>

export const FPS = 30
export const KEYS = Object.keys(DATA)
const LEAD = 0.6
const TAIL = 2.5
const last = KEYS.length - 1

const len = KEYS.map((k, i) => DATA[k].duration + DATA[k].hold + project.pause + (i === 0 ? LEAD : 0) + (i === last ? TAIL : 0))
const start = len.map((_, i) => len.slice(0, i).reduce((a, b) => a + b, 0))
export const TOTAL = start[last] + len[last]
export const TOTAL_FRAMES = Math.ceil(TOTAL * FPS)

export const from = (n: number) => start[n - 1]
export const to = (n: number) => start[n - 1] + len[n - 1]
export const speechAt = (n: number) => start[n - 1] + (n === 1 ? LEAD : 0)
export const voiced = (n: number) => DATA[KEYS[n - 1]].audio
export const sceneAt = (t: number) => start.reduce((n, s, i) => (t >= s ? i + 1 : n), 1)

/** Seconds after the scene starts, spoken words exactly as in the script, or [words, nth occurrence, offset]. */
export type Cue = number | string | [string, number?, number?]

const norm = (s: string) => s.toLowerCase().replace(/ё/g, 'е').replace(/[^\p{L}\p{N}]/gu, '')

export const cue = (n: number, c: Cue): number => {
  if (typeof c === 'number') return from(n) + c
  const [text, nth = 1, offset = 0] = typeof c === 'string' ? [c] : c
  const want = text.split(/\s+/).map(norm).filter(Boolean)
  const words = DATA[KEYS[n - 1]].words
  let seen = 0
  for (let i = 0; i + want.length <= words.length; i++) {
    if (want.every((x, k) => norm(words[i + k].w) === x) && ++seen === nth) return speechAt(n) + words[i].s + offset
  }
  throw new Error(`"${text}" #${nth} is not spoken`)
}

export const subtitleAt = (t: number) => {
  const n = sceneAt(t)
  const x = t - speechAt(n)
  const subs = DATA[KEYS[n - 1]].subs
  return subs.find((s, i) => x >= s.s - 0.1 && x < Math.min(s.e + 0.5, (subs[i + 1]?.s ?? Infinity) - 0.1))?.t
}

const ease = Easing.bezier(0.16, 1, 0.3, 1)
/** 0 → 1, eased, starting at `at`. */
export const grow = (t: number, at: number, dur = 0.6) =>
  interpolate(t, [at, at + dur], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease})
