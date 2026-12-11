import { useEffect, useState } from 'react'
import { PEOPLE, berlinNow } from './utils.js'

export function useBerlinNow() {
  const [now, setNow] = useState(berlinNow())
  useEffect(() => {
    const t = setInterval(() => setNow(berlinNow()), 20000)
    return () => clearInterval(t)
  }, [])
  return now
}

export function Topbar({ person, people = Object.values(PEOPLE), onSwitch, onHome }) {
  return (
    <header className="topbar">
      <button className="icon-btn" onClick={onHome} aria-label="Zum Start">⌂</button>
      <div className="switch" role="tablist">
        {people.map((p) => (
          <button
            key={p.id}
            role="tab"
            aria-selected={p.id === person}
            className={`switch-btn ${p.id} ${p.id === person ? 'active' : ''}`}
            onClick={() => p.id !== person && onSwitch(p.id)}
          >
            {p.name}
          </button>
        ))}
      </div>
    </header>
  )
}
