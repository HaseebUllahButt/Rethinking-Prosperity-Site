import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import ArrowField from '../parts/ArrowField.jsx'
import LineChart from '../parts/LineChart.jsx'
import { Choice, CountryPicker, Waiting } from '../parts/controls.jsx'
import { Mark, arrowPath } from '../parts/arrow.jsx'
import { signed, tone, useData } from '../data.js'

const OUTCOMES = {
  life_satisfaction: { name: 'Life satisfaction', short: 'Satisfied', good: 1, say: (v) => `${signed(v, 1)} of 10` },
  social_support: { name: 'Someone to count on', short: 'Support', good: 1, say: (v) => `${signed(v)} points` },
  negative_affect: { name: 'Bad feelings', short: 'Feelings', good: -1, say: (v) => `${signed(v)} points` },
  log_suicide: { name: 'Suicide rate', short: 'Suicide', good: -1, say: (v) => `${signed(v)}%` },
  trust: { name: 'Trust in people', short: 'Trust', good: 1, say: (v) => `${signed(v)} points` },
}
const STRAINS = {
  unemployment: ['Unemployment', (v) => `up ${v.toFixed(0)} points`],
  log_house_price: ['House prices against income', (v) => `up ${((Math.exp(v) - 1) * 100).toFixed(0)}%`],
  household_debt: ['Household debt', (v) => `up ${v.toFixed(0)}% of GDP`],
  gini: ['Income inequality', (v) => `up ${v.toFixed(0)} Gini points`],
  wealth_top10: ['Wealth of the richest tenth', (v) => `up ${(v * 100).toFixed(0)}% of all wealth`],
}
const AUTHORS = ['Haseeb Ullah Butt', 'Huda Noor Ahmad', 'Jameel Anwar', 'Muhammad Ahmad']

function Opening({ story }) {
  const [mode, setMode] = useState('real')
  const [picked, setPicked] = useState(null)
  const { grew, countries, grew_and_worse: worse } = story.counts
  return (
    <section className="opening">
      <div className="lead">
        <h1>Most countries got richer. Most of those feel worse.</h1>
        <p>
          Income per person grew in {grew} of {countries} countries. In {worse} of them, <b className="worse">bad feelings rose</b>:
          more people felt worry, sadness or anger the day before.
        </p>
      </div>
      <ArrowField moves={story.moves} mode={mode} picked={picked} onPick={setPicked} />
      <div className="tools">
        <CountryPicker up countries={story.moves} value={picked} onPick={setPicked} />
        <Choice label="Where the arrows start" value={mode} onChange={setMode} options={[['real', 'Real places'], ['same', 'Same start']]} />
      </div>
      <p className="across">{mode === 'same' ? 'Change in income' : 'Income per person, 2021 dollars'}</p>
      <p className="along">{mode === 'same' ? 'Change in bad feelings' : 'Bad feelings, % of people'}</p>
    </section>
  )
}

function Doubling({ effects }) {
  const [test, setTest] = useState('within')
  return (
    <section className="page doubling">
      <div className="words">
        <h2>Richer years are better years</h2>
        <p>{test === 'within' ? 'What changes inside one country when its income doubles.' : 'How a country compares with one that has half its income.'}</p>
        <Choice label="Compare" value={test} onChange={setTest} options={[['within', 'Inside a country'], ['between', 'Between countries']]} />
      </div>
      <div className="ranges">
        <div className="sides"><span>Worse</span><span>Better</span></div>
        {Object.entries(OUTCOMES).map(([key, o]) => {
          const e = effects[key][test]
          const most = Math.max(...Object.values(effects[key]).flatMap((v) => [Math.abs(v.low), Math.abs(v.high)]))
          const at = (v) => 50 + (o.good * v * 48) / most
          const clear = e.low * e.high > 0
          const [a, b] = [at(e.low), at(e.high)].sort((p, q) => p - q)
          return (
            <div key={key} className={`range ${clear ? tone(o.good, e.effect) : 'unclear'}`}>
              <span>{o.name}</span>
              <div className="track" role="img" aria-label={`${o.name}: ${o.say(e.effect)}, likely between ${o.say(e.low)} and ${o.say(e.high)}`}>
                <i className="span" style={{ left: `${a}%`, width: `${b - a}%` }} />
                <i className="bar" style={{ left: `${Math.min(50, at(e.effect))}%`, width: `${Math.abs(at(e.effect) - 50)}%` }} />
                <i className="end" style={{ left: `${at(e.effect)}%` }} />
              </div>
              <b>{clear ? o.say(e.effect) : 'Not clear'}</b>
            </div>
          )
        })}
      </div>
    </section>
  )
}

function Years({ story }) {
  const [key, setKey] = useState('negative_affect')
  const o = OUTCOMES[key]
  const t = story.trend[key]
  const lines = story.lines[key]
  const most = 9.5
  const bars = [['High-income countries', t['high income'], ''], ['Other countries', t.other, tone(o.good, t.other.effect)]]
  const top = Math.max(0, ...bars.map(([, e]) => e.high)) + 0.8
  const bottom = Math.min(0, ...bars.map(([, e]) => e.low)) - 0.8
  const scale = 230 / Math.max(most, top - bottom)
  return (
    <section className="deep years">
      <div className="page">
        <div className="words">
          <h2>But the years got harder</h2>
          <p>
            Take two years with the same income, ten years apart. {key === 'negative_affect'
              ? 'In the later year, more people have bad feelings.' : 'In the later year, fewer people have someone to count on.'}
          </p>
          <Choice label="Show" value={key} onChange={setKey} options={[['negative_affect', 'Bad feelings'], ['social_support', 'Someone to count on']]} />
        </div>
        <div className="pair">
          <figure>
            <figcaption>Points per ten years, at the same income</figcaption>
            <div className="lifts">
              {bars.map(([name, e, color]) => (
                <div key={name}>
                  <svg className={color} viewBox={`-80 ${-top * scale} 160 ${(top - bottom) * scale}`} height={(top - bottom) * scale} role="img" aria-label={`${name}: ${signed(e.effect, 1)} points, likely between ${signed(e.low, 1)} and ${signed(e.high, 1)}`}>
                    <line className="zero" x1="-80" x2="80" y1="0" y2="0" />
                    <rect className="likely" x="-26" width="52" y={-e.high * scale} height={(e.high - e.low) * scale} />
                    <path d={arrowPath(0, -e.effect * scale, 34)} />
                  </svg>
                  <b>{signed(e.effect, 1)}</b>
                  <span>{name}</span>
                </div>
              ))}
            </div>
          </figure>
          <figure>
            <figcaption>{o.name}, % of people, in the same {Object.values(lines).reduce((a, l) => a + l.countries, 0)} countries</figcaption>
            <LineChart
              names height={300} format={(v) => `${Math.round(v)}%`} label={`${o.name} in high-income countries and other countries, 2008 to 2023`}
              lines={Object.entries(lines).map(([name, l]) => ({ name: name === 'High income' ? 'High income' : 'Other', tone: name === 'High income' ? '' : tone(o.good, t.other.effect), points: l.values.map((v, i) => [l.first + i, v]) }))}
            />
          </figure>
        </div>
        <p className="note">We saw this pattern after we had the data. It needs a test on new data.</p>
      </div>
    </section>
  )
}

function Places({ story }) {
  const names = Object.fromEntries(story.moves.map((m) => [m.c, m.n]))
  const order = ['Weak services, weak ties', 'Weak services, strong ties', 'Strong services, weak ties', 'Strong services, strong ties']
  const scale = 11
  return (
    <section className="page places">
      <div className="words">
        <h2>Bad feelings rose most where services and ties were weak</h2>
        <p>Change over ten years, by how strong health services and support from other people were at the start.</p>
      </div>
      <div className="squares">
        {order.map((name) => {
          const g = story.groups.find((x) => x.name === name)
          const clear = g.low * g.high > 0
          const color = clear ? tone(-1, g.change_per_decade) : 'unclear'
          const y = -g.change_per_decade * scale
          return (
            <div key={name} className={`square ${color}`}>
              <h3>{name}</h3>
              <svg viewBox="-6 -112 272 158" role="img" aria-label={`${name}: ${signed(g.change_per_decade, 1)} points in ten years, likely between ${signed(g.low, 1)} and ${signed(g.high, 1)}`}>
                <line className="zero" x1="0" x2="260" y1="0" y2="0" />
                <path className="likely" d={`M0 0L240 ${-g.high * scale}L240 ${-g.low * scale}Z`} />
                <path d={arrowPath(240, y, 26)} />
              </svg>
              <b>{signed(g.change_per_decade, 1)} points</b>
              <details>
                <summary>{g.countries} countries</summary>
                <p>{story.members[name].map((c, i) => <React.Fragment key={c}>{i > 0 && ', '}<Link to={`/countries/${c}`}>{names[c]}</Link></React.Fragment>)}</p>
              </details>
            </div>
          )
        })}
      </div>
    </section>
  )
}

function Strains({ strain }) {
  return (
    <section className="page strains">
      <div className="words">
        <h2>Unemployment goes with the worst years</h2>
        <p>Each row is a typical rise inside one country, at the same income.</p>
      </div>
      <table>
        <thead><tr><td />{Object.values(OUTCOMES).map((o) => <th key={o.name} scope="col"><span className="wide">{o.name}</span><span className="narrow">{o.short}</span></th>)}</tr></thead>
        <tbody>
          {Object.entries(STRAINS).map(([key, [name, move]]) => (
            <tr key={key}>
              <th scope="row">{name}<span>{move(strain[key].life_satisfaction.one_move)}</span></th>
              {Object.entries(OUTCOMES).map(([k, o]) => {
                const e = strain[key][k]
                const clear = e.q < 0.05
                const color = clear ? tone(o.good, e.effect) : ''
                const text = k === 'life_satisfaction' ? signed(e.effect, 2) : signed(e.effect, 1)
                return (
                  <td key={k} className={color}>
                    {clear
                      ? <><Mark dy={e.effect > 0 ? -16 : 16} tone={color} size={30} head={11} /><span>{text}{k === 'log_suicide' ? '%' : ''}</span></>
                      : <span className="flat" role="img" aria-label="No clear link" />}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="key"><span><i className="flat" />No clear link</span><span className="worse"><Mark dy={-14} tone="worse" />Worse</span><span className="better"><Mark dy={-14} tone="better" />Better</span></p>
    </section>
  )
}

function Ending({ story }) {
  const { panel } = story
  return (
    <footer className="deep ending">
      <div className="page">
        <div className="words">
          <h2>These are links, not proof of cause</h2>
          <p>
            The data covers {panel.countries} countries from {panel.first} to {panel.last}. We compared each country with itself over time,
            and corrected for testing many links at once.
          </p>
          <div className="row">
            <a className="button" href="/data/paper.pdf">Read the paper</a>
            <a className="button quiet" href="/data/panel.csv" download="rethinking-prosperity.csv">Download the data</a>
          </div>
        </div>
        <div className="names">
          <div>
            <h3>Authors</h3>
            <ul>{AUTHORS.map((a) => <li key={a}>{a}</li>)}</ul>
          </div>
          <div>
            <h3>Sources</h3>
            <ul>{story.sources.map((s) => <li key={s.name}><a href={s.url}>{s.name.replace(', via Our World in Data', '').replace(', archived copy', '')}</a></li>)}</ul>
          </div>
        </div>
      </div>
    </footer>
  )
}

export default function Story() {
  const { data: story, failed, retry } = useData('story')
  if (!story) return <Waiting failed={failed} retry={retry} />
  return (
    <>
      <main>
        <Opening story={story} />
        <Doubling effects={story.effects} />
        <Years story={story} />
        <Places story={story} />
        <Strains strain={story.strain} />
      </main>
      <Ending story={story} />
    </>
  )
}
