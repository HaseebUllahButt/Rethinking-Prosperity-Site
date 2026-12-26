import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import LineChart from '../parts/LineChart.jsx'
import DotPlot from '../parts/DotPlot.jsx'
import CityMap from '../parts/CityMap.jsx'
import Matrix from '../parts/Matrix.jsx'
import { Choice, CountryPicker, Select, Waiting } from '../parts/controls.jsx'
import { signed, useData } from '../data.js'
import { useQuery } from './Countries.jsx'

const PARTS = [
  ['Money', [['income', 'Income since 1960'], ['gap', 'Rich and poor'], ['ranks', 'Growth and size'], ['wealth', 'Wealth'], ['debt', 'Debt']]],
  ['Life', [['progress', 'Health and births'], ['cities', 'Cities'], ['births', 'Fewer children']]],
  ['Feelings', [['spread', 'All countries'], ['where', 'Where feelings got worse'], ['money', 'When money gets harder'], ['suicide', 'Suicide'], ['partners', 'What goes with a good life']]],
  ['Other people', [['alone', 'Living alone'], ['nordic', 'Nordic countries'], ['groups', 'Four groups of countries']]],
  ['Together', [['matrix', 'Every link'], ['profile', 'Two countries']]],
]
const dollars = (v) => `$${Math.round(v).toLocaleString('en-US')}`
const thousands = (v) => (v >= 1000 ? `$${+(v / 1000).toFixed(1)}k` : `$${Math.round(v)}`)
const plain = (v, digits = 1) => (+v.toFixed(digits) + 0).toLocaleString('en-US').replace('-', '−')
const percent = (v) => `${plain(v, v < 10 ? 1 : 0)}%`

function Tabs({ views, at, set, label }) {
  return views.length > 4
    ? <Select label={label} value={at} onChange={(v) => set(Number(v))}>{views.map((v, i) => <option key={v} value={i}>{v}</option>)}</Select>
    : <Choice label={label} value={at} onChange={set} options={views.map((v, i) => [i, v])} />
}

function Bars({ rows, names, picked, show }) {
  const most = Math.max(...rows.map((r) => r[1]), 0)
  const least = Math.min(...rows.map((r) => r[1]), 0)
  const at = (v) => ((v - least) / (most - least)) * 100
  return (
    <ol className="bars">
      {rows.map(([c, v]) => (
        <li key={c} className={c === picked ? 'on' : ''}>
          <Link to={`/countries/${c}`}>{names[c]}</Link>
          <div><i style={{ left: `${Math.min(at(0), at(v))}%`, width: `${Math.abs(at(v) - at(0))}%` }} /></div>
          <b>{show(v)}</b>
        </li>
      ))}
    </ol>
  )
}

function Ranks({ c, names, picked }) {
  const [at, set] = useState(0)
  const [, text, unit, rows] = c.views[at]
  const show = { '%': (v) => `${signed(v)}%`, $: dollars, T: (v) => `$${plain(v)}T` }[unit]
  return (
    <>
      <Tabs label="Show" views={c.views.map((v) => v[0])} at={at} set={set} />
      <p className="unit">{text}</p>
      <Bars rows={rows} names={names} picked={picked} show={show} />
    </>
  )
}

function Progress({ c }) {
  const [at, set] = useState(0)
  const [name, unit, n, points] = c.views[at]
  return (
    <>
      <Tabs label="Show" views={c.views.map((v) => v[0])} at={at} set={set} />
      <p className="unit">{unit}, average of {n} countries</p>
      <LineChart height={320} label={`${name}, ${unit}`} format={(v, d = 1) => plain(v, d)} lines={[{ name, tone: '', points }]} />
    </>
  )
}

function Small({ items, names, domain, format, picked }) {
  const years = [Math.min(...items.map(([, p]) => p[0][0])), Math.max(...items.map(([, p]) => p[p.length - 1][0]))]
  return (
    <div className="small" style={{ '--n': items.length === 5 ? 5 : 4 }}>
      {items.map(([c, points]) => (
        <figure key={c} className={c === picked ? 'on' : ''}>
          <figcaption><Link to={`/countries/${c}`}>{names[c]}</Link></figcaption>
          <LineChart height={150} years={years} domain={domain} label={names[c]} format={format} lines={[{ name: names[c], tone: '', points }]} />
        </figure>
      ))}
    </div>
  )
}

function Births({ c, names, picked }) {
  const [at, set] = useState(0)
  return (
    <>
      <Tabs label="Show" views={['Eight countries', 'Lowest']} at={at} set={set} />
      <p className="unit">Children per woman{at ? ', 2023' : ', 1990 to 2023'}</p>
      {at ? <Bars rows={c.lowest} names={names} picked={picked} show={(v) => v.toFixed(2)} /> : <Small items={c.small} names={names} picked={picked} domain={[0, 7]} format={(v) => plain(v)} />}
    </>
  )
}

function Nordic({ c, names, picked }) {
  const [at, set] = useState(0)
  const [, unit, items] = c.views[at]
  const top = Math.max(...items.flatMap(([, p]) => p.map((q) => q[1])))
  return (
    <>
      <Tabs label="Show" views={c.views.map((v) => v[0])} at={at} set={set} />
      <p className="unit">{unit}</p>
      <Small items={items} names={names} picked={picked} domain={at ? [0, Math.ceil(top / 5) * 5] : [0, 100]} format={(v) => percent(v)} />
    </>
  )
}

function Spread({ c, names, picked }) {
  const [at, set] = useState(0)
  const [bin, setBin] = useState(null)
  const v = c.views[at]
  const most = Math.max(...v.bins.map((b) => b[1].length))
  const mine = v.bins.findIndex((b) => b[1].includes(names[picked]))
  const typical = v.bins.findLastIndex((b) => b[0] <= v.middle)
  const on = bin ?? (mine >= 0 ? mine : typical)
  const range = (b) => `${plain(b[0])} to ${plain(b[0] + v.step)}`
  return (
    <>
      <Tabs label="Measure" views={c.views.map((x) => x.label)} at={at} set={(i) => { set(i); setBin(null) }} />
      <p className="unit">Number of countries by {v.label.toLowerCase()}, {v.unit}. Middle country: {plain(v.middle)}.</p>
      <div className="hist" onPointerLeave={(e) => e.pointerType === 'mouse' && setBin(null)}>
        {v.bins.map((b, i) => (
          <button key={b[0]} type="button" aria-pressed={i === on} aria-label={`${range(b)}: ${b[1].length} countries`} onClick={() => setBin(i)} onPointerEnter={(e) => e.pointerType === 'mouse' && setBin(i)}>
            <span>{b[1].length || ''}</span><i style={{ height: `${(b[1].length / most) * 210}px` }} /><em>{plain(b[0])}</em>
          </button>
        ))}
      </div>
      <p className="inside"><b>{range(v.bins[on])}:</b> {v.bins[on][1].join(', ') || 'no country'}</p>
    </>
  )
}

// rows: [{ key, name, note, effect, low, high, gap, on }]
function Bands({ rows, good, show }) {
  const [low, high] = [Math.min(...rows.map((r) => r.low), 0), Math.max(...rows.map((r) => r.high), 0)]
  const x = (v) => `${((v - low) / (high - low)) * 100}%`
  return (
    <ul className="bands">
      {rows.map((r) => (
        <li key={r.key} className={`${verdict(r, good)}${r.gap ? ' gap' : ''}${r.on ? ' on' : ''}`}>
          <span>{r.name}<small>{r.note}</small></span>
          <div><u style={{ left: x(0) }} /><i style={{ left: x(r.low), width: `calc(${x(r.high)} - ${x(r.low)})` }} /><s style={{ left: x(r.effect) }} /></div>
          <b>{show(r)}</b>
        </li>
      ))}
    </ul>
  )
}
const verdict = (r, good) => (r.low * r.high <= 0 ? 'unclear' : good * r.effect > 0 ? 'better' : 'worse')

function Where({ c }) {
  const [at, set] = useState(0)
  const rows = c.rows.map((r, i) => ({ key: r[0], name: r[0], note: `${r[1 + at].countries} countries`, gap: [1, 5].includes(i), ...r[1 + at] }))
  return (
    <>
      <Tabs label="Show" views={['Bad feelings', 'Someone to count on']} at={at} set={set} />
      <p className="unit">Percentage points per ten years, at the same income. The wide band is the likely range.</p>
      <Bands rows={rows} good={at ? 1 : -1} show={(r) => (verdict(r, 1) === 'unclear' ? 'Not clear' : signed(r.effect, 1))} />
    </>
  )
}

function Money({ c, names, picked }) {
  const [at, set] = useState(0)
  const [, [effect, low, high], list] = c.views[at]
  const rows = [
    { key: 'all', name: 'All together', note: `${list.length} places`, effect, low, high },
    ...list.map(([code, e, l, h, n], i) => ({ key: code, name: <Link to={`/countries/${code}`}>{names[code]}</Link>, note: `${n.toLocaleString('en-US')} people`, effect: e, low: l, high: h, gap: i === 0, on: code === picked })),
  ]
  return (
    <>
      <Tabs label="What changed" views={c.views.map((v) => v[0])} at={at} set={set} />
      <p className="unit">Change in distress, on a scale from 0 to 12. Grey means one country alone is not clear.</p>
      <Bands rows={rows} good={-1} show={(r) => signed(r.effect, 1)} />
    </>
  )
}

function Groups({ c, names, picked, plot }) {
  const [at, set] = useState(0)
  const [chosen, choose] = useState(null)
  const mine = c.groups.findIndex(([, list]) => list.includes(picked))
  const on = chosen ?? (mine >= 0 ? mine : 2)
  const [, unit, digits, good, values] = c.later[at]
  return (
    <>
      {plot('groups', 'Weak to strong services', 'Someone to count on', { log: false, middle: c.middle, xShow: (v) => plain(v), xTip: false, group: c.groups[on][1] })}
      <div className="after"><h3>What changed later</h3><Tabs label="What changed later" views={c.later.map((v) => v[0])} at={at} set={set} /></div>
      <div className="quad">
        {c.groups.map(([name, list], i) => {
          const [effect, low, high] = values[i]
          const v = verdict({ effect, low, high }, good)
          return (
            <button key={name} type="button" aria-pressed={i === on} className={v} onClick={() => choose(i)}>
              <span>{name}</span>
              <b>{signed(effect, digits)}{unit === '%' ? '%' : ''}</b>
              <small>{unit === '%' ? '' : `${unit} `}per ten years{v === 'unclear' ? ', not clear' : ''}</small>
            </button>
          )
        })}
      </div>
      <p className="inside"><b>{c.groups[on][1].length} countries:</b> {c.groups[on][1].map((k) => names[k]).sort((a, b) => a.localeCompare(b)).join(', ')}</p>
    </>
  )
}

function Partners({ c }) {
  const row = ([name, r, n]) => (
    <li key={name}><span>{name}<small>{n} countries</small></span><div><i className={r > 0 ? 'better' : 'worse'} style={r > 0 ? { left: '50%', width: `${r * 50}%` } : { right: '50%', width: `${-r * 50}%` }} /></div><b>{r.toFixed(2).replace('-', '−')}</b></li>
  )
  return <ul className="links">{c.up.map(row)}{[...c.down].reverse().map(row)}</ul>
}

function Profile({ c, names, picked }) {
  const all = Object.keys(c.values).map((k) => ({ c: k, n: names[k] })).sort((a, b) => a.n.localeCompare(b.n))
  const [mine, setMine] = useState(null)
  const [b, setB] = useState('FIN')
  const a = mine ?? (c.values[picked] ? picked : 'PAK')
  return (
    <>
      <div className="two">
        <label><i className="one" /><CountryPicker label="First country" countries={all} value={a} onPick={(k) => k && setMine(k)} /></label>
        <label><i className="other" /><CountryPicker label="Second country" countries={all} value={b} onPick={(k) => k && setB(k)} /></label>
      </div>
      <ul className="profile">
        {c.labels.map((l, i) => {
          const [p, q] = [c.values[a][i], c.values[b][i]]
          return (
            <li key={l}>
              <span>{l}</span>
              <div role="img" aria-label={`${l}. ${names[a]}: ${p == null ? 'no data' : Math.round(p)}. ${names[b]}: ${q == null ? 'no data' : Math.round(q)}.`}>
                {p != null && q != null && <u style={{ left: `${Math.min(p, q)}%`, width: `${Math.abs(p - q)}%` }} />}
                {q != null && <i className="other" style={{ left: `${q}%` }} />}
                {p != null && <i className="one" style={{ left: `${p}%` }} />}
              </div>
              {(p == null || q == null) && <small>No data for {[p == null && names[a], q == null && names[b]].filter(Boolean).join(' and ')}</small>}
            </li>
          )
        })}
      </ul>
      <p className="scale ends"><span>Last of all countries</span><span>First</span></p>
    </>
  )
}

export default function Charts() {
  const { data, failed, retry } = useData('charts')
  const [get, setQuery] = useQuery({ country: '' })
  if (!data) return <Waiting failed={failed} retry={retry} />
  const { names } = data
  const picked = get('country') || null
  const pick = (c) => setQuery('country', c ?? '')
  const all = Object.entries(names).map(([c, n]) => ({ c, n })).sort((a, b) => a.n.localeCompare(b.n))
  const jump = (id) => document.getElementById(id)?.scrollIntoView({ block: 'start' })
  const plot = (key, xName, yName, more = {}) => (
    <DotPlot dots={data[key].dots} names={names} picked={picked} onPick={pick} xName={xName} yName={yName} label={data[key].title} xShow={dollars} yShow={percent} log {...more} />
  )
  const draw = {
    income: (c) => <LineChart height={340} label={c.title} format={(v) => dollars(v)} domain={[0, 18000]} lines={[{ name: 'World', tone: '', points: c.line }]} />,
    gap: (c) => <LineChart names log height={380} label={c.title} format={thousands} marks={[1000, 3000, 10000, 30000, 100000].filter((v) => v < 65000)} domain={[1000, 70000]} lines={c.lines.map(([name, , points]) => ({ name, tone: '', points }))} />,
    ranks: (c) => <Ranks c={c} names={names} picked={picked} />,
    wealth: () => plot('wealth', 'Income inequality, Gini index', 'Wealth of the richest tenth', { log: false, xShow: (v) => plain(v, 0) }),
    debt: () => plot('debt', 'Income per person', 'Household debt, % of GDP'),
    progress: (c) => <Progress c={c} />,
    cities: (c) => <CityMap first={c.first} values={c.values} names={names} picked={picked} onPick={pick} />,
    births: (c) => <Births c={c} names={names} picked={picked} />,
    spread: (c) => <Spread c={c} names={names} picked={picked} />,
    where: (c) => <Where c={c} />,
    money: (c) => <Money c={c} names={names} picked={picked} />,
    suicide: () => plot('suicide', 'Income per person', 'Suicides per 100,000 people', { yShow: (v) => plain(v, 0) }),
    partners: (c) => <Partners c={c} />,
    alone: () => plot('alone', 'Income per person', 'Homes with one person'),
    nordic: (c) => <Nordic c={c} names={names} picked={picked} />,
    groups: (c) => <Groups key={picked} c={c} names={names} picked={picked} plot={plot} />,
    matrix: (c) => <Matrix labels={c.labels} r={c.r} />,
    profile: (c) => <Profile c={c} names={names} picked={picked} />,
  }
  return (
    <main className="page atlas">
      <aside>
        <CountryPicker countries={all} value={picked} label="Mark a country" onPick={pick} />
        <nav aria-label="Charts">
          {PARTS.map(([part, list]) => (
            <div key={part}><h2>{part}</h2>{list.map(([id, name]) => <a key={id} href={`#${id}`} onClick={(e) => { e.preventDefault(); jump(id) }}>{name}</a>)}</div>
          ))}
        </nav>
        <div className="jump">
          <Select label="Go to a chart" value="" onChange={jump}>
            <option value="" disabled>Choose</option>
            {PARTS.map(([part, list]) => <optgroup key={part} label={part}>{list.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</optgroup>)}
          </Select>
        </div>
      </aside>
      <div>
        <h1>The world in {PARTS.reduce((a, p) => a + p[1].length, 0)} charts</h1>
        {PARTS.flatMap(([, list]) => list).map(([id]) => (
          <section key={id} id={id}>
            <h2>{data[id].title}</h2>
            <p>{data[id].text}</p>
            <div className="draw">{draw[id](data[id])}</div>
          </section>
        ))}
      </div>
    </main>
  )
}
