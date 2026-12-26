import React, { useMemo } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import LineChart from '../parts/LineChart.jsx'
import { Mark } from '../parts/arrow.jsx'
import { CountryPicker, Waiting } from '../parts/controls.jsx'
import { change, isMoney, points, show, tone, useData } from '../data.js'

const HEAD = ['gdp_pc_ppp', 'negative_affect', 'life_satisfaction', 'social_support', 'suicide']

function ordinal(n) {
  const end = n % 100 > 10 && n % 100 < 14 ? 'th' : { 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] ?? 'th'
  return `${n}${end}`
}

export default function Country() {
  const { code } = useParams()
  const go = useNavigate()
  const { data, failed, retry } = useData('series')
  const ranks = useMemo(() => {
    if (!data) return null
    return Object.fromEntries(data.measures.map((m) => {
      const last = Object.entries(data.data[m.key]).map(([c, s]) => [c, points(s).pop()]).filter(([, p]) => p[0] >= data.last - 8)
      last.sort((a, b) => b[1][1] - a[1][1])
      return [m.key, last.map(([c]) => c)]
    }))
  }, [data])

  if (!data) return <Waiting failed={failed} retry={retry} />
  const country = data.countries[code]
  const all = Object.entries(data.countries).map(([c, v]) => ({ c, n: v.n }))
  if (!country) {
    return (
      <main className="waiting"><div><p>There is no country with the code {code}.</p><Link className="button" to="/countries">See all countries</Link></div></main>
    )
  }
  const has = data.measures.filter((m) => data.data[m.key][code])
  const asked = points(data.data.negative_affect[code]).pop()?.[0]
  const topics = [...new Set(has.map((m) => m.topic))]
  return (
    <main className="page country">
      <div className="title">
        <div>
          <h1>{country.n}</h1>
          <p className="unit">{country.r}. {country.i}.</p>
        </div>
        <CountryPicker countries={all} value={null} label="Go to a country" onPick={(c) => c && go(`/countries/${c}`)} />
      </div>
      <dl className="facts">
        {HEAD.map((key) => data.measures.find((m) => m.key === key)).filter((m) => has.includes(m)).map((m) => {
          const move = change(data.data[m.key][code])
          if (!move) return null
          const up = move.to > move.from
          const same = show(move.from, m) === show(move.to, m)
          const color = same ? '' : tone(m.good, move.to - move.from)
          return (
            <div key={m.key} className={color}>
              <dt>{m.name}</dt>
              <dd>{same ? <><span className="flat" />{show(move.to, m)}, no change</> : <><Mark dx={11} dy={up ? -11 : 11} tone={color} size={22} head={9} />{show(move.from, m)} → {show(move.to, m)}</>}</dd>
            </div>
          )
        })}
      </dl>
      <p className="note">The first three years on record against the last three.{asked && asked < 2019 && ` The last feelings survey here was in ${asked}.`}</p>
      {country.note && (
        <div className="since">
          <h2>{country.note.title}</h2>
          <p>{country.note.text} <a href={country.note.source[1]}>{country.note.source[0]}</a></p>
          <dl>
            {country.note.facts.map(([name, value, text, source, url]) => (
              <div key={name}><dt>{name}</dt><dd><b>{value}</b>{text} <a href={url}>{source}</a></dd></div>
            ))}
          </dl>
        </div>
      )}
      {topics.map((t) => (
        <section key={t}>
          <h2>{t}</h2>
          <div className="charts">
            {has.filter((m) => m.topic === t).map((m) => {
              const p = points(data.data[m.key][code])
              const [year, value] = p[p.length - 1]
              const rank = ranks[m.key].indexOf(code) + 1
              const move = change(data.data[m.key][code])
              return (
                <figure key={m.key}>
                  <figcaption>
                    <Link to={`/countries?measure=${m.key}`}>{m.name}</Link>
                    <span>{m.unit}</span>
                  </figcaption>
                  <p><b>{show(value, m)}</b> in {year}{rank > 0 && `, ${ordinal(rank)} highest of ${ranks[m.key].length}`}</p>
                  <LineChart
                    height={170} log={isMoney(m.key)} format={(v, digits = m.digits) => show(v, { ...m, digits })} label={`${m.name} in ${country.n}, ${p[0][0]} to ${year}`}
                    lines={[{ name: m.name, tone: move ? tone(m.good, move.to - move.from) : '', points: p }]}
                  />
                </figure>
              )
            })}
          </div>
        </section>
      ))}
    </main>
  )
}
