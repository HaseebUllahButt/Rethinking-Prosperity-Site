import React, { useState } from 'react'
import { scaleLinear, scaleLog } from 'd3-scale'
import { useSize } from './arrow.jsx'

const NAMED = ['USA', 'CHN', 'IND', 'PAK', 'NGA', 'BRA', 'DEU', 'JPN']

// dots: [[country code, x, y], ...]
export default function DotPlot({ dots, names, picked, onPick, xName, yName, xShow, yShow, log = false, middle, label, xTip = true, group }) {
  const [ref, { w, h }] = useSize()
  const [hover, setHover] = useState(null)
  const small = w < 560
  const pad = { l: 46, r: 14, t: 30, b: 50 }
  const [xs, ys] = [dots.map((p) => p[1]), dots.map((p) => p[2])]
  const x = (log ? scaleLog().domain([Math.min(...xs) * 0.9, Math.max(...xs) * 1.1]) : scaleLinear().domain([Math.min(...xs), Math.max(...xs)]).nice()).range([pad.l + 8, Math.max(pad.l + 9, w - pad.r - 8)])
  const y = scaleLinear().domain([Math.min(...ys), Math.max(...ys)]).nice().range([Math.max(pad.t + 1, h - pad.b), pad.t])
  const xTicks = log ? (small ? [1000, 10000, 100000] : [1000, 3000, 10000, 30000, 100000]).filter((t) => x(t) >= pad.l && x(t) <= w - pad.r) : x.ticks(small ? 4 : 7)
  const nearest = (e) => {
    const box = e.currentTarget.getBoundingClientRect()
    const [px, py] = [e.clientX - box.left, e.clientY - box.top]
    let best = null
    let far = 30
    for (const p of dots) {
      const away = Math.hypot(x(p[1]) - px, y(p[2]) - py)
      if (away < far) { best = p[0]; far = away }
    }
    return best
  }
  const active = dots.find((p) => p[0] === (hover ?? picked))
  const named = dots.filter((p) => NAMED.includes(p[0]) && p !== active && (!small || ['USA', 'IND', 'PAK'].includes(p[0])))
    .sort((p, q) => NAMED.indexOf(p[0]) - NAMED.indexOf(q[0]))
    .reduce((kept, p) => (kept.some((q) => Math.abs(x(q[1]) - x(p[1])) < 74 && Math.abs(y(q[2]) - y(p[2])) < 18) ? kept : [...kept, p]), [])
  return (
    <div className="dots" ref={ref}>
      {w > 0 && (
        <svg width={w} height={h} role="img" aria-label={label}
          onPointerMove={(e) => e.pointerType === 'mouse' && setHover(nearest(e))} onPointerLeave={() => setHover(null)} onClick={(e) => { const c = nearest(e); if (c) onPick(c) }}>
          <g className="axis">
            {y.ticks(5).map((t) => <g key={t}><line x1={pad.l} x2={w - pad.r} y1={y(t)} y2={y(t)} /><text x={pad.l - 8} y={y(t)} dy="0.32em" textAnchor="end">{yShow(t)}</text></g>)}
            {xTicks.map((t) => <text key={t} x={x(t)} y={h - pad.b + 22} textAnchor="middle">{log ? `$${t / 1000}k` : xShow(t)}</text>)}
            {middle && <g className="mid"><line x1={x(middle[0])} x2={x(middle[0])} y1={pad.t} y2={h - pad.b} /><line x1={pad.l} x2={w - pad.r} y1={y(middle[1])} y2={y(middle[1])} /></g>}
            <text x={0} y={12}>{yName}</text>
            <text x={w - pad.r} y={h - 6} textAnchor="end">{xName}</text>
          </g>
          {dots.map((p) => <circle key={p[0]} className={!group || group.includes(p[0]) ? 'dot' : 'dot off'} cx={x(p[1])} cy={y(p[2])} r={small ? 4 : 5} />)}
          {named.map((p) => <text key={p[0]} className="tag" x={x(p[1])} y={y(p[2]) - 9} textAnchor="middle">{names[p[0]]}</text>)}
          {active && <circle className="chosen" cx={x(active[1])} cy={y(active[2])} r="8" />}
        </svg>
      )}
      {active && w > 0 && (
        <div className="hint" style={{ top: Math.max(0, y(active[2]) - 34), ...(x(active[1]) > w * 0.55 ? { right: w - x(active[1]) + 14 } : { left: x(active[1]) + 14 }) }}>
          <b>{names[active[0]]}</b><span>{yShow(active[2])}</span>{xTip && <span>{xShow(active[1])}</span>}
        </div>
      )}
    </div>
  )
}
