import React, { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { scaleLinear, scaleLog } from 'd3-scale'
import { arrowPath, useSize } from './arrow.jsx'

const NAMED = ['AFG', 'IND', 'CHN', 'USA', 'PAK', 'BRA', 'NGA', 'DEU']
const dollars = (v) => `$${Math.round(v).toLocaleString('en-US')}`
const short = (v) => `$${v / 1000}k`

const toSegment = (px, py, a) => {
  const t = Math.max(0, Math.min(1, ((px - a.x) * a.dx + (py - a.y) * a.dy) / (a.dx ** 2 + a.dy ** 2 || 1)))
  return Math.hypot(px - a.x - t * a.dx, py - a.y - t * a.dy)
}

export default function ArrowField({ moves, mode, picked, onPick }) {
  const [ref, { w, h }] = useSize()
  const [hover, setHover] = useState(null)
  const small = w < 700
  const stacked = w <= 820 // the headline is above the chart, not inside it
  const pad = { l: small ? 44 : 56, r: small ? 14 : 32, t: small ? 14 : 28, b: small ? 34 : 44 }

  const field = useMemo(() => {
    if (!w || !h) return null
    const x = scaleLog([950, 150000], [pad.l, w - pad.r])
    const y = scaleLinear([11, stacked ? 56 : 65], [h - pad.b, pad.t])
    const arrows = moves.map((m) => {
      const a = { ...m, x: x(m.x0), y: y(m.y0) }
      a.dx = x(m.x1) - a.x
      a.dy = y(m.y1) - a.y
      a.tone = m.y1 > m.y0 ? 'worse' : 'better'
      a.d = arrowPath(a.dx, a.dy, small ? 8 : 12)
      return a
    })
    const reach = (f) => Math.max(...arrows.map(f), 1)
    const [left, right, up, down] = [reach((a) => -a.dx), reach((a) => a.dx), reach((a) => -a.dy), reach((a) => a.dy)]
    const room = { w: (small ? w : w * 0.56) - pad.l - pad.r, h: h - pad.t - pad.b }
    const k = Math.min(room.w / (left + right), room.h / (up + down), 2.4)
    const origin = { x: pad.l + (room.w - k * (left + right)) / 2 + k * left, y: pad.t + (room.h - k * (up + down)) / 2 + k * up }
    const doubling = x(2000) - x(1000)
    const points10 = y(10) - y(20)
    return { x, y, arrows, k, origin, doubling, points10 }
  }, [moves, w, h, small, stacked])

  if (!field) return <div className="field" ref={ref} />
  const { x, y, arrows, k, origin, doubling, points10 } = field
  const same = mode === 'same'
  const place = (a) => (same ? { ...origin, k } : { x: a.x, y: a.y, k: 1 })

  const nearest = (e) => {
    const box = e.currentTarget.getBoundingClientRect()
    const [px, py] = [e.clientX - box.left, e.clientY - box.top]
    let best = null
    let distance = 26
    for (const a of arrows) {
      const p = place(a)
      const d = toSegment(px, py, { x: p.x, y: p.y, dx: a.dx * p.k, dy: a.dy * p.k })
      if (d < distance) { best = a.c; distance = d }
    }
    return best
  }

  const active = arrows.find((a) => a.c === (hover ?? picked))
  const tip = (a) => { const p = place(a); return { x: p.x + a.dx * p.k, y: p.y + a.dy * p.k } }
  const cross = active && tip(active)

  return (
    <div className="field" ref={ref}>
      <svg
        width={w} height={h} role="img"
        aria-label="One arrow for each country. Arrows to the right mean higher income. Arrows up mean more worry, sadness and anger."
        onPointerMove={(e) => e.pointerType === 'mouse' && setHover(nearest(e))}
        onPointerLeave={() => setHover(null)}
        onClick={(e) => onPick(nearest(e))}
      >
        <g className="axis" style={{ opacity: same ? 0 : 1 }}>
          {[20, 30, 40, 50, ...(stacked ? [] : [60])].map((v) => (
            <g key={v}>
              <line x1={pad.l} x2={v > 45 && !stacked ? w * 0.56 : w - pad.r} y1={y(v)} y2={y(v)} />
              <text x={pad.l - 8} y={y(v)} dy="0.32em" textAnchor="end">{v}%</text>
            </g>
          ))}
          {(small ? [1000, 5000, 20000, 100000] : [1000, 2000, 5000, 10000, 20000, 50000, 100000]).map((v) => (
            <text key={v} x={x(v)} y={h - pad.b + 24} textAnchor="middle">{short(v)}</text>
          ))}
        </g>
        <g className="axis" style={{ opacity: same ? 1 : 0 }}>
          <line x1={origin.x - doubling * k * 0.35} x2={origin.x + doubling * k * 1.55} y1={origin.y} y2={origin.y} />
          <line x1={origin.x} x2={origin.x} y1={origin.y - points10 * k * 3} y2={origin.y + points10 * k * 1.6} />
          <text x={origin.x + doubling * k} y={origin.y + 20} textAnchor="middle">Income × 2</text>
          <text x={origin.x - 8} y={origin.y - points10 * k * 2} dy="0.32em" textAnchor="end">+20 points</text>
          <text x={origin.x - 8} y={origin.y + points10 * k} dy="0.32em" textAnchor="end">−10 points</text>
        </g>
        <g className={active ? 'arrows dim' : 'arrows'}>
          {arrows.map((a) => {
            const p = place(a)
            return (
              <g key={a.c} className={`arrow ${a.tone}${active === a ? ' on' : ''}`} style={{ transform: `translate(${p.x}px, ${p.y}px) scale(${p.k})` }}>
                <path d={a.d} style={{ animationDelay: `${Math.round((a.x / w) * 500)}ms` }} />
              </g>
            )
          })}
        </g>
        {active && (
          <g className="lifted" style={{ transform: `translate(${place(active).x}px, ${place(active).y}px) scale(${place(active).k})` }}>
            <path className={active.tone} d={active.d} />
          </g>
        )}
        {!active && !same && arrows.filter((a) => NAMED.includes(a.c)).map((a) => {
          const t = tip(a)
          const up = a.dy < 0
          return <text key={a.c} className="name" x={t.x} y={t.y + (up ? -8 : 17)} textAnchor="middle">{a.n}</text>
        })}
      </svg>
      {active && (
        <div
          className="card"
          style={{
            left: small ? 44 : Math.max(8, Math.min(w - 236, cross.x + (cross.x > w - 260 ? -244 : 16))),
            top: small ? (cross.y > h / 2 ? 8 : h - 190) : Math.max(8, Math.min(h - 160, cross.y - 40)),
            pointerEvents: hover && hover !== picked ? 'none' : 'auto',
          }}
        >
          <strong>{active.n}</strong>
          <p>{dollars(active.x0)} → {dollars(active.x1)}</p>
          <p className={active.tone}>{Math.round(active.y0)}% → {Math.round(active.y1)}% bad feelings</p>
          <p className="soft">{active.from} to {active.to}</p>
          {active.note && <p>{active.note}</p>}
          {picked === active.c && <Link to={`/countries/${active.c}`}>See everything on {active.n}</Link>}
        </div>
      )}
    </div>
  )
}
