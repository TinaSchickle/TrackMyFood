import { useCallback, useEffect, useState } from 'react'
import {
  addCycle, deleteCycle, loadCycles, saveEntries, supabase,
} from './db.js'
import Activity from './Activity.jsx'
import History from './History.jsx'
import Overview, { EntryList } from './Overview.jsx'
import { KIND_LABEL } from './activities.js'
import { Topbar, useBerlinNow } from './shared.jsx'
import { DEFAULT_PRESETS, PEOPLE, appendPreset, berlinNow, cycleDay, formatDay } from './utils.js'

function loadPresets() {
  try {
    const saved = JSON.parse(localStorage.getItem('tmf-presets'))
    if (Array.isArray(saved) && saved.length) return saved
  } catch { /* ignorieren */ }
  return DEFAULT_PRESETS
}

function loadLastPerson() {
  try {
    if (PEOPLE[localStorage.getItem('tmf-person')]) return localStorage.getItem('tmf-person')
  } catch { /* ignorieren */ }
  return 'tina'
}

// Die Tagebuch-Ansichten "Tina" und "Pascal" sind vorerst deaktiviert.
const SHOW_DIARY = false

export default function App() {
  const [screen, setScreen] = useState(null) // null | 'diary' | 'activity' | 'history' | 'overview'
  const [person, setPersonState] = useState(loadLastPerson)
  const setPerson = (p) => {
    setPersonState(p)
    try { localStorage.setItem('tmf-person', p) } catch { /* ignorieren */ }
  }
  const [toast, setToast] = useState(null)
  const [saved, setSaved] = useState(false)

  const showToast = useCallback((msg, error = false) => {
    setToast({ msg, error, id: Date.now() })
  }, [])
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 3500)
    return () => clearTimeout(t)
  }, [toast])

  if (!supabase) {
    return (
      <main className="start">
        <h1>TrackMyFood</h1>
        <p className="error-box">
          Supabase ist nicht konfiguriert (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY fehlen).
        </p>
      </main>
    )
  }

  return (
    <>
      {screen === null && (
        <Start
          onPerson={(p) => { setPerson(p); setScreen('diary') }}
          onScreen={(s) => { if (s === 'activity') setPerson('tina'); setScreen(s) }}
        />
      )}
      {screen && (
        <div className={`shell ${person}`}>
          <Topbar
            person={person}
            // Aktivität ist vorerst nur für Tina
            people={screen === 'activity' ? [PEOPLE.tina] : undefined}
            onSwitch={setPerson}
            onHome={() => setScreen(null)}
          />
          <main className="content">
            {screen === 'diary' && <PersonView key={person} person={person} showToast={showToast} />}
            {screen === 'activity' && (
              <Activity
                key={person}
                person={person}
                showToast={showToast}
                onSaved={() => { setScreen('overview'); setSaved(true) }}
              />
            )}
            {screen === 'overview' && <Overview key={person} person={person} showToast={showToast} />}
            {screen === 'history' && <History key={person} person={person} showToast={showToast} />}
          </main>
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
      {toast && (
        <div className={`toast ${toast.error ? 'toast-error' : ''}`} role="status" key={toast.id}>
          {toast.msg}
        </div>
      )}
    </>
  )
}

function Start({ onPerson, onScreen }) {
  return (
    <main className="start">
      <img className="logo" src="./icons/logo.png" alt="TrackMyFood – Track Food & Health" />
      {SHOW_DIARY && (
        <>
          <button className="big-btn tina" onClick={() => onPerson('tina')}>Tina</button>
          <button className="big-btn pascal" onClick={() => onPerson('pascal')}>Pascal</button>
        </>
      )}
      <button className="big-btn activity" onClick={() => onScreen('activity')}>Aktivität</button>
      <button className="big-btn history" onClick={() => onScreen('history')}>Verlauf</button>
      <button className="big-btn overview" onClick={() => onScreen('overview')}>Übersicht</button>
    </main>
  )
}

function PersonView({ person, showToast }) {
  const [view, setView] = useState('input')
  const [cycles, setCycles] = useState([])
  const [listVersion, setListVersion] = useState(0)
  const info = PEOPLE[person]

  const refreshCycles = useCallback(async () => {
    if (person !== 'tina') return
    try { setCycles(await loadCycles()) } catch (e) { showToast(`Zyklen laden fehlgeschlagen: ${e.message}`, true) }
  }, [person, showToast])
  useEffect(() => { refreshCycles() }, [refreshCycles])

  const onSaved = (msg) => {
    showToast(msg)
    setListVersion((v) => v + 1)
  }

  return (
    <>
      <h2 className="who">Eintrag für {info.name}</h2>

      {view === 'input' ? (
        <>
          {person === 'tina' && (
            <CycleBox cycles={cycles} refresh={refreshCycles} showToast={showToast} />
          )}
          <EntryForm kind="essen" person={person} onSaved={onSaved} showToast={showToast} />
          <EntryForm kind="beobachtung" person={person} onSaved={onSaved} showToast={showToast} />
          <button className="link-btn" onClick={() => setView('list')}>
            Meine Einträge ansehen →
          </button>
        </>
      ) : (
        <>
          <button className="link-btn" onClick={() => setView('input')}>← Zurück zur Eingabe</button>
          <EntryList
            person={person}
            cycles={cycles}
            version={listVersion}
            showToast={showToast}
          />
        </>
      )}
    </>
  )
}

function CycleBox({ cycles, refresh, showToast }) {
  const now = useBerlinNow()
  const [open, setOpen] = useState(false)
  const [date, setDate] = useState(now.date)
  const [busy, setBusy] = useState(false)
  const starts = cycles.map((c) => c.start_date)
  const day = cycleDay(now.date, starts)
  const latest = cycles[0]

  const save = async () => {
    if (busy || !date) return
    setBusy(true)
    try {
      await addCycle(date)
      await refresh()
      setOpen(false)
      showToast('Neuer Zyklus gespeichert')
    } catch (e) {
      showToast(`Speichern fehlgeschlagen: ${e.message}`, true)
    } finally { setBusy(false) }
  }

  const undo = async () => {
    if (!latest || !window.confirm('Letzten Zyklusstart wirklich löschen?')) return
    try { await deleteCycle(latest.id); await refresh(); showToast('Zyklusstart gelöscht') }
    catch (e) { showToast(`Löschen fehlgeschlagen: ${e.message}`, true) }
  }

  return (
    <section className="card cycle-card">
      <div className="cycle-info">
        {day ? <strong>Zyklustag {day}</strong> : <strong>Noch kein Zyklus erfasst</strong>}
        {latest && <span className="muted"> · Start {formatDay(latest.start_date)}</span>}
      </div>
      {!open ? (
        <div className="row">
          <button className="btn secondary" onClick={() => { setDate(now.date); setOpen(true) }}>
            Neuer Zyklus hat begonnen
          </button>
          {latest && <button className="text-btn" onClick={undo}>Rückgängig</button>}
        </div>
      ) : (
        <div className="row">
          <label className="field grow">
            <span>Beginn</span>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
          <button className="btn" disabled={busy} onClick={save}>Speichern</button>
          <button className="text-btn" onClick={() => setOpen(false)}>Abbrechen</button>
        </div>
      )}
    </section>
  )
}

function EntryForm({ kind, person, onSaved, showToast }) {
  const now = useBerlinNow()
  const other = PEOPLE[PEOPLE[person].other]
  const [text, setText] = useState('')
  const [date, setDate] = useState(null) // null = automatisch "heute"
  const [time, setTime] = useState(null) // null = automatisch "jetzt"
  const [link, setLink] = useState(false)
  const [busy, setBusy] = useState(false)
  const [presets, setPresets] = useState(loadPresets)
  const [editPresets, setEditPresets] = useState(false)

  const shownDate = date ?? now.date
  const shownTime = time ?? now.time

  const submit = async (e) => {
    e.preventDefault()
    const clean = text.trim()
    if (!clean || busy) return
    setBusy(true)
    const cur = berlinNow()
    const entry_date = date ?? cur.date
    const entry_time = time ?? cur.time
    const link_id = link ? crypto.randomUUID() : null
    const rows = [{ person, kind, text: clean, entry_date, entry_time, link_id }]
    if (link) rows.push({ person: other.id, kind, text: clean, entry_date, entry_time, link_id })
    try {
      await saveEntries(rows)
      setText(''); setDate(null); setTime(null); setLink(false)
      onSaved(`${KIND_LABEL[kind]} erfolgreich gespeichert`)
    } catch (err) {
      showToast(`Speichern fehlgeschlagen: ${err.message}`, true)
    } finally { setBusy(false) }
  }

  const savePresets = (raw) => {
    const list = raw.split('\n').map((s) => s.trim()).filter(Boolean)
    const next = list.length ? list : DEFAULT_PRESETS
    setPresets(next)
    try { localStorage.setItem('tmf-presets', JSON.stringify(next)) } catch { /* ignorieren */ }
  }

  return (
    <form className="card" onSubmit={submit}>
      <h3>{kind === 'essen' ? '🍽️ Essen' : '🩺 Beobachtung'}</h3>

      <div className="row">
        <label className="field grow">
          <span>Datum</span>
          <input type="date" value={shownDate} onChange={(e) => setDate(e.target.value || null)} />
        </label>
        <label className="field grow">
          <span>Uhrzeit</span>
          <input type="time" value={shownTime} onChange={(e) => setTime(e.target.value || null)} />
        </label>
      </div>

      {kind === 'beobachtung' && (
        <div className="chips">
          {presets.map((p) => (
            <button type="button" key={p} className="chip" onClick={() => setText((t) => appendPreset(t, p))}>
              {p}
            </button>
          ))}
          <button type="button" className="chip chip-edit" onClick={() => setEditPresets((v) => !v)}>
            ✎
          </button>
        </div>
      )}
      {kind === 'beobachtung' && editPresets && (
        <label className="field">
          <span>Voreingaben (eine pro Zeile, nur auf diesem Gerät)</span>
          <textarea rows={5} defaultValue={presets.join('\n')} onBlur={(e) => savePresets(e.target.value)} />
        </label>
      )}

      <label className="field">
        <span>{kind === 'essen' ? 'Was hast du gegessen?' : 'Was hast du beobachtet?'}</span>
        <textarea
          rows={3}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={kind === 'essen' ? 'z. B. Haferflocken mit Banane' : 'z. B. Blähung stark'}
        />
      </label>

      <label className="check">
        <input type="checkbox" checked={link} onChange={(e) => setLink(e.target.checked)} />
        auch bei {other.name} eintragen
      </label>

      <button className="btn" type="submit" disabled={busy || !text.trim()}>
        {busy ? 'Speichert …' : 'Speichern'}
      </button>
    </form>
  )
}
