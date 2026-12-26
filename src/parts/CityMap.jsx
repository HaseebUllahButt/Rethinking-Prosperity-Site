import React, { useEffect, useMemo, useState } from 'react'
import { geoEqualEarth, geoPath } from 'd3-geo'
import { feature } from 'topojson-client'
import { useData } from '../data.js'
import { useSize } from './arrow.jsx'

const shade = (v) => (v == null ? undefined : { fill: `color-mix(in srgb, var(--ink) ${Math.round(6 + v * 0.86)}%, var(--raised))` })

export default function CityMap({ first, values, names, picked, onPick }) {
  const { data: world, failed, retry } = useData('world')
  const [ref, { w }] = useSize()
  const count = Object.values(values)[0].length
  const [at, setAt] = useState(count - 1)
  const [playing, setPlaying] = useState(false)
  const [hover, setHover] = useState(null)
  const h = Math.round(w * 0.5)

  const shapes = useMemo(() => {
    if (!world || !w) return []
    const all = feature(world, world.objects.countries)
    const path = geoPath(geoEqualEarth().fitSize([w, h], all)).digits(1)
    return all.features.map((f, i) => ({ key: i, code: f.id, name: names[f.id] ?? f.properties.name, d: path(f), top: path.centroid(f) }))
  }, [world, w, h, names])

  useEffect(() => {
    if (!playing) return undefined
    if (at >= count - 1) { setPlaying(false); return undefined }
    const t = setTimeout(() => setAt(at + 1), 130)
    return () => clearTimeout(t)
  }, [playing, at, count])

  if (failed) return <div role="alert"><p>The map did not load.</p><button type="button" className="button" onClick={retry}>Try again</button></div>
  const active = shapes.find((s) => (hover ? s.key === hover : s.code && s.code === picked))
  const value = active && values[active.code]?.[at]
  return (
    <div className="world" ref={ref}>
      <div style={{ height: h, position: 'relative' }}>
        {shapes.length > 0 && (
          <svg width={w} height={h} role="img" aria-label={`Share of people who live in cities in each country, ${first + at}`} onPointerLeave={() => setHover(null)}>
            {shapes.map((s) => (
              <path key={s.key} d={s.d} style={shade(values[s.code]?.[at])} className={s === active ? 'on' : ''}
                onPointerEnter={(e) => e.pointerType === 'mouse' && setHover(s.key)} onClick={() => values[s.code] && onPick(s.code)} />
            ))}
            {active && <path d={active.d} className="edge" />}
          </svg>
        )}
        {active && (
          <div className="hint" style={{ top: Math.max(0, active.top[1] - 60), ...(active.top[0] > w * 0.55 ? { right: w - active.top[0] + 14 } : { left: active.top[0] + 14 }) }}>
            <b>{active.name}</b><span>{value == null ? 'No data' : `${Math.round(value)}% in cities`}</span>
          </div>
        )}
      </div>
      <div className="time">
        <button type="button" className="button" onClick={() => { if (!playing && at >= count - 1) setAt(0); setPlaying(!playing) }}>{playing ? 'Pause' : 'Play'}</button>
        <input type="range" aria-label="Year" min="0" max={count - 1} value={at} onChange={(e) => { setPlaying(false); setAt(Number(e.target.value)) }} />
        <output>{first + at}</output>
      </div>
      <p className="scale"><span>0%</span><i style={{ background: 'linear-gradient(90deg, color-mix(in srgb, var(--ink) 6%, var(--raised)), color-mix(in srgb, var(--ink) 92%, var(--raised)))' }} /><span>100% in cities</span></p>
    </div>
  )
}
