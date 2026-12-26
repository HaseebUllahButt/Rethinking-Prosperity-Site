import React, { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { scaleLinear, scaleLog } from 'd3-scale'
import { arrowPath, useSize } from '../parts/arrow.jsx'
import { CountryPicker, MeasureOptions, Select, Waiting } from '../parts/controls.jsx'
import { isMoney, show, useData } from '../data.js'
import { useQuery } from './Countries.jsx'

const BACK = 5 // a country keeps its last value for this many years

function at(s, year) {
  if (!s) return null
  for (let t = year; t >= year - BACK; t -= 1) {
    const v = s[t - s[0] + 1]
    if (t >= s[0] && v != null) return v
  }
  return null
}

function link(pairs) {
  const n = pairs.length
  if (n < 10) return null
  const m = [0, 1].map((k) => pairs.reduce((a, p) => a + p[k], 0) / n)
  const s = (i, j) => pairs.reduce((a, p) => a + (p[i] - m[i]) * (p[j] - m[j]), 0)
  return s(0, 1) / Math.sqrt(s(0, 0) * s(1, 1))
}

function inWords(r) {
  if (r == null) return 'Too few countries to compare'
  const size = Math.abs(r)
  if (size < 0.2) return 'No clear link'
  const strength = size < 0.4 ? 'Weak link' : size < 0.7 ? 'Clear link' : 'Strong link'
  return `${strength}: ${r > 0 ? 'both are high together' : 'one is high where the other is low'}`
}

export default function Explore() {
  const { data, failed, retry } = useData('series')
  const [get, set] = useQuery({ x: 'gdp_pc_ppp', y: 'life_satisfaction', year: '', region: '', country: '' })
  const [ref, { w, h }] = useSize()
  const [hover, setHover] = useState(null)
  const [playing, setPlaying] = useState(false)
  const [xKey, yKey] = [get('x'), get('y')]

  const view = useMemo(() => {
    if (!data) return null
    const [mx, my] = [xKey, yKey].map((k, i) => data.measures.find((m) => m.key === k) ?? data.measures[i])
    const [sx, sy] = [data.data[mx.key], data.data[my.key]]
    const ends = (d) => [Math.min(...Object.values(d).map((s) => s[0])), Math.max(...Object.values(d).map((s) => s[0] + s.length - 2))]
    const [a, b] = [ends(sx), ends(sy)]
    const first = Math.max(a[0], b[0])
    const last = Math.max(first, Math.min(a[1], b[1]))
    const codes = Object.keys(sx).filter((c) => sy[c])
    const range = (d) => {
      const v = codes.flatMap((c) => d[c].slice(1)).filter((n) => n != null)
      return [v.reduce((p, q) => Math.min(p, q)), v.reduce((p, q) => Math.max(p, q))]
    }
    return { mx, my, sx, sy, first, last, codes, rx: range(sx), ry: range(sy) }
  }, [data, xKey, yKey])

  const year = view ? Math.max(view.first, Math.min(view.last, Number(get('year')) || view.last)) : 0
  useEffect(() => {
    if (!playing) return undefined
    if (year >= view.last) { setPlaying(false); return undefined }
    const t = setTimeout(() => set('year', year + 1), 450)
    return () => clearTimeout(t)
  })

  if (!data) return <Waiting failed={failed} retry={retry} />
  const { mx, my, sx, sy, codes } = view
  const small = w < 600
  const pad = { l: small ? 44 : 60, r: small ? 12 : 24, t: 16, b: 34 }
  const scale = (m, range, out) => (isMoney(m.key) ? scaleLog().domain(range) : scaleLinear().domain(range).nice()).range(out)
  const x = scale(mx, view.rx, [pad.l, Math.max(pad.l + 1, w - pad.r)])
  const y = scale(my, view.ry, [Math.max(pad.t + 1, h - pad.b), pad.t])
  const ticks = (m, s, n) => (isMoney(m.key) ? [1000, 3000, 10000, 30000, 100000] : s.ticks(n))
  const label = (v, m) => (isMoney(m.key) ? `$${v / 1000}k` : show(v, { ...m, digits: v % 1 ? 1 : 0 }))

  const dots = codes.map((c) => ({ c, ...data.countries[c], vx: at(sx[c], year), vy: at(sy[c], year) })).filter((p) => p.vx != null && p.vy != null)
  const r = link(dots.map((p) => [isMoney(mx.key) ? Math.log(p.vx) : p.vx, isMoney(my.key) ? Math.log(p.vy) : p.vy]))
  const [region, country] = [get('region'), get('country')]
  const active = dots.find((p) => p.c === (hover ?? country))
  const now = dots.find((p) => p.c === country)
  let start = null
  for (let t = view.first; now && !start && t < year; t += 1) {
    const [vx, vy] = [at(sx[country], t), at(sy[country], t)]
    if (vx != null && vy != null) start = { x: x(vx), y: y(vy), year: t }
  }
  const nearest = (e) => {
    const box = e.currentTarget.getBoundingClientRect()
    let [best, near] = [null, 24]
    for (const p of dots) {
      const d = Math.hypot(x(p.vx) - (e.clientX - box.left), y(p.vy) - (e.clientY - box.top))
      if (d < near) { best = p.c; near = d }
    }
    return best
  }
  const regions = [...new Set(Object.values(data.countries).map((c) => c.r))].sort()

  return (
    <main className="page explore">
      <h1>Compare any two measures</h1>
      <div className="filters">
        <Select label="Up" value={my.key} onChange={(v) => set('y', v)}><MeasureOptions measures={data.measures} /></Select>
        <Select label="Across" value={mx.key} onChange={(v) => set('x', v)}><MeasureOptions measures={data.measures} /></Select>
        <Select label="Show a region" value={region} onChange={(v) => set('region', v)}>
          <option value="">All regions</option>
          {regions.map((k) => <option key={k}>{k}</option>)}
        </Select>
        <div className="select"><span>Follow a country</span><CountryPicker countries={codes.map((c) => ({ c, n: data.countries[c].n })).sort((a, b) => a.n.localeCompare(b.n))} value={country} onPick={(c) => set('country', c)} /></div>
      </div>
      <p className="verdict"><b>{inWords(r)}</b>, {dots.length} countries in {year}</p>
      <p className="unit">{my.name}{my.unit && `, ${my.unit}`}</p>
      <div className="plot" ref={ref}>
        <svg width={w} height={h} role="img" aria-label={`${my.name} against ${mx.name} in ${year}. ${inWords(r)}.`}
          onPointerMove={(e) => e.pointerType === 'mouse' && setHover(nearest(e))} onPointerLeave={() => setHover(null)}
          onClick={(e) => set('country', nearest(e))}>
          <g className="axis">
            {ticks(my, y, 5).filter((t) => t >= y.domain()[0] && t <= y.domain()[1]).map((t) => (
              <g key={t}><line x1={pad.l} x2={w - pad.r} y1={y(t)} y2={y(t)} /><text x={pad.l - 8} y={y(t)} dy="0.32em" textAnchor="end">{label(t, my)}</text></g>
            ))}
            {ticks(mx, x, small ? 4 : 7).filter((t) => t >= x.domain()[0] && t <= x.domain()[1]).map((t) => <text key={t} x={x(t)} y={h - 10} textAnchor="middle">{label(t, mx)}</text>)}
          </g>
          {[...dots].sort((a, b) => (a.r === region) - (b.r === region)).map((p) => (
            <circle key={p.c} className={`dot${region && p.r !== region ? ' faint' : ''}`} r={small ? 4.5 : 6} style={{ transform: `translate(${x(p.vx)}px, ${y(p.vy)}px)` }} />
          ))}
          {start && <path className="trail" transform={`translate(${start.x} ${start.y})`} d={arrowPath(x(now.vx) - start.x, y(now.vy) - start.y, 16)} />}
          {active && <circle className="chosen" cx={x(active.vx)} cy={y(active.vy)} r="8" />}
        </svg>
        {active && (
          <div className="card" style={{ left: Math.max(4, Math.min(w - 236, x(active.vx) + (x(active.vx) > w - 260 ? -244 : 16))), top: Math.max(4, Math.min(h - 120, y(active.vy) - 40)), pointerEvents: hover && hover !== country ? 'none' : 'auto' }}>
            <strong>{active.n}</strong>
            <p>{my.name}: {show(active.vy, my)}</p>
            <p>{mx.name}: {show(active.vx, mx)}</p>
            {active === now && start && <p className="soft">The arrow starts in {start.year}</p>}
            {active.c === country && <Link to={`/countries/${active.c}`}>See everything on {active.n}</Link>}
          </div>
        )}
      </div>
      <p className="unit right">{mx.name}{mx.unit && `, ${mx.unit}`}</p>
      <div className="time">
        <button type="button" className="button" onClick={() => { if (!playing && year >= view.last) set('year', view.first); setPlaying(!playing) }}>{playing ? 'Stop' : 'Play'}</button>
        <input type="range" aria-label="Year" min={view.first} max={view.last} value={year} onChange={(e) => { setPlaying(false); set('year', e.target.value) }} />
        <output>{year}</output>
      </div>
      <p className="note">Sources: {[...new Set([my.source, mx.source])].join('; ')}. A country without a value that year shows its latest value from the five years before.</p>
    </main>
  )
}
