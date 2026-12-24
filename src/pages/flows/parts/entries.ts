/**
 * How the parts screen stores what she enters (AttemptFinal.polyEntries), and the small edits its buttons make. The
 * grader reads the same record (content/parts/read.ts); docs/progress/parts-kit.md has the table.
 */
import type { Part, PartEntries } from '@/content/parts/types'

export type PartOf<K extends Part['kind']> = Extract<Part, { kind: K }>

/** The key of one box of a part with several. */
export function boxKey(partId: string, boxId: string): string {
  return `${partId}.${boxId}`
}

/** This part's own entries as one string: the same answer checked twice is one attempt. */
export function signature(part: Part, entries: PartEntries): string {
  return Object.entries(entries)
    .filter(([key]) => key === part.id || key.startsWith(`${part.id}.`))
    .map(([key, value]) => `${key}=${value.replace(/\s+/g, ' ').trim()}`)
    .sort()
    .join('|')
}

// ---- a list of ids (choose all, put in order) ----------------------------------------------------------------------

export function readIds(value: string | undefined): string[] {
  return (value ?? '').split(',').map((s) => s.trim()).filter(Boolean)
}

/** Choose all: the id in or out, the list kept in the order the choices are shown. */
export function toggleChoice(value: string | undefined, id: string, shown: readonly string[]): string {
  const now = new Set(readIds(value))
  if (now.has(id)) now.delete(id)
  else now.add(id)
  return shown.filter((x) => now.has(x)).join(',')
}

/** Put in order: a card not placed yet goes to the end; a placed one comes out and the ones after it move up. */
export function togglePlace(value: string | undefined, id: string): string {
  const now = readIds(value)
  return (now.includes(id) ? now.filter((x) => x !== id) : [...now, id]).join(',')
}

// ---- a measured number: two boxes, one stored text -----------------------------------------------------------------

const JOIN = ' x 10^'

/** The stored text split back into the two boxes (after a reload). The last "x 10^" is the one the boxes added. */
export function splitMeasured(text: string): { coefficient: string; power: string } {
  const at = text.lastIndexOf(JOIN)
  return at < 0 ? { coefficient: text, power: '' } : { coefficient: text.slice(0, at), power: text.slice(at + JOIN.length) }
}

// ---- a fraction of powers: where each species goes, and its exponent -----------------------------------------------

export type Place = 't' | 'b' | 'o'

export interface Placed {
  /** Null: she has not said yet. */
  place: Place | null
  /** As typed; blank reads as 1. */
  power: string
}

export function readPlaced(value: string | undefined): Placed {
  const place = value?.[0]
  return place === 't' || place === 'b' || place === 'o' ? { place, power: place === 'o' ? '' : value!.slice(1) } : { place: null, power: '' }
}

export function writePlaced({ place, power }: Placed): string {
  if (place === null) return ''
  return place === 'o' ? 'o' : `${place}${power.trim()}`
}

export interface FractionView {
  top: { text: string; power: string }[]
  bottom: { text: string; power: string }[]
}

/** The fraction as it stands: only what she has placed, a power of 1 left unwritten as in a book. */
export function fractionView(part: PartOf<'fraction'>, entries: PartEntries): FractionView {
  const view: FractionView = { top: [], bottom: [] }
  for (const s of part.species) {
    const { place, power } = readPlaced(entries[boxKey(part.id, s.id)])
    if (place !== 't' && place !== 'b') continue
    const shown = { text: s.text, power: power === '1' ? '' : power }
    if (place === 't') view.top.push(shown)
    else view.bottom.push(shown)
  }
  return view
}

/** The same fraction in words, for a screen reader: "[NH₃]² over [N₂] times [H₂]³". */
export function fractionWords(view: FractionView): string {
  const side = (list: FractionView['top']) => (list.length === 0 ? '1' : list.map((s) => (s.power ? `${s.text} to the power ${s.power}` : s.text)).join(' times '))
  if (view.top.length === 0 && view.bottom.length === 0) return 'nothing placed yet'
  return view.bottom.length === 0 ? side(view.top) : `${side(view.top)} over ${side(view.bottom)}`
}
