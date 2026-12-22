/** One component per kind of scene. All colours and fonts come from theme.ts. */
import type {CSSProperties, ReactNode} from 'react'
import {Img, staticFile} from 'remotion'
import {Lines} from './Code'
import {theme, tone, type Tone} from './theme'
import {cue, grow, type Cue} from './time'
import type {ArtView, Cards, CodeView, Item, Logo, MapView, QuestionView, RequestView, SequenceView, VerdictView, View} from './types'

export const AREA = {left: 120, top: 250, width: 1680, height: 660}
type P<V> = {v: V; n: number; t: number}
const c = theme.color
const title = (size: number): CSSProperties => ({fontSize: size, fontWeight: theme.font.titleWeight, letterSpacing: theme.font.titleSpacing, lineHeight: 1.2, color: c.ink})
const body = (size: number): CSSProperties => ({fontSize: size, lineHeight: 1.35, color: c.mute})
const show = (p: number): CSSProperties => ({opacity: p, transform: `translateY(${(1 - p) * 18}px)`})
const box = (t?: Tone): CSSProperties => ({background: c.surface, border: `2px solid ${tone(t)}`, borderRadius: theme.radius, boxSizing: 'border-box'})

const Mark = ({icon: I, logo, size, color}: {icon?: Item['icon']; logo?: Logo; size: number; color?: Tone}) =>
  logo ? (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{flexShrink: 0}} aria-label={logo.title}><path d={logo.path} fill={theme.logoColor || `#${logo.hex}`} /></svg>
  ) : I ? (
    <I size={size} color={color ? tone(color) : c.ink} style={{flexShrink: 0}} />
  ) : null

const Center = ({children}: {children: ReactNode}) => <div style={{height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center'}}>{children}</div>

const CardsV = ({v, n, t}: P<Cards>) => {
  const rows = Math.ceil(v.items.length / v.cols)
  const big = v.cols <= 3 && rows <= 2
  return (
    <Center>
      <div style={{display: 'grid', gridTemplateColumns: `repeat(${v.cols}, 1fr)`, gridAutoRows: rows === 1 ? 360 : `${Math.min(300, (AREA.height - 28 * (rows - 1)) / rows)}px`, gap: 28}}>
        {v.items.map((x, i) => (
          <div key={i} data-box style={{...box(x.tone), ...show(grow(t, cue(n, x.at))), padding: big ? '34px 36px' : '20px 28px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 14}}>
            <Mark icon={x.icon} logo={x.logo} size={big ? 60 : 40} color={x.tone} />
            <div>
              <div data-text style={title(big ? 40 : 32)}>{x.title}</div>
              {x.text ? <div data-text style={{...body(big ? 29 : 26), marginTop: 8}}>{x.text}</div> : null}
            </div>
          </div>
        ))}
      </div>
    </Center>
  )
}

const MapV = ({v, n, t}: P<MapView>) => {
  const gapX = 190
  const gapY = 110
  const w = Math.min(430, (AREA.width - gapX * (v.cols - 1)) / v.cols)
  const h = Math.min(230, (AREA.height - gapY * (v.rows - 1)) / v.rows)
  const stepX = v.cols > 1 ? (AREA.width - w) / (v.cols - 1) : 0
  const totalH = h * v.rows + gapY * (v.rows - 1)
  const at = (id: string) => {
    const x = v.nodes.find((k) => k.id === id)
    if (!x) throw new Error(`no node "${id}" on the map`)
    return {x: (x.col - 1) * stepX + (v.cols === 1 ? (AREA.width - w) / 2 : 0), y: (AREA.height - totalH) / 2 + (x.row - 1) * (h + gapY), col: x.col, row: x.row}
  }
  return (
    <>
      <svg width={AREA.width} height={AREA.height} style={{position: 'absolute', overflow: 'visible'}}>
        {v.edges.map((e, i) => {
          const a = at(e.from)
          const b = at(e.to)
          if (a.row !== b.row && a.col !== b.col) throw new Error(`arrow ${e.from} → ${e.to} is diagonal: put the nodes in one row or column`)
          const pair = v.edges.some((o) => o.from === e.to && o.to === e.from)
          const p = grow(t, cue(n, e.at), 0.8)
          const flat = a.row === b.row
          const dir = flat ? Math.sign(b.x - a.x) : Math.sign(b.y - a.y)
          // Two arrows between the same boxes run side by side.
          const off = pair ? -dir * 34 : 0
          const from = flat ? [dir > 0 ? a.x + w : a.x, a.y + h / 2 + off] : [a.x + w / 2 + off, dir > 0 ? a.y + h : a.y]
          const to = flat ? [dir > 0 ? b.x : b.x + w, b.y + h / 2 + off] : [b.x + w / 2 + off, dir > 0 ? b.y : b.y + h]
          const tip = [from[0] + (to[0] - from[0]) * p, from[1] + (to[1] - from[1]) * p]
          const color = e.tone ? tone(e.tone) : c.ink
          const [dx, dy] = flat ? [dir, 0] : [0, dir]
          return (
            <g key={i} opacity={p > 0 ? 1 : 0}>
              <line x1={from[0]} y1={from[1]} x2={tip[0] - dx * 10} y2={tip[1] - dy * 10} stroke={color} strokeWidth={3} strokeDasharray={e.dashed ? '10 8' : undefined} />
              <path d={`M${tip[0]} ${tip[1]} L${tip[0] - dx * 16 - dy * 9} ${tip[1] - dy * 16 - dx * 9} L${tip[0] - dx * 16 + dy * 9} ${tip[1] - dy * 16 + dx * 9}Z`} fill={color} />
              {e.label ? (
                <text data-text x={flat ? (from[0] + to[0]) / 2 : from[0] + 18} y={flat ? from[1] + (off > 0 ? 36 : -16) : (from[1] + to[1]) / 2 + 9} textAnchor={flat ? 'middle' : 'start'} fontSize={26} fill={color} opacity={p}>
                  {e.label}
                </text>
              ) : null}
            </g>
          )
        })}
      </svg>
      {v.nodes.map((x) => {
        const p = at(x.id)
        return (
          <div key={x.id} data-box style={{...box(x.tone), ...show(grow(t, cue(n, x.at))), position: 'absolute', left: p.x, top: p.y, width: w, height: h, padding: '0 30px', display: 'flex', alignItems: 'center', gap: 22}}>
            <Mark icon={x.icon} logo={x.logo} size={56} color={x.tone} />
            <div style={{minWidth: 0}}>
              <div data-text style={title(34)}>{x.title}</div>
              {x.text ? <div data-text style={{...body(26), marginTop: 4}}>{x.text}</div> : null}
            </div>
          </div>
        )
      })}
    </>
  )
}

const SequenceV = ({v, n, t}: P<SequenceView>) => {
  const w = Math.min(400, AREA.width / v.actors.length - 24)
  const x = (i: number) => w / 2 + (i * (AREA.width - w)) / (v.actors.length - 1)
  const head = 92
  const step = Math.min(96, (AREA.height - head - 24) / v.messages.length)
  return (
    <>
      <svg width={AREA.width} height={AREA.height} style={{position: 'absolute', overflow: 'visible'}}>
        {v.actors.map((_, i) => <line key={i} x1={x(i)} x2={x(i)} y1={head} y2={AREA.height} stroke={c.line} strokeWidth={3} />)}
        {v.messages.map((m, i) => {
          const p = grow(t, cue(n, m.at), 0.8)
          const y = head + step * (i + 0.72)
          const dir = Math.sign(m.to - m.from)
          const a = x(m.from) + dir * 4
          const b = x(m.to) - dir * 4
          const tip = a + (b - a) * p
          const color = m.tone ? tone(m.tone) : c.ink
          return (
            <g key={i} opacity={p > 0 ? 1 : 0}>
              <line x1={a} x2={tip - dir * 10} y1={y} y2={y} stroke={color} strokeWidth={3} strokeDasharray={m.reply ? '10 8' : undefined} />
              <path d={`M${tip} ${y} l${-dir * 16} -9 v18z`} fill={color} />
              <text data-text x={(a + b) / 2} y={y - 14} textAnchor="middle" fontSize={28} fill={color} opacity={p}>{m.text}</text>
            </g>
          )
        })}
      </svg>
      {v.actors.map((a, i) => (
        <div key={i} data-box style={{...box(a.tone), position: 'absolute', left: x(i) - w / 2, top: 0, width: w, height: head - 8, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16}}>
          <Mark icon={a.icon} logo={a.logo} size={40} color={a.tone} />
          <span data-text style={title(32)}>{a.title}</span>
        </div>
      ))}
    </>
  )
}

const Panel = ({name, note, children, style}: {name: string; note?: string; children: ReactNode; style?: CSSProperties}) => (
  <div data-box style={{background: theme.code.bg, borderRadius: theme.radius, overflow: 'hidden', ...style}}>
    <div style={{background: theme.code.bar, padding: '14px 28px', display: 'flex', justifyContent: 'space-between', gap: 24, fontFamily: theme.font.mono, fontSize: 24, color: theme.code.mute, whiteSpace: 'nowrap'}}>
      <span data-text>{name}</span>
      {note ? <span data-text>{note}</span> : null}
    </div>
    {children}
  </div>
)

const CodeV = ({v, n, t}: P<CodeView>) => {
  const notes = v.steps.filter((s) => s.title)
  const width = notes.length ? 1180 : AREA.width
  const lines = v.code.split('\n')
  const longest = Math.max(...lines.map((l) => l.length))
  // The largest size that fits; the check complains when it has to go below 24.
  const size = Math.floor(Math.min(32, (width - 60) / (longest * 0.605), (AREA.height - 96) / (lines.length * 1.5)))
  const starts = v.steps.map((s) => cue(n, s.at))
  const state = (line: number) => {
    let lit = 0
    v.steps.forEach((s, i) => {
      if (s.lines.includes(line)) lit = Math.max(lit, grow(t, starts[i], 0.35) - (starts[i + 1] === undefined ? 0 : grow(t, starts[i + 1], 0.35)))
    })
    return {lit, dim: grow(t, starts[0] ?? Infinity, 0.35) - lit}
  }
  return (
    <div style={{height: '100%', display: 'flex', gap: 30, alignItems: 'center'}}>
      <Panel name={v.file.split('/').slice(-2).join('/')} note={v.adapted} style={{width}}>
        <div data-code-size={size}><Lines code={v.code} lang={v.lang} size={size} state={state} /></div>
      </Panel>
      {notes.length ? (
        <div style={{flex: 1, display: 'flex', flexDirection: 'column', gap: 22}}>
          {notes.map((s, i) => {
            const at = cue(n, s.at)
            const next = v.steps[v.steps.indexOf(s) + 1]
            const past = next ? grow(t, cue(n, next.at), 0.35) : 0
            return (
              <div key={i} data-box style={{...box(s.tone), ...show(grow(t, at)), padding: '24px 28px'}}>
                <div data-text style={title(32)}>{s.title}</div>
                {s.text ? <div data-text style={{...body(26), marginTop: 6}}>{s.text}</div> : null}
                <div style={{position: 'absolute', inset: 0, borderRadius: theme.radius, background: c.surface, opacity: past * 0.35}} />
              </div>
            )
          })}
        </div>
      ) : null}
    </div>
  )
}

const RequestV = ({v, n, t}: P<RequestView>) => (
  <Center>
    <div data-box style={{...box('accent'), padding: '24px 32px', display: 'flex', alignItems: 'center', gap: 28}}>
      <span data-text style={{background: c.accent, color: c.surface, borderRadius: theme.radius / 2, padding: '8px 22px', fontFamily: theme.font.mono, fontSize: 32, fontWeight: 700}}>{v.method}</span>
      <span data-text style={{fontFamily: theme.font.mono, fontSize: 36, color: c.ink}}>{v.path}</span>
      <span data-text style={{...body(28), marginLeft: 'auto', textAlign: 'right'}}>{v.does}</span>
    </div>
    <div style={{display: 'flex', gap: 28, marginTop: 28, alignItems: 'stretch'}}>
      {[...(v.body ? [{at: v.body.at, status: '', json: v.body.json, text: undefined, tone: undefined as Tone | undefined}] : []), ...v.answers].map((a, i) => (
        <Panel key={i} name={a.status || 'Request'} style={{flex: 1, minWidth: 0, borderTop: `6px solid ${a.tone ? tone(a.tone) : c.accent}`, ...show(grow(t, cue(n, a.at)))}}>
          {a.json ? <Lines code={a.json} lang="json" size={30} /> : null}
          {a.text ? <div data-text style={{fontSize: 28, lineHeight: 1.4, color: theme.code.text, padding: '18px 28px 26px'}}>{a.text}</div> : null}
        </Panel>
      ))}
    </div>
  </Center>
)

const VerdictV = ({v, n, t}: P<VerdictView>) => (
  <div style={{display: 'grid', gridTemplateColumns: `repeat(${v.columns.length}, 1fr)`, gap: 28, height: '100%', alignContent: 'center'}}>
    {v.columns.map((col, i) => (
      <div key={i}>
        <div style={{display: 'flex', alignItems: 'center', gap: 16, paddingBottom: 20, borderBottom: `4px solid ${tone(col.tone)}`}}>
          <Mark icon={col.icon} size={48} color={col.tone} />
          <span data-text style={{...title(36), color: tone(col.tone)}}>{col.title}</span>
        </div>
        {col.items.map((x, k) => (
          <div key={k} data-box style={{...show(grow(t, cue(n, x.at))), padding: '32px 0', borderBottom: `2px solid ${c.line}`}}>
            <div data-text style={title(40)}>{x.title}</div>
            {x.text ? <div data-text style={{...body(31), marginTop: 10}}>{x.text}</div> : null}
          </div>
        ))}
      </div>
    ))}
  </div>
)

const QuestionV = ({v, n, t}: P<QuestionView>) => (
  <Center>
    <div style={{display: 'flex', gap: 44, alignItems: 'flex-start'}}>
      <Mark icon={v.icon} size={110} color="accent" />
      <div style={{maxWidth: 1400}}>
        <div data-text style={title(64)}>{v.text}</div>
        {v.answer ? (
          <div data-box style={{...box('ok'), ...show(grow(t, cue(n, v.answer.at))), padding: '28px 34px', marginTop: 48}}>
            <div data-text style={{...title(44), color: c.ok}}>{v.answer.title}</div>
            {v.answer.text ? <div data-text style={{...body(32), marginTop: 8}}>{v.answer.text}</div> : null}
          </div>
        ) : null}
      </div>
    </div>
  </Center>
)

const ArtV = ({v, n, t}: P<ArtView>) => (
  <div style={{height: '100%', display: 'flex', gap: 40, alignItems: 'center'}}>
    <div data-box style={{flex: 1, minWidth: 0, height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
      <Img src={staticFile(v.src)} alt={v.alt} style={{maxWidth: '100%', maxHeight: '100%', ...(v.frame ? {border: `2px solid ${c.line}`, borderRadius: theme.radius} : {width: '100%', height: '100%', objectFit: 'contain'})}} />
    </div>
    {v.notes?.length ? (
      <div style={{width: 520, display: 'flex', flexDirection: 'column', gap: 24}}>
        {v.notes.map((x, i) => (
          <div key={i} data-box style={{...box(x.tone), ...show(grow(t, cue(n, x.at))), padding: '24px 28px', display: 'flex', gap: 20}}>
            <Mark icon={x.icon} logo={x.logo} size={40} color={x.tone} />
            <div style={{minWidth: 0}}>
              <div data-text style={title(32)}>{x.title}</div>
              {x.text ? <div data-text style={{...body(26), marginTop: 4}}>{x.text}</div> : null}
            </div>
          </div>
        ))}
      </div>
    ) : null}
  </div>
)

export const ViewOf = ({v, n, t}: P<View>) => {
  switch (v.kind) {
    case 'cards': return <CardsV v={v} n={n} t={t} />
    case 'map': return <MapV v={v} n={n} t={t} />
    case 'sequence': return <SequenceV v={v} n={n} t={t} />
    case 'code': return <CodeV v={v} n={n} t={t} />
    case 'request': return <RequestV v={v} n={n} t={t} />
    case 'verdict': return <VerdictV v={v} n={n} t={t} />
    case 'question': return <QuestionV v={v} n={n} t={t} />
    case 'art': return <ArtV v={v} n={n} t={t} />
  }
}

/** Every cue of a scene in reading order, with a name for the error message. */
export const cuesOf = (v: View): {at: Cue; what: string; ordered: string}[] => {
  const list = (items: {at: Cue; title?: string; text?: string; label?: string}[], ordered: string) =>
    items.map((x) => ({at: x.at, what: `${ordered} "${x.title ?? x.text ?? x.label ?? ''}"`, ordered}))
  switch (v.kind) {
    case 'cards': return list(v.items, 'card')
    case 'map': return [...list(v.nodes, 'node'), ...list(v.edges, 'arrow')]
    case 'sequence': return list(v.messages, 'message')
    case 'code': return list(v.steps, 'code step')
    case 'request': return [...(v.body ? list([{at: v.body.at, title: 'body'}], 'body') : []), ...list(v.answers.map((a) => ({at: a.at, title: a.status})), 'answer')]
    case 'verdict': return v.columns.flatMap((x, i) => list(x.items, `column ${i + 1}`))
    case 'question': return v.answer ? list([v.answer], 'answer') : []
    case 'art': return list(v.notes ?? [], 'note')
  }
}
