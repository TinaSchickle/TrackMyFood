// Aktivitäten: Auswahlmöglichkeiten (Reihenfolge der Buttons) und Zeilen im Verlauf.
// `chart` ist von oben nach unten sortiert; [gespeicherter Wert, kurze Achsenbeschriftung].
export const OTHER = 'Sonstiges'

export const ACTIVITIES = {
  essen: { label: 'Essen', icon: '🍽️' },
  stuhlgang: {
    label: 'Stuhlgang',
    icon: '💩',
    options: ['Extra hart', 'Hart', 'Durchfall', 'Weich', 'Mittel', OTHER],
    chart: [['Extra hart'], ['Hart'], ['Mittel'], ['Weich'], ['Durchfall'], [OTHER]],
  },
  blaehung: {
    label: 'Blähungen',
    icon: '💨',
    options: ['Leicht direkt nach Essen', 'Stark direkt nach Essen', 'Leicht', 'Mittel', 'Stark', OTHER],
    chart: [
      ['Stark'], ['Mittel'], ['Leicht'],
      ['Stark direkt nach Essen', 'Stark n. Essen'],
      ['Leicht direkt nach Essen', 'Leicht n. Essen'],
      [OTHER],
    ],
  },
  pinkeln: {
    label: 'Pinkeln',
    icon: '🚽',
    multi: true, // z. B. "Dunkel" und "Geruch" gleichzeitig
    options: ['War pinkeln', 'Hell', 'Normal', 'Dunkel', 'Geruch', OTHER],
    chart: [['Dunkel'], ['Normal'], ['Hell'], ['Geruch'], ['War pinkeln'], [OTHER]],
  },
  muedigkeit: {
    label: 'Müdigkeit',
    icon: '😴',
    options: ['Keine', 'Nachmittags tief', 'Ganztags tief', OTHER],
    chart: [['Ganztags tief'], ['Nachmittags tief', 'Nachm. tief'], ['Keine'], [OTHER]],
  },
  konzentration: {
    label: 'Konzentration',
    icon: '🧠',
    options: ['Top', 'Normal', 'Mies', 'Mies am Nachmittag', OTHER],
    chart: [['Top'], ['Normal'], ['Mies am Nachmittag', 'Mies nachm.'], ['Mies'], [OTHER]],
  },
  haut: {
    label: 'Haut',
    icon: '✨',
    options: ['Rein', 'Unrein', 'Extrem unrein', OTHER],
    chart: [['Extrem unrein'], ['Unrein'], ['Rein'], [OTHER]],
  },
}

// Kacheln unter "Aktivität"; jede erfasst eine oder mehrere Arten auf einmal.
export const TILES = [
  { id: 'essen', label: 'Essen', icon: '🍽️', kinds: ['essen'] },
  { id: 'stuhlgang', label: 'Stuhlgang', icon: '💩', kinds: ['stuhlgang'] },
  { id: 'blaehung', label: 'Blähungen', icon: '💨', kinds: ['blaehung'] },
  { id: 'pinkeln', label: 'Pinkeln', icon: '🚽', kinds: ['pinkeln'] },
  { id: 'tag', label: 'Tagesbeobachtung', icon: '📋', kinds: ['muedigkeit', 'konzentration', 'haut'] },
]

export const HISTORY_KINDS = ['stuhlgang', 'blaehung', 'pinkeln', 'muedigkeit', 'konzentration', 'haut']

// Eine Zeile pro ausgefüllter Art. `form` = { [kind]: { choices, text } }.
// Gibt null zurück, solange noch nichts oder bei "Sonstiges" kein Text ausgefüllt ist.
export function buildRows(kinds, form) {
  const rows = []
  for (const kind of kinds) {
    const { choices = [], text = '' } = form[kind] ?? {}
    const clean = text.trim()
    if (!ACTIVITIES[kind].options) {
      if (clean) rows.push({ kind, text: clean })
      continue
    }
    if (!choices.length) continue
    const other = choices.includes(OTHER)
    if (other && !clean) return null
    rows.push({ kind, choices, text: other ? clean : '' })
  }
  return rows.length ? rows : null
}

export const KIND_LABEL = {
  beobachtung: 'Beobachtung',
  ...Object.fromEntries(Object.entries(ACTIVITIES).map(([k, a]) => [k, a.label])),
}

// Auswahl antippen: bei Mehrfachauswahl umschalten, sonst ersetzen.
export function toggleChoice(current, option, multi) {
  if (current.includes(option)) return current.filter((o) => o !== option)
  return multi ? [...current, option] : [option]
}

// Anzeigetext eines Eintrags: Auswahl plus optionale Notiz.
export function entryText(e) {
  return [e.choices?.join(', '), e.text].filter(Boolean).join(' – ')
}
