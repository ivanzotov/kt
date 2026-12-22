/** What a scene can show. The narration is in script.md; here is only what is on screen. */
import type {Icon} from '@phosphor-icons/react'
import type {Tone} from './theme'
import type {Cue} from './time'

/** A brand mark from simple-icons, for example siStripe. */
export type Logo = {path: string; hex: string; title: string}
export type Item = {at: Cue; title: string; text?: string; icon?: Icon; logo?: Logo; tone?: Tone}

/** Independent things side by side. For things that happen in order use `sequence` or `map`. */
export type Cards = {kind: 'cards'; cols: number; items: Item[]}

/** The map of the module. Keep the same nodes in the same cells in every scene that shows it. */
export type MapNode = Item & {id: string; col: number; row: number}
export type MapEdge = {from: string; to: string; label?: string; at: Cue; dashed?: boolean; tone?: Tone}
export type MapView = {kind: 'map'; cols: number; rows: number; nodes: MapNode[]; edges: MapEdge[]}

export type Message = {from: number; to: number; text: string; at: Cue; reply?: boolean; tone?: Tone}
export type SequenceView = {kind: 'sequence'; actors: {title: string; icon?: Icon; logo?: Logo; tone?: Tone}[]; messages: Message[]}

/** `lines` are 1-based inside `code`. A step stays lit until the next one. */
export type CodeStep = {at: Cue; lines: number[]; title?: string; text?: string; tone?: Tone}
export type CodeView = {
  kind: 'code'
  /** Path from the repository root: check.mjs compares every line with the file. */
  file: string
  lang: string
  code: string
  steps: CodeStep[]
  /** The code is shortened or made up. Say so on screen; the comparison is skipped. */
  adapted?: string
}

export type RequestView = {
  kind: 'request'
  method: string
  path: string
  does: string
  body?: {at: Cue; json: string}
  answers: {at: Cue; status: string; json?: string; text?: string; tone: Tone}[]
}

export type VerdictView = {
  kind: 'verdict'
  columns: {title: string; icon: Icon; tone: Tone; items: {at: Cue; title: string; text?: string}[]}[]
}

export type QuestionView = {kind: 'question'; text: string; icon: Icon; answer?: {at: Cue; title: string; text?: string}}

/** An illustration, screenshot or recording from public/. Notes appear beside it. */
export type ArtView = {kind: 'art'; src: string; alt: string; frame?: boolean; notes?: Item[]}

export type View = Cards | MapView | SequenceView | CodeView | RequestView | VerdictView | QuestionView | ArtView
export type Scene = {title: string; sub?: string; view: View}
export type Part = {title: string; from: number}
