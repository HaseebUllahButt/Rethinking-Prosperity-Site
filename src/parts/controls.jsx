import React, { useId, useState } from 'react'

const plain = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export const matches = (name, text) => plain(name).includes(plain(text.trim()))

export function CountryPicker({ countries, value, onPick, label = 'Find a country', up = false }) {
  const id = useId()
  const [text, setText] = useState(null)
  const [at, setAt] = useState(0)
  const chosen = countries.find((c) => c.c === value)
  const typed = text ?? chosen?.n ?? ''
  const open = text !== null
  const list = open
    ? countries.filter((c) => matches(c.n, text)).sort((a, b) => plain(b.n).startsWith(plain(text)) - plain(a.n).startsWith(plain(text))).slice(0, 6)
    : []

  const pick = (c) => {
    setText(null)
    onPick(c)
  }
  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      setAt((i) => (i + (e.key === 'ArrowDown' ? 1 : list.length - 1)) % Math.max(1, list.length))
    } else if (e.key === 'Enter' && list[at]) {
      e.preventDefault()
      pick(list[at].c)
    } else if (e.key === 'Escape') {
      setText(null)
    }
  }

  return (
    <div className={up ? 'picker up' : 'picker'}>
      <input
        type="text" role="combobox" aria-label={label} placeholder={label} autoComplete="off" spellCheck="false"
        aria-expanded={open} aria-controls={id} aria-activedescendant={open && list[at] ? `${id}-${list[at].c}` : undefined}
        value={typed}
        onFocus={(e) => e.target.select()}
        onChange={(e) => { setText(e.target.value); setAt(0) }}
        onKeyDown={onKeyDown}
        onBlur={() => setText(null)}
      />
      {value && !open && (
        <button type="button" className="clear" aria-label="Clear the country" onClick={() => pick(null)}>
          <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M1 1 11 11M11 1 1 11" /></svg>
        </button>
      )}
      {open && (
        <ul id={id} role="listbox">
          {list.map((c, i) => (
            <li key={c.c} id={`${id}-${c.c}`} role="option" aria-selected={i === at} onPointerDown={(e) => { e.preventDefault(); pick(c.c) }}>
              {c.n}
            </li>
          ))}
          {!list.length && <li className="none">No country with that name</li>}
        </ul>
      )}
    </div>
  )
}

export function Choice({ options, value, onChange, label }) {
  return (
    <div className="choice" role="group" aria-label={label}>
      {options.map(([key, name]) => (
        <button key={key} type="button" aria-pressed={key === value} onClick={() => onChange(key)}>{name}</button>
      ))}
    </div>
  )
}

export function Select({ label, value, onChange, children }) {
  return (
    <label className="select">
      <span>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>{children}</select>
    </label>
  )
}

export function MeasureOptions({ measures }) {
  return [...new Set(measures.map((m) => m.topic))].map((t) => (
    <optgroup key={t} label={t}>
      {measures.filter((m) => m.topic === t).map((m) => <option key={m.key} value={m.key}>{m.name}</option>)}
    </optgroup>
  ))
}

export function Waiting({ failed, retry }) {
  return (
    <main className="waiting" aria-busy={!failed}>
      {failed && (
        <div role="alert">
          <p>The data did not load.</p>
          <button type="button" className="button" onClick={retry}>Try again</button>
        </div>
      )}
    </main>
  )
}
