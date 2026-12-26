import React, { useState } from 'react'
import { scaleLinear, scaleLog } from 'd3-scale'
import { line } from 'd3-shape'
import { useSize } from './arrow.jsx'

// lines: [{ name, tone, points: [[year, value], ...] }]
export default function LineChart({ lines, format, label, height = 260, log = false, years, names = false, domain, marks: given }) {
  const [ref, { w }] = useSize()
  const [year, setYear] = useState(null)
  const all = lines.flatMap((l) => l.points)
  const values = all.map((p) => p[1])
  const span = years ?? [Math.min(...all.map((p) => p[0])), Math.max(...all.map((p) => p[0]))]
  let [low, high] = [Math.min(...values), Math.max(...values)]
  if (domain) [low, high] = domain
  if (low === high) { low -= 1; high += 1 }
  const y = (log ? scaleLog().domain([low, high]) : scaleLinear().domain([low, high]).nice(4)).range([height - 28, names ? 26 : 12])
  const ticks = given ?? (log ? [low, high] : y.ticks(4))
  const step = log ? 1 : ticks[1] - ticks[0]
  const digits = Math.max(0, -Math.floor(Math.log10(step) + 1e-9))
  const left = Math.max(...ticks.map((t) => format(t, digits).length)) * 7.6 + 14
  const x = scaleLinear(span[0] === span[1] ? [span[0] - 1, span[1] + 1] : span, [left, Math.max(left + 1, w - 14)])
  const path = line((p) => x(p[0]), (p) => y(p[1]))

  const move = (e) => {
    const box = e.currentTarget.getBoundingClientRect()
    const target = x.invert(e.clientX - box.left)
    setYear(all.reduce((best, p) => (Math.abs(p[0] - target) < Math.abs(best - target) ? p[0] : best), all[0][0]))
  }
  const marks = lines.map((l) => ({ ...l, p: l.points.find((p) => p[0] === year) })).filter((l) => l.p)
  const flip = year != null && x(year) > w * 0.6

  return (
    <div className="line" ref={ref} style={{ height }}>
      {w > 0 && (
        <svg width={w} height={height} role="img" aria-label={label} onPointerMove={move} onPointerDown={move} onPointerLeave={() => setYear(null)}>
          <g className="axis">
            {ticks.map((t) => (
              <g key={t}>
                <line x1={left} x2={w - 14} y1={y(t)} y2={y(t)} />
                <text x={left - 8} y={y(t)} dy="0.32em" textAnchor="end">{format(t, digits)}</text>
              </g>
            ))}
            <text x={left} y={height - 6}>{span[0]}</text>
            {span[0] !== span[1] && <text x={w - 14} y={height - 6} textAnchor="end">{span[1]}</text>}
          </g>
          {year != null && <line className="rule" x1={x(year)} x2={x(year)} y1={12} y2={height - 28} />}
          {lines.map((l) => {
            const end = l.points[l.points.length - 1]
            const top = Math.min(...l.points.slice(-Math.ceil(l.points.length / 3)).map((p) => y(p[1])))
            return (
              <g key={l.name} className={`series ${l.tone}`}>
                <path d={path(l.points)} />
                {l.points.length < 10 && l.points.map((p) => <circle key={p[0]} cx={x(p[0])} cy={y(p[1])} r="3" />)}
                {l.points.length >= 10 && <circle cx={x(end[0])} cy={y(end[1])} r="4" />}
                {names && year == null && <text x={x(end[0])} y={top - 10} textAnchor="end">{l.name}</text>}
              </g>
            )
          })}
          {marks.map((l) => <circle key={l.name} className={`spot ${l.tone}`} cx={x(year)} cy={y(l.p[1])} r="5" />)}
        </svg>
      )}
      {marks.length > 0 && (
        <div className="hint" style={flip ? { right: w - x(year) + 10 } : { left: x(year) + 10 }}>
          <span>{year}</span>
          {marks.map((l) => <b key={l.name}>{names ? `${l.name} ` : ''}{format(l.p[1])}</b>)}
        </div>
      )}
    </div>
  )
}
