import React, { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { scaleLinear, scaleLog } from 'd3-scale'
import { line } from 'd3-shape'
import { MeasureOptions, Select, Waiting, matches } from '../parts/controls.jsx'
import { change, isMoney, points, show, tone, useData } from '../data.js'

const [W, H] = [160, 72]

export function useQuery(defaults) {
  const [params, setParams] = useSearchParams()
  const get = (k) => params.get(k) ?? defaults[k]
  const set = (k, v) => setParams((p) => {
    const next = new URLSearchParams(p)
    if (v == null || v === '' || String(v) === String(defaults[k])) next.delete(k)
    else next.set(k, v)
    return next
  }, { replace: true })
  return [get, set]
}

export default function Countries() {
  const { data, failed, retry } = useData('series')
  const [get, set] = useQuery({ measure: 'negative_affect', sort: 'rise', region: '', find: '' })
  const measure = data?.measures.find((m) => m.key === get('measure')) ?? data?.measures[0]

  const cells = useMemo(() => {
    if (!data) return null
    const series = data.data[measure.key]
    const list = Object.entries(series).map(([c, s]) => ({ c, ...data.countries[c], p: points(s), move: change(s) }))
    const values = list.flatMap((k) => k.p.map((p) => p[1]))
    const years = list.flatMap((k) => [k.p[0][0], k.p[k.p.length - 1][0]])
    const x = scaleLinear([Math.min(...years), Math.max(...years)], [5, W - 5])
    const low = values.reduce((a, b) => Math.min(a, b))
    const high = values.reduce((a, b) => Math.max(a, b))
    const y = (isMoney(measure.key) ? scaleLog() : scaleLinear()).domain([low, high]).range([H - 5, 5])
    const path = line((p) => x(p[0]), (p) => y(p[1]))
    return list.map((k) => ({ ...k, d: path(k.p), end: [x(k.p[k.p.length - 1][0]), y(k.p[k.p.length - 1][1])] }))
  }, [data, measure])

  if (!data) return <Waiting failed={failed} retry={retry} />
  const size = (k) => (k.move ? (isMoney(measure.key) ? Math.log(k.move.to / k.move.from) : k.move.to - k.move.from) : null)
  const last = (k) => k.p[k.p.length - 1][1]
  const by = {
    rise: (a, b) => (size(b) ?? -Infinity) - (size(a) ?? -Infinity),
    fall: (a, b) => (size(a) ?? Infinity) - (size(b) ?? Infinity),
    high: (a, b) => last(b) - last(a),
    low: (a, b) => last(a) - last(b),
    name: (a, b) => a.n.localeCompare(b.n),
  }
  const shown = cells.filter((k) => (!get('region') || k.r === get('region')) && matches(k.n, get('find'))).sort(by[get('sort')] ?? by.rise)
  const regions = [...new Set(Object.values(data.countries).map((c) => c.r))].sort()

  return (
    <main className="page countries">
      <h1>{measure.name}</h1>
      <p className="unit">{measure.unit}</p>
      <div className="filters">
        <label className="select find">
          <span>Country</span>
          <input type="search" placeholder="Find a country" value={get('find')} onChange={(e) => set('find', e.target.value)} />
        </label>
        <Select label="Measure" value={measure.key} onChange={(v) => set('measure', v)}><MeasureOptions measures={data.measures} /></Select>
        <Select label="Region" value={get('region')} onChange={(v) => set('region', v)}>
          <option value="">All regions</option>
          {regions.map((r) => <option key={r}>{r}</option>)}
        </Select>
        <Select label="Order" value={get('sort')} onChange={(v) => set('sort', v)}>
          <option value="rise">Biggest rise</option>
          <option value="fall">Biggest fall</option>
          <option value="high">Highest now</option>
          <option value="low">Lowest now</option>
          <option value="name">A to Z</option>
        </Select>
      </div>
      <div className="grid">
        {shown.map((k) => (
          <Link key={k.c} to={`/countries/${k.c}`} className={`cell ${tone(measure.good, size(k))}`}>
            <strong title={k.n}>{k.n}</strong>
            <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
              <path d={k.d} />
              <circle cx={k.end[0]} cy={k.end[1]} r="3.5" />
            </svg>
            <span>{k.move ? `${show(k.move.from, measure)} → ${show(k.move.to, measure)}` : show(last(k), measure)}</span>
          </Link>
        ))}
      </div>
      {!shown.length && <p className="empty">No country fits. <button type="button" className="link" onClick={() => set('find', '')}>Clear the search</button></p>}
      <p className="note">Source: {measure.source}. The numbers compare the first three years with the last three.</p>
    </main>
  )
}
