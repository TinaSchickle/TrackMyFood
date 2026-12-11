import { useState } from 'react'
import { addCycle, deleteCycle } from './db.js'
import { useBerlinNow } from './shared.jsx'
import { cycleDay, formatDay } from './utils.js'

export default function CycleBox({ cycles, refresh, showToast }) {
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
