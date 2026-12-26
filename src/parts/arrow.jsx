import React, { useCallback, useRef, useState } from 'react'

// One country's move: a thin tail at the start that grows into a head at the end.
export function arrowPath(dx, dy, head = 11) {
  const len = Math.hypot(dx, dy) || 0.01
  const [ux, uy] = [dx / len, dy / len]
  const h = Math.min(head, len * 0.6)
  const half = h * 0.52
  const shaft = h * 0.17
  const tail = Math.min(0.5, shaft)
  const at = (along, side) => `${(ux * along - uy * side).toFixed(2)} ${(uy * along + ux * side).toFixed(2)}`
  return `M${at(0, tail)}L${at(len - h, shaft)}L${at(len - h * 1.12, half)}L${at(len, 0)}L${at(len - h * 1.12, -half)}L${at(len - h, -shaft)}L${at(0, -tail)}Z`
}

export function Mark({ dx = 0, dy = -14, tone = '', size = 18, head = 9 }) {
  return (
    <svg className={`mark ${tone}`} width={size} height={size} viewBox="-10 -10 20 20" aria-hidden="true">
      <path transform={`translate(${-dx / 2} ${-dy / 2})`} d={arrowPath(dx, dy, head)} />
    </svg>
  )
}

export function useSize() {
  const watch = useRef(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  const ref = useCallback((el) => {
    watch.current?.disconnect()
    if (!el) return
    const read = () => setSize({ w: el.clientWidth, h: el.clientHeight })
    read()
    watch.current = new ResizeObserver(read)
    watch.current.observe(el)
  }, [])
  return [ref, size]
}
