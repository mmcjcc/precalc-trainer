/** The symbol she types for a missing species: an element of the table, one heavier than uranium, or a small particle. */
import { makePart, type PartBase } from '@/content/parts/build'
import { registerChecker } from '@/content/parts/checkers'
import type { Part, PartGrade, PartTrap } from '@/content/parts/types'
import type { ErrorPatternId } from '@/shared/types'
import { elementIn, type Species } from './facts'

type CustomPart = Extract<Part, { kind: 'custom' }>

export interface SymbolData {
  a: number
  z: number
  symbol: string
  traps: { id: ErrorPatternId; answer: string; witness: string }[]
  wrongNote: string
}

const CHECKER = 'nu.symbol'

const RAISED: Record<string, string> = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9' }

/** Other names of the small nuclei that chemists use. Capitals count: P is phosphorus, p is a proton. */
const ALSO: readonly { a: number; z: number; names: readonly string[] }[] = [
  { a: 1, z: 0, names: ['neutron', 'Neutron'] },
  { a: 1, z: 1, names: ['p', 'proton', 'Proton'] },
  { a: 2, z: 1, names: ['D'] },
  { a: 3, z: 1, names: ['T'] },
  { a: 4, z: 2, names: ['α', 'alpha', 'Alpha'] },
]

const invalid = (message: string): PartGrade => ({ verdict: 'invalid', message })

export function gradeSymbol(data: unknown, typed: string): PartGrade {
  const { a, z, symbol, traps, wrongNote } = data as SymbolData
  const right: PartGrade = { verdict: 'correct', message: "That's right." }
  const text = typed.replace(/[⁰¹²³⁴-⁹₀-₉]/g, (c) => RAISED[c]!).replace(/[\s\-−–^_{}(),/⁺⁻+]/g, '')
  const letters = text.replace(/\d+/g, ' ').trim()
  if (!/^[A-Za-zα]+$/.test(letters)) return invalid('Type only the letters of one symbol.')
  // "Th-234" and "²³⁴₉₀Th" are the same symbol with its numbers, which she has found already.
  const digits = text.replace(/\D/g, '')
  if (digits !== '' && ![`${a}`, `${z}`, `${a}${z}`, `${z}${a}`].includes(digits)) return invalid('Type only the letters here. The numbers have had their turn.')
  if (letters === symbol || ALSO.some((x) => x.a === a && x.z === z && x.names.includes(letters))) return right
  if (symbol === 'n' && letters === 'N') return invalid('A capital N is nitrogen, an element. The symbol of a small particle is a small letter.')
  if (symbol === 'N' && letters === 'n') return invalid('A small n is a neutron. The symbol of an element starts with a capital letter.')
  if (symbol === 'H' && a > 1 && /^(?:p|proton)$/i.test(letters) && letters !== 'P') return invalid('A p stands for a single proton. Your mass number says that there is more in this nucleus.')
  const hers = letters === 'n' || letters === 'neutron' ? { symbol: 'n', z: 0 } : letters === 'p' && symbol !== 'P' ? { symbol: 'H', z: 1 } : elementIn(letters)
  if (!hers) return invalid(`“${letters}” is not the symbol of an element. Look for the atomic number in the periodic table.`)
  if (hers.symbol === symbol) return invalid(letters.toLowerCase() === symbol.toLowerCase() ? 'Those are the right letters. A symbol starts with a capital letter, and a second letter is a small one.' : 'That is its name. Type its symbol.')
  const trap = traps.find((t) => t.answer === hers.symbol)
  return trap ? { verdict: 'mistake', mistake: trap.id, witness: trap.witness, message: trap.witness } : { verdict: 'wrong', message: wrongNote }
}

registerChecker(CHECKER, { grade: gradeSymbol, show: (_data, text) => text })

type Words = Pick<PartBase, 'id' | 'label' | 'ask' | 'nudge' | 'ruleCard' | 'reveal' | 'wrongNote'>

export function symbolPart(words: Words, target: Species, slips: readonly (PartTrap | false | null | undefined)[]): Part {
  const data: SymbolData = { a: target.a, z: target.z, symbol: target.symbol, traps: [], wrongNote: words.wrongNote }
  const seen = new Set([target.symbol])
  const kept = slips.filter((s): s is PartTrap => {
    if (!s || seen.has(s.answer)) return false
    seen.add(s.answer)
    return true
  })
  const part = makePart(
    { ...words, kind: 'custom', checker: CHECKER, data, answer: target.symbol, input: 'text', hint: 'Type only the letters. An element’s symbol looks like Tl; a single small particle has a letter of its own.' },
    kept,
  ) as CustomPart
  return { ...part, data: { ...data, traps: part.traps.map(({ id, answer, witness }) => ({ id, answer, witness })) } }
}
