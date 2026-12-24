/**
 * Straight-chain hydrocarbons: every name, formula and condensed structure is built from the number of carbons, the
 * family and the place of the double or triple bond. `readName` reads a typed name back into the same three things.
 */
export type Family = 'alkane' | 'alkene' | 'alkyne'

export interface Chain {
  /** Number of carbons. */
  n: number
  family: Family
  /** The number of the double or triple bond in the name, counted from the nearer end. 0 for an alkane. */
  at: number
  /** The bond is drawn nearer the right end, so that counting from the left gives the larger number. */
  fromRight?: boolean
}

/** STEMS[n] is the stem for n carbons. */
export const STEMS = ['', 'meth', 'eth', 'prop', 'but', 'pent', 'hex', 'hept', 'oct', 'non', 'dec'] as const
export const ENDINGS: Record<Family, string> = { alkane: 'ane', alkene: 'ene', alkyne: 'yne' }
const FAMILIES: readonly Family[] = ['alkane', 'alkene', 'alkyne']
/** How many bonds the special pair of carbons shares. */
export const BOND_ORDER: Record<Family, 1 | 2 | 3> = { alkane: 1, alkene: 2, alkyne: 3 }
export const BOND_WORD: Record<1 | 2 | 3, string> = { 1: 'single', 2: 'double', 3: 'triple' }

const BASE_H: Record<Family, number> = { alkane: 2, alkene: 0, alkyne: -2 }
export const hydrogens = (n: number, family: Family): number => 2 * n + BASE_H[family]

/** From four carbons on there is more than one place for the bond, and the name says which. */
export const needsNumber = ({ n, family }: Pick<Chain, 'n' | 'family'>): boolean => family !== 'alkane' && n > 3

/** "hexene": the name without a number. */
export const plainName = (n: number, family: Family): string => `${STEMS[n]}${ENDINGS[family]}`

export const nameOf = (c: Chain): string => (needsNumber(c) ? `${c.at}-` : '') + plainName(c.n, c.family)

/** The bond's number counted from the left end of the drawing. */
export const fromLeft = (c: Chain): number => (c.fromRight ? c.n - c.at : c.at)

/** The bond has the same number from both ends. */
export const inTheMiddle = (c: Chain): boolean => c.family !== 'alkane' && c.n - c.at === c.at

/** The bonds of the drawing, left to right: 1, 1, 2, 1. */
export function bondsOf(c: Chain): (1 | 2 | 3)[] {
  return Array.from({ length: c.n - 1 }, (_, i) => (i + 1 === fromLeft(c) ? BOND_ORDER[c.family] : 1))
}

const SUB = ['', '', '₂', '₃', '₄'] as const

/** The groups of the drawing, left to right: "CH₃", "CH", "CH", "CH₃". Every carbon has four bonds. */
export function groupsOf(c: Chain): string[] {
  const bonds = bondsOf(c)
  return Array.from({ length: c.n }, (_, i) => {
    const h = 4 - (bonds[i - 1] ?? 0) - (bonds[i] ?? 0)
    if (h === 0) return 'C'
    // The bond is drawn to the carbon, so a triple bond at the left end is written HC≡C.
    return i === 0 && bonds[0] === 3 ? 'HC' : `CH${SUB[h]}`
  })
}

// --- reading a typed name --------------------------------------------------------------------------------------------

export type ReadName = { ok: true; n: number; family: Family; at: number | null } | { ok: false; note: string }

const COMMON = /^(?:acetylene|ethylene|propylene|butylene)$/

/** "2-pentene", "pent-2-ene", "2 Pentene" and "pentene-2" are one name. */
export function readName(typed: string): ReadName {
  const text = typed.toLowerCase().replace(/[\s\-‐-―−_.,'’()]/g, '')
  const note = (words: string): ReadName => ({ ok: false, note: words })
  // From the text as typed: 2,3- is two numbers, not 23.
  const digits = typed.match(/\d+/g) ?? []
  const letters = text.replace(/\d/g, '')
  if (letters === '') return note('Type the whole name, not only its number.')
  if (/^(?:cis|trans|[ez](?=(?:but|pent|hex|hept|oct|non|dec)[ey]ne$))/.test(letters)) return note('Leave out what stands for cis or trans. Type the rest of the name.')
  if (COMMON.test(letters)) return note('That is an older common name. Build this one from a stem and an ending.')
  if (/^alk[aey]ne$/.test(letters)) return note('That is the name of a family. The name of a molecule starts with a stem that counts its carbons.')
  const found = /^(n(?!on))?([a-z]*)([aey]ne)$/.exec(letters)
  if (!found) return note('The name should end in -ane, -ene or -yne. Check the spelling.')
  const n = STEMS.findIndex((s, i) => i > 0 && s === found[2])
  if (n < 1) return note('In front of the ending there should be one of the ten stems, the way non- stands in 3-nonene. Check the spelling.')
  if (digits.length > 1) return note('One number is enough here: the place where the double or triple bond starts.')
  // The number belongs in front of the stem, in front of the ending or, in old books, behind the name: not inside a stem.
  if (digits.length === 1 && !new RegExp(`^n?(?:\\d+${found[2]}${found[3]}|${found[2]}\\d+${found[3]}|${found[2]}${found[3]}\\d+)$`).test(text)) return note('The number goes in front of the name, like the 3 in 3-nonene.')
  return { ok: true, n, family: FAMILIES.find((f) => ENDINGS[f] === found[3])!, at: digits[0] === undefined ? null : Number(digits[0]) }
}
