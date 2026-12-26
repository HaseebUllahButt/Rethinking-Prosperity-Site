import React, { useState } from 'react'
import { useSize } from './arrow.jsx'

export function strength(r) {
  const size = Math.abs(r)
  if (size < 0.2) return 'No clear link'
  const word = size < 0.4 ? 'Weak link' : size < 0.7 ? 'Clear link' : 'Strong link'
  return `${word}: ${r > 0 ? 'both are high together' : 'one is high where the other is low'}`
}
const SHORT = { 'Wealth of richest tenth': 'Top wealth', 'Someone to count on': 'Support' }
const number = (r) => r.toFixed(2).replace('-', '−')

export default function Matrix({ labels, r }) {
  const [ref, { w }] = useSize()
  const [on, setOn] = useState([2, 0])
  const small = w < 640
  const side = small ? 138 : 190
  const head = small ? 24 : 118
  const cell = Math.max(1, Math.min(46, (w - side - (small ? 2 : 76)) / labels.length))
  const pick = (e) => {
    const box = e.currentTarget.getBoundingClientRect()
    const [j, i] = [Math.floor((e.clientX - box.left - side) / cell), Math.floor((e.clientY - box.top - head) / cell)]
    if (i >= 0 && j >= 0 && i < labels.length && j < labels.length && i !== j) setOn([i, j])
  }
  const [i, j] = on
  return (
    <div className="matrix" ref={ref}>
      <p className="verdict" aria-live="polite"><b>{labels[i]} and {labels[j].toLowerCase()}: {number(r[i][j])}</b> {strength(r[i][j])}.</p>
      {w > 0 && (
        <svg width={w} height={head + cell * labels.length + 2} role="img" aria-label="How strongly each pair of measures goes together" onPointerMove={(e) => e.pointerType === 'mouse' && pick(e)} onClick={pick}>
          {labels.map((l, a) => (
            <g key={l} className={a === i || a === j ? 'on' : ''}>
              <text x={side - 8} y={head + cell * (a + 0.5)} dy="0.32em" textAnchor="end">{small ? `${SHORT[l] ?? l} ${a + 1}` : l}</text>
              {small
                ? <text x={side + cell * (a + 0.5)} y={head - 7} textAnchor="middle" style={{ fontSize: 11 }}>{a + 1}</text>
                : <text transform={`translate(${side + cell * (a + 0.5)} ${head - 8}) rotate(-45)`}>{l}</text>}
            </g>
          ))}
          {r.flatMap((row, a) => row.map((v, b) => a !== b && v != null && (
            <rect key={`${a}-${b}`} x={side + cell * b + 1} y={head + cell * a + 1} width={cell - 2} height={cell - 2} rx="2"
              style={{ fill: `color-mix(in srgb, var(${v > 0 ? '--better' : '--worse'}) ${Math.round(Math.abs(v) * 100)}%, var(--raised))` }} />
          )))}
          <rect className="ring" x={side + cell * j} y={head + cell * i} width={cell} height={cell} rx="3" />
        </svg>
      )}
      <p className="scale"><span>−1 opposite</span><i style={{ background: 'linear-gradient(90deg, var(--worse), var(--raised), var(--better))' }} /><span>1 together</span></p>
    </div>
  )
}
