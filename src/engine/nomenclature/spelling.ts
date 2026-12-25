/**
 * Slips of the finger in a name ("lithuim nitrate", "sulfur hexafluride"). A slip is not chemistry, so it is not an
 * attempt; everything that carries chemistry stays strict. A word of hers counts as misspelled only when it is no word of
 * chemistry itself (sulfite, heptafluoride, chlorous, and also words that a wrong rule makes, like hexafluorine) and when
 * no such word is nearer to it than the right one: "sulfiet" is sulfite, so it is no slip for sulfate.
 */
import { ELEMENTS } from '../chem/elements'
import { GREEK_PREFIXES, POLYATOMIC_IONS } from './data'
import { nameKey } from './names'

const STEMS = [
  'fluor', 'chlor', 'brom', 'iod', 'ox', 'sulf', 'sulfur', 'nitr', 'nitrogen', 'phosph', 'phosphor', 'carb', 'carbon', 'hydr', 'cyan', 'thiocyan',
  'chrom', 'mangan', 'silic', 'acet', 'oxal', 'selen', 'tellur', 'arsen', 'bor',
]
const ENDINGS = ['ide', 'ite', 'ate', 'ic', 'ous', 'ine', 'ium']
const FRONTS = ['', ...GREEK_PREFIXES, 'hydro', 'per', 'hypo', 'bi']

let known: Set<string> | null = null

/** Every word with chemistry in it, as `nameKey` writes it. */
function knownWords(): Set<string> {
  if (known) return known
  const elements = ELEMENTS.map((e) => e.name)
  const words = [
    ...['acid', 'water', 'ammonia', 'methane', 'ion', 'anion', 'cation', 'silicide', 'telluride'],
    ...POLYATOMIC_IONS.flatMap((i) => [i.name, ...i.otherNames]),
    ...FRONTS.flatMap((f) => [...STEMS.flatMap((s) => ENDINGS.map((e) => f + s + e)), ...elements.map((e) => f + e)]),
  ]
  known = new Set(words.flatMap((w) => nameKey(w).split(' ').map((k) => split(k).word)))
  return known
}

/** 'iron(iii)' → iron and (iii): a numeral is never a matter of spelling. */
function split(word: string): { word: string; numeral: string } {
  const at = word.indexOf('(')
  return at < 0 ? { word, numeral: '' } : { word: word.slice(0, at), numeral: word.slice(at) }
}

/** Letters to add, leave out, change or swap with a neighbor to get from a to b; more than `max` comes back as max + 1. */
function distance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1
  let before: number[] = []
  let row = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++) {
      let d = Math.min(row[j]! + 1, next[j - 1]! + 1, row[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1))
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d = Math.min(d, before[j - 2]! + 1)
      next.push(d)
    }
    before = row
    row = next
  }
  return Math.min(row[b.length]!, max + 1)
}

function isSlipOf(hers: string, right: string): boolean {
  const [h, r] = [split(hers), split(right)]
  if (h.numeral !== r.numeral || knownWords().has(h.word)) return false
  const d = distance(h.word, r.word, 2)
  if (d > (r.word.length >= 9 ? 2 : r.word.length >= 4 ? 1 : 0)) return false
  // Two slips in one word: the ending is where the chemistry is, so it has to stand.
  if (d === 2 && h.word.slice(-2) !== r.word.slice(-2)) return false
  for (const w of knownWords()) if (w !== r.word && distance(h.word, w, 2) < (d === 2 ? 3 : d)) return false
  return true
}

/** The first misspelled word when `key` is one of the right keys with nothing but slips of spelling in it, else null. */
export function misspelledWord(key: string, right: readonly string[]): string | null {
  const hers = key.split(' ')
  for (const r of right) {
    const words = r.split(' ')
    if (words.length !== hers.length) continue
    const off = hers.filter((w, i) => w !== words[i])
    if (off.length > 0 && hers.every((w, i) => w === words[i] || isSlipOf(w, words[i]!))) return off[0]!
  }
  return null
}

/** The right letters with the spaces in the wrong places: "lithiumnitrate", "lithium nit rate". */
export function onlySpacesOff(key: string, right: readonly string[]): boolean {
  const letters = (k: string) => k.replace(/ /g, '')
  return right.some((r) => r !== key && letters(r) === letters(key))
}
