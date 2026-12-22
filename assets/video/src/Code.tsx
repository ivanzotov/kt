import Prism from 'prismjs'
import 'prismjs/components/prism-clike'
import 'prismjs/components/prism-javascript'
import 'prismjs/components/prism-typescript'
import 'prismjs/components/prism-java'
import 'prismjs/components/prism-kotlin'
import 'prismjs/components/prism-python'
import 'prismjs/components/prism-ruby'
import 'prismjs/components/prism-go'
import 'prismjs/components/prism-rust'
import 'prismjs/components/prism-sql'
import 'prismjs/components/prism-json'
import 'prismjs/components/prism-yaml'
import 'prismjs/components/prism-bash'
import {theme} from './theme'

const k = theme.code
const COLOR: Record<string, string> = {
  keyword: k.keyword, boolean: k.keyword, annotation: k.keyword, decorator: k.keyword,
  string: k.string, 'triple-quoted-string': k.string, char: k.string, 'template-string': k.string,
  'class-name': k.type, builtin: k.type, namespace: k.type,
  function: k.fn, property: k.fn, key: k.fn,
  number: k.number, comment: k.mute,
}

type Span = {text: string; color: string}

/** Coloured spans for every line of the code. */
export const highlight = (code: string, lang: string): Span[][] => {
  const grammar = Prism.languages[lang]
  if (!grammar) throw new Error(`No highlighting for "${lang}": import its Prism component in Code.tsx`)
  const lines: Span[][] = [[]]
  const walk = (node: string | Prism.Token | (string | Prism.Token)[], color: string) => {
    if (Array.isArray(node)) return node.forEach((x) => walk(x, color))
    if (typeof node !== 'string') return walk(node.content as string, COLOR[node.type] ?? color)
    node.split('\n').forEach((text, i) => {
      if (i) lines.push([])
      if (text) lines[lines.length - 1].push({text, color})
    })
  }
  walk(Prism.tokenize(code, grammar), k.text)
  return lines
}

export const Lines = ({code, lang, size, state}: {code: string; lang: string; size: number; state?: (line: number) => {lit: number; dim: number}}) => (
  <div style={{fontFamily: theme.font.mono, fontSize: size, lineHeight: 1.5, whiteSpace: 'pre', fontVariantLigatures: 'none', padding: '18px 0'}}>
    {highlight(code, lang).map((spans, i) => {
      const s = state?.(i + 1) ?? {lit: 0, dim: 0}
      return (
        <div key={i} style={{position: 'relative', padding: '0 28px', height: size * 1.5}}>
          <div style={{position: 'absolute', inset: 0, background: k.lit, opacity: s.lit}} />
          <span data-text style={{position: 'relative', opacity: 1 - s.dim * 0.5}}>
            {spans.map((x, j) => <span key={j} style={{color: x.color}}>{x.text}</span>)}
          </span>
        </div>
      )
    })}
  </div>
)
