import { useEffect, useState } from 'react'
import { ACTIVITIES, HISTORY_KINDS, entryText } from './activities.js'
import { loadHistory } from './db.js'
import { PEOPLE, addDays, berlinNow, daysBetween, formatDay } from './utils.js'

const RANGES = [7, 14, 30]

export default function History({ person, showToast }) {
  const [days, setDays] = useState(14)
  const [entries, setEntries] = useState(null)
  const today = berlinNow().date
  const from = addDays(today, -(days - 1))

  useEffect(() => {
    let stale = false
    setEntries(null)
    loadHistory(person, HISTORY_KINDS, from)
      .then((data) => { if (!stale) setEntries(data) })
      .catch((e) => {
        if (stale) return
        showToast(`Laden fehlgeschlagen: ${e.message}`, true)
        setEntries([])
      })
    return () => { stale = true }
  }, [person, from, showToast])

  return (
    <>
      <h2 className="who">Verlauf von {PEOPLE[person].name}</h2>
      <div className="filters">
        {RANGES.map((n) => (
          <button key={n} className={`filter ${days === n ? 'active' : ''}`} onClick={() => setDays(n)}>
            {n} Tage
          </button>
        ))}
      </div>
      {!entries ? (
        <p className="muted">Lädt …</p>
      ) : (
        HISTORY_KINDS.map((k) => (
          <Timeline key={k} kind={k} entries={entries.filter((e) => e.kind === k)} from={from} days={days} />
        ))
      )}
    </>
  )
}

const W = 340
const LEFT = 98
const RIGHT = 8
const ROW = 26
const AXIS = 20

const shortDate = (iso) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.`

// Punkt-Zeitleiste: waagrecht die Zeit, eine Zeile pro Auswahl, ein Punkt pro Eintrag.
function Timeline({ kind, entries, from, days }) {
  const [picked, setPicked] = useState(null)
  const { label, icon, chart } = ACTIVITIES[kind]
  const plotW = W - LEFT - RIGHT
  const dayW = plotW / days
  const height = chart.length * ROW

  const dots = entries.flatMap((e) => {
    const [h, m] = e.entry_time.split(':').map(Number)
    const x = LEFT + (daysBetween(from, e.entry_date) + (h * 60 + m) / 1440) * dayW
    return (e.choices ?? []).flatMap((choice) => {
      const row = chart.findIndex(([value]) => value === choice)
      if (row < 0 || x < LEFT || x > W - RIGHT) return []
      return [{ key: `${e.id}-${choice}`, x, y: row * ROW + ROW / 2, entry: e }]
    })
  })

  const ticks = [0, Math.floor(days / 2), days - 1]
  const info = picked && entries.find((e) => e.id === picked)

  return (
    <section className="card">
      <h3>{icon} {label}</h3>
      {dots.length === 0 ? (
        <p className="muted">Keine Einträge in diesem Zeitraum.</p>
      ) : (
        <>
          <svg className="timeline" viewBox={`0 0 ${W} ${height + AXIS}`} role="img" aria-label={`Verlauf ${label}`}>
            {chart.map(([value, short], i) => (
              <g key={value}>
                <line x1={LEFT} x2={W - RIGHT} y1={i * ROW + ROW / 2} y2={i * ROW + ROW / 2} />
                <text x={0} y={i * ROW + ROW / 2 + 4}>{short ?? value}</text>
              </g>
            ))}
            {ticks.map((t) => (
              <text key={t} x={LEFT + (t + 0.5) * dayW} y={height + 14} textAnchor={t === days - 1 ? 'end' : 'middle'}>
                {shortDate(addDays(from, t))}
              </text>
            ))}
            {dots.map((d) => (
              <g key={d.key} onClick={() => setPicked(d.entry.id)} onMouseEnter={() => setPicked(d.entry.id)}>
                <circle className="hit" cx={d.x} cy={d.y} r={11} />
                <circle className={`dot ${picked === d.entry.id ? 'picked' : ''}`} cx={d.x} cy={d.y} r={5} />
              </g>
            ))}
          </svg>
          <p className="muted hint">
            {info
              ? `${formatDay(info.entry_date)}, ${info.entry_time.slice(0, 5)} · ${entryText(info)}`
              : 'Punkt antippen für Details'}
          </p>
        </>
      )}
    </section>
  )
}
