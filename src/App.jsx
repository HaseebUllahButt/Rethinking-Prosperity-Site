import React, { Suspense, lazy, useEffect, useState } from 'react'
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { Mark } from './parts/arrow.jsx'
import Story from './pages/Story.jsx'

const Charts = lazy(() => import('./pages/Charts.jsx'))
const Countries = lazy(() => import('./pages/Countries.jsx'))
const Country = lazy(() => import('./pages/Country.jsx'))
const Explore = lazy(() => import('./pages/Explore.jsx'))

function ThemeButton() {
  const [theme, setTheme] = useState(document.documentElement.dataset.theme)
  const next = theme === 'dark' ? 'light' : 'dark'
  const change = () => {
    document.documentElement.dataset.theme = next
    try { localStorage.setItem('theme', next) } catch { /* private window: the choice lasts until the page closes */ }
    setTheme(next)
  }
  return (
    <button type="button" className="theme" aria-label={`Use the ${next} theme`} onClick={change}>
      <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
        <circle cx="10" cy="10" r="7.5" /><path d="M10 2.5a7.5 7.5 0 0 1 0 15Z" />
      </svg>
    </button>
  )
}

export default function App() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
    const page = { charts: 'Charts', countries: 'Countries', explore: 'Compare' }[pathname.split('/')[1]]
    document.title = page ? `${page} | Rethinking Prosperity` : 'Rethinking Prosperity'
  }, [pathname])
  return (
    <>
      <header className="top">
        <Link to="/" className="brand"><Mark dx={13} dy={-13} tone="worse" size={22} head={10} />Rethinking Prosperity</Link>
        <nav aria-label="Pages">
          <NavLink to="/charts">Charts</NavLink>
          <NavLink to="/countries">Countries</NavLink>
          <NavLink to="/explore">Compare</NavLink>
          <a href="/data/paper.pdf">Paper</a>
          <ThemeButton />
        </nav>
      </header>
      <Suspense fallback={<main className="waiting" aria-busy="true" />}>
        <Routes>
          <Route path="/" element={<Story />} />
          <Route path="/charts" element={<Charts />} />
          <Route path="/countries" element={<Countries />} />
          <Route path="/countries/:code" element={<Country />} />
          <Route path="/explore" element={<Explore />} />
          <Route path="*" element={<main className="waiting"><div><p>This page does not exist.</p><Link className="button" to="/">Go to the story</Link></div></main>} />
        </Routes>
      </Suspense>
    </>
  )
}
