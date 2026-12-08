import { useState } from 'react'
import { ACTIVITIES, OTHER, TILES, buildRows, toggleChoice } from './activities.js'
import { saveEntries } from './db.js'
import { useBerlinNow } from './shared.jsx'
import { PEOPLE, berlinNow } from './utils.js'

export default function Activity({ person, showToast }) {
  const [tile, setTile] = useState(null)
  const [saved, setSaved] = useState(false)

  return (
    <>
      <h2 className="who">Aktivität für {PEOPLE[person].name}</h2>
      {tile ? (
        <>
          <button className="link-btn" onClick={() => setTile(null)}>← Andere Aktivität</button>
          <ActivityForm
            key={tile.id}
            tile={tile}
            person={person}
            showToast={showToast}
            onSaved={() => { setTile(null); setSaved(true) }}
          />
        </>
      ) : (
        <div className="tiles">
          {TILES.map((t) => (
            <button key={t.id} className="tile" onClick={() => setTile(t)}>
              <span aria-hidden="true">{t.icon}</span>
              {t.label}
            </button>
          ))}
        </div>
      )}
      {saved && (
        <div className="overlay" onClick={() => setSaved(false)}>
          <div className="dialog" role="alertdialog" aria-label="Speichern erfolgreich">
            <strong>✓ Speichern erfolgreich</strong>
            <button className="btn" autoFocus onClick={() => setSaved(false)}>OK</button>
          </div>
        </div>
      )}
    </>
  )
}

function ActivityForm({ tile, person, onSaved, showToast }) {
  const other = PEOPLE[PEOPLE[person].other]
  const now = useBerlinNow()
  const [date, setDate] = useState(null) // null = automatisch "heute"
  const [time, setTime] = useState(null) // null = automatisch "jetzt"
  const [form, setForm] = useState({}) // { [kind]: { choices, text } }
  const [link, setLink] = useState(false)
  const [busy, setBusy] = useState(false)

  const filled = buildRows(tile.kinds, form)
  const update = (kind, fields) => setForm((f) => ({ ...f, [kind]: { ...f[kind], ...fields } }))

  const submit = async (e) => {
    e.preventDefault()
    if (!filled || busy) return
    setBusy(true)
    const cur = berlinNow()
    const rows = filled.flatMap((entry) => {
      const row = {
        ...entry,
        person,
        entry_date: date ?? cur.date,
        entry_time: time ?? cur.time,
        link_id: link ? crypto.randomUUID() : null,
      }
      return link ? [row, { ...row, person: other.id }] : [row]
    })
    try {
      await saveEntries(rows)
      onSaved()
    } catch (err) {
      showToast(`Speichern fehlgeschlagen: ${err.message}`, true)
      setBusy(false)
    }
  }

  return (
    <form className="card" onSubmit={submit}>
      <h3>{tile.icon} {tile.label}</h3>
      <div className="row">
        <label className="field grow">
          <span>Datum</span>
          <input type="date" value={date ?? now.date} onChange={(e) => setDate(e.target.value || null)} />
        </label>
        <label className="field grow">
          <span>Uhrzeit</span>
          <input type="time" value={time ?? now.time} onChange={(e) => setTime(e.target.value || null)} />
        </label>
      </div>

      {tile.kinds.map((kind) => {
        const activity = ACTIVITIES[kind]
        const { choices = [], text = '' } = form[kind] ?? {}
        return (
          <div key={kind} className="section">
            {tile.kinds.length > 1 && <h4>{activity.icon} {activity.label}</h4>}
            {activity.options && (
              <div className="options" role="group" aria-label={activity.label}>
                {activity.options.map((o) => (
                  <button
                    type="button"
                    key={o}
                    aria-pressed={choices.includes(o)}
                    className={`option ${choices.includes(o) ? 'active' : ''}`}
                    onClick={() => update(kind, { choices: toggleChoice(choices, o, activity.multi) })}
                  >
                    {o}
                  </button>
                ))}
              </div>
            )}
            {activity.multi && <p className="muted hint">Mehrfachauswahl möglich</p>}
            {(!activity.options || choices.includes(OTHER)) && (
              <label className="field">
                <span>{activity.options ? 'Sonstiges' : 'Was hast du gegessen?'}</span>
                <textarea rows={3} value={text} onChange={(e) => update(kind, { text: e.target.value })} />
              </label>
            )}
          </div>
        )
      })}

      <label className="check">
        <input type="checkbox" checked={link} onChange={(e) => setLink(e.target.checked)} />
        auch bei {other.name} eintragen
      </label>

      <button className="btn" type="submit" disabled={!filled || busy}>
        {busy ? 'Speichert …' : 'Speichern'}
      </button>
    </form>
  )
}
