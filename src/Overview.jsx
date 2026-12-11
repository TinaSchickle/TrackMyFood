import { useCallback, useEffect, useState } from 'react'
import { ACTIVITIES, KIND_LABEL, OTHER, entryText, toggleChoice } from './activities.js'
import { deleteEntry, loadCycles, loadEntries, updateEntry } from './db.js'
import { PEOPLE, cycleDay, formatDay } from './utils.js'

export default function Overview({ person, showToast }) {
  const [cycles, setCycles] = useState([])
  useEffect(() => {
    if (person !== 'tina') return
    loadCycles().then(setCycles).catch((e) => showToast(`Zyklen laden fehlgeschlagen: ${e.message}`, true))
  }, [person, showToast])

  return (
    <>
      <h2 className="who">Übersicht von {PEOPLE[person].name}</h2>
      <EntryList person={person} cycles={cycles} showToast={showToast} />
    </>
  )
}

export function EntryList({ person, cycles, version, showToast }) {
  const [entries, setEntries] = useState(null)
  const [editing, setEditing] = useState(null)
  const starts = cycles.map((c) => c.start_date)

  const load = useCallback(async () => {
    try { setEntries(await loadEntries(person)) }
    catch (e) { showToast(`Laden fehlgeschlagen: ${e.message}`, true); setEntries([]) }
  }, [person, showToast])
  useEffect(() => { load() }, [load, version])

  if (!entries) return <p className="muted">Lädt …</p>

  const days = []
  for (const e of entries) {
    const last = days[days.length - 1]
    if (last && last.date === e.entry_date) last.items.push(e)
    else days.push({ date: e.entry_date, items: [e] })
  }

  const remove = async (e) => {
    if (!window.confirm('Eintrag löschen?')) return
    try { await deleteEntry(e.id); await load(); showToast('Eintrag gelöscht') }
    catch (err) { showToast(`Löschen fehlgeschlagen: ${err.message}`, true) }
  }

  const saveEdit = async (e, fields) => {
    try { await updateEntry(e.id, fields); setEditing(null); await load(); showToast('Änderung gespeichert') }
    catch (err) { showToast(`Speichern fehlgeschlagen: ${err.message}`, true) }
  }

  return (
    <>
      {days.length === 0 && <p className="muted">Noch keine Einträge.</p>}
      {days.map((d) => {
        const cd = person === 'tina' ? cycleDay(d.date, starts) : null
        return (
          <section key={d.date} className="day">
            <h3>
              {formatDay(d.date)}
              {cd && <span className="muted"> · Zyklustag {cd}</span>}
            </h3>
            {d.items.map((e) =>
              editing === e.id ? (
                <EditRow key={e.id} entry={e} onSave={(f) => saveEdit(e, f)} onCancel={() => setEditing(null)} />
              ) : (
                <article key={e.id} className={`item ${e.kind}`}>
                  <div className="item-head">
                    <span className="time">{e.entry_time.slice(0, 5)}</span>
                    <span className={`badge ${e.kind}`}>{KIND_LABEL[e.kind]}</span>
                    <span className="spacer" />
                    <button className="text-btn" onClick={() => setEditing(e.id)}>Bearbeiten</button>
                    <button className="text-btn danger" onClick={() => remove(e)}>Löschen</button>
                  </div>
                  <p className="item-text">{entryText(e)}</p>
                </article>
              )
            )}
          </section>
        )
      })}
    </>
  )
}

function EditRow({ entry, onSave, onCancel }) {
  const activity = entry.choices ? ACTIVITIES[entry.kind] : null
  const [text, setText] = useState(entry.text)
  const [choices, setChoices] = useState(entry.choices ?? [])
  const [date, setDate] = useState(entry.entry_date)
  const [time, setTime] = useState(entry.entry_time.slice(0, 5))
  const needsText = !activity || choices.includes(OTHER)
  const valid = date && time && (!activity || choices.length > 0) && (!needsText || text.trim())

  const save = () =>
    onSave({
      text: needsText ? text.trim() : '',
      entry_date: date,
      entry_time: time,
      ...(activity && { choices }),
    })

  return (
    <div className="item editing">
      <strong>{KIND_LABEL[entry.kind]} bearbeiten</strong>
      <div className="row">
        <label className="field grow"><span>Datum</span>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
        <label className="field grow"><span>Uhrzeit</span>
          <input type="time" value={time} onChange={(e) => setTime(e.target.value)} /></label>
      </div>
      {activity && (
        <div className="options" role="group" aria-label={activity.label}>
          {activity.options.map((o) => (
            <button
              type="button"
              key={o}
              aria-pressed={choices.includes(o)}
              className={`option ${choices.includes(o) ? 'active' : ''}`}
              onClick={() => setChoices((c) => toggleChoice(c, o, activity.multi))}
            >
              {o}
            </button>
          ))}
        </div>
      )}
      {needsText && (
        <label className="field"><span>{activity ? 'Sonstiges' : 'Text'}</span>
          <textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} /></label>
      )}
      <div className="row">
        <button className="btn" disabled={!valid} onClick={save}>Speichern</button>
        <button className="text-btn" onClick={onCancel}>Abbrechen</button>
      </div>
    </div>
  )
}
