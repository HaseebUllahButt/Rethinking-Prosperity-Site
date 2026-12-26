import { useCallback, useEffect, useState } from 'react'

const cache = {}

function load(name) {
  cache[name] ??= fetch(`/data/${name}.json`)
    .then((r) => {
      if (!r.ok) throw new Error(r.status)
      return r.json()
    })
    .catch((e) => {
      delete cache[name]
      throw e
    })
  return cache[name]
}

export function useData(name) {
  const [state, setState] = useState({})
  const run = useCallback(() => {
    let live = true
    setState({})
    load(name).then(
      (data) => live && setState({ data }),
      () => live && setState({ failed: true }),
    )
    return () => { live = false }
  }, [name])
  useEffect(run, [run])
  return { ...state, retry: run }
}

// A series is stored as [first year, value, value, ...] with null where there is no value.
export const points = (s) => (s ? s.slice(1).map((v, i) => [s[0] + i, v]).filter((p) => p[1] != null) : [])

const mean = (list) => list.reduce((a, p) => a + p[1], 0) / list.length

// Average of the first three values against the average of the last three.
export function change(s) {
  const p = points(s)
  const k = Math.min(3, Math.floor(p.length / 2))
  if (!k) return null
  return { from: mean(p.slice(0, k)), to: mean(p.slice(-k)), first: p[0][0], last: p[p.length - 1][0] }
}

export const isMoney = (key) => key === 'gdp_pc_ppp'

export function show(v, m) {
  if (v == null) return ''
  const digits = Math.abs(v) >= 1000 ? 0 : m.digits
  const n = v.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits }).replace('-', '−')
  if (isMoney(m.key)) return `$${n}`
  return m.unit.startsWith('%') ? `${n}%` : n
}

export function tone(good, delta) {
  if (!good || !delta) return ''
  return good * delta > 0 ? 'better' : 'worse'
}

export const signed = (v, digits = 0) => `${v > 0 ? '+' : '−'}${Math.abs(v).toFixed(digits)}`
