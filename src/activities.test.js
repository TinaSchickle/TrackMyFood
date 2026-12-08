import { describe, expect, it } from 'vitest'
import { ACTIVITIES, HISTORY_KINDS, TILES, buildRows, entryText, toggleChoice } from './activities.js'
import { addDays, daysBetween } from './utils.js'

describe('Aktivitäten', () => {
  it('jede Auswahl hat genau eine Zeile im Verlauf', () => {
    for (const a of Object.values(ACTIVITIES)) {
      if (!a.options) continue
      expect(a.chart.map(([v]) => v).sort()).toEqual([...a.options].sort())
    }
  })
  it('alle Arten der Kacheln und des Verlaufs sind definiert', () => {
    for (const k of [...TILES.flatMap((t) => t.kinds), ...HISTORY_KINDS]) expect(ACTIVITIES[k]).toBeDefined()
  })
  it('Tagesbeobachtung speichert nur ausgefüllte Teile', () => {
    const kinds = ['muedigkeit', 'konzentration', 'haut']
    expect(buildRows(kinds, {})).toBeNull()
    expect(buildRows(kinds, { haut: { choices: ['Rein'], text: 'alt' } })).toEqual([
      { kind: 'haut', choices: ['Rein'], text: '' },
    ])
    expect(buildRows(kinds, { haut: { choices: ['Rein'] }, konzentration: { choices: ['Sonstiges'] } })).toBeNull()
  })
  it('Essen braucht Text', () => {
    expect(buildRows(['essen'], { essen: { text: '  ' } })).toBeNull()
    expect(buildRows(['essen'], { essen: { text: ' Müsli ' } })).toEqual([{ kind: 'essen', text: 'Müsli' }])
  })
  it('Einfach- und Mehrfachauswahl', () => {
    expect(toggleChoice(['Hart'], 'Weich', false)).toEqual(['Weich'])
    expect(toggleChoice(['Dunkel'], 'Geruch', true)).toEqual(['Dunkel', 'Geruch'])
    expect(toggleChoice(['Dunkel'], 'Dunkel', true)).toEqual([])
  })
  it('Anzeigetext', () => {
    expect(entryText({ choices: ['Dunkel', 'Geruch'], text: '' })).toBe('Dunkel, Geruch')
    expect(entryText({ choices: ['Sonstiges'], text: 'x' })).toBe('Sonstiges – x')
    expect(entryText({ text: 'Müsli' })).toBe('Müsli')
  })
  it('Datumsrechnung über Monats- und Jahresgrenzen', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2026-12-08', -13)).toBe('2026-11-25')
    expect(daysBetween('2026-11-25', '2026-12-08')).toBe(13)
  })
})
