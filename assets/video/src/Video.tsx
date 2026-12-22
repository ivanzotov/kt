import {useEffect, useState} from 'react'
import {AbsoluteFill, Audio, continueRender, delayRender, Img, Sequence, staticFile, useCurrentFrame} from 'remotion'
import project from '../project.json'
import {audit} from './audit'
import {parts, scenes} from './scenes'
import {theme} from './theme'
import {cue, FPS, from, grow, KEYS, sceneAt, speechAt, subtitleAt, to, TOTAL, voiced} from './time'
import {AREA, cuesOf, ViewOf} from './views'

/** Mistakes in scenes.ts, all in one error. */
const problems = () => {
  const out: string[] = []
  if (scenes.length !== KEYS.length) out.push(`scenes.ts has ${scenes.length} scenes, the script has ${KEYS.length}`)
  scenes.slice(0, KEYS.length).forEach((s, i) => {
    const last: Record<string, number> = {}
    for (const x of cuesOf(s.view)) {
      try {
        const t = cue(i + 1, x.at)
        if (t > to(i + 1) - 0.8) out.push(`scene ${i + 1}: ${x.what} appears too late to be read`)
        if (t < (last[x.ordered] ?? 0)) out.push(`scene ${i + 1}: ${x.what} appears before the one above it`)
        last[x.ordered] = t
      } catch (e) {
        out.push(`scene ${i + 1}: ${x.what}: ${(e as Error).message}`)
      }
    }
    if (s.view.kind === 'code') {
      const total = s.view.code.split('\n').length
      s.view.steps.forEach((x) => x.lines.forEach((l) => (l < 1 || l > total) && out.push(`scene ${i + 1}: there is no code line ${l}`)))
    }
  })
  return out
}
const wrong = problems()

const Audit = ({n}: {n: number}) => {
  const [handle] = useState(() => delayRender('audit'))
  useEffect(() => {
    document.fonts.ready.then(() => requestAnimationFrame(() => {
      const v = scenes[n - 1].view
      console.log(`KT-AUDIT ${JSON.stringify({scene: n, found: audit(), code: v.kind === 'code' && !v.adapted ? {file: v.file, code: v.code} : null})}`)
      continueRender(handle)
    }))
  }, [handle, n])
  return null
}

export const Video = ({audit: auditing}: {audit: boolean}) => {
  if (wrong.length) throw new Error('\n' + wrong.join('\n'))
  const t = useCurrentFrame() / FPS
  const n = sceneAt(t)
  const s = scenes[n - 1]
  const part = parts.reduce((k, p, i) => (n >= p.from ? i : k), 0)
  const c = theme.color
  const out = 1 - grow(t, to(n) - 0.3, 0.3)
  const come = n === 1 ? 1 : grow(t, from(n), 0.5)
  const sub = subtitleAt(t)
  const place = project.part.replace('{n}', String(part + 1)).replace('{total}', String(parts.length))
  return (
    <AbsoluteFill style={{background: c.bg, color: c.ink, fontFamily: theme.font.text}}>
      <div style={{position: 'absolute', left: 120, right: 120, top: 48, height: 40, display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 24, color: c.mute}}>
        {theme.logo ? <Img src={staticFile(theme.logo)} style={{height: 40}} /> : <span>{project.footer}</span>}
        <span>{parts.length > 1 ? `${place} · ` : ''}<b style={{color: c.ink, fontWeight: 600}}>{parts[part].title}</b></span>
      </div>
      <div data-title style={{position: 'absolute', left: 120, right: 120, top: 112, height: 118, opacity: out * come}}>
        <div data-text style={{fontSize: 56, lineHeight: 1.15, fontWeight: theme.font.titleWeight, letterSpacing: theme.font.titleSpacing, whiteSpace: 'nowrap', width: 'max-content'}}>{s.title}</div>
        {s.sub ? <div data-text style={{fontSize: 28, color: c.mute, marginTop: 8}}>{s.sub}</div> : null}
      </div>
      <div data-area style={{position: 'absolute', ...AREA, opacity: out * come}}>
        <ViewOf v={s.view} n={n} t={t} />
      </div>
      {sub ? (
        <div style={{position: 'absolute', left: 120, right: 120, bottom: 48, display: 'flex', justifyContent: 'center'}}>
          <span style={{background: c.ink, color: c.bg, fontSize: 34, lineHeight: 1.3, padding: '8px 24px', borderRadius: theme.radius / 2, textAlign: 'center', textWrap: 'balance'}}>{sub}</span>
        </div>
      ) : null}
      <div style={{position: 'absolute', left: 0, bottom: 0, height: 8, width: `${(t / TOTAL) * 100}%`, background: c.accent}} />
      {parts.slice(1).map((p) => <div key={p.from} style={{position: 'absolute', bottom: 0, height: 8, width: 4, left: `${(from(p.from) / TOTAL) * 100}%`, background: c.bg}} />)}
      {KEYS.map((k, i) => voiced(i + 1) ? <Sequence key={k} from={Math.round(speechAt(i + 1) * FPS)}><Audio src={staticFile(`audio/${k}.mp3`)} /></Sequence> : null)}
      {auditing ? <Audit n={n} key={n} /> : null}
    </AbsoluteFill>
  )
}
