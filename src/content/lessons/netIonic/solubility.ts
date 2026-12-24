/**
 * The solubility rules as data, and the ions this lesson draws. Every salt is built from two ions of the naming engine and
 * looked up here; there is no list of finished problems. Nothing here registers anything.
 */
import { formulaDisplay, ionDisplay, ionicFormula, nameOfFormula, nmIon } from '@/engine'
import type { NmIon } from '@/engine/nomenclature/types'

export type RuleId = 'always' | 'halides' | 'sulfates' | 'hydroxides' | 'others'

/** From the top; the first one that fits decides. Each line is true on its own, so it can also stand alone as a choice. */
export const RULES: readonly { id: RuleId; text: string }[] = [
  { id: 'always', text: 'Compounds with Na⁺, K⁺ or NH₄⁺ dissolve, and so do all nitrates and acetates.' },
  { id: 'halides', text: 'Chlorides, bromides and iodides dissolve, except with Ag⁺ and Pb²⁺.' },
  { id: 'sulfates', text: 'Sulfates dissolve, except with Ca²⁺, Sr²⁺, Ba²⁺ and Pb²⁺.' },
  { id: 'hydroxides', text: 'Hydroxides stay solid, except with Na⁺, K⁺, Sr²⁺ and Ba²⁺.' },
  { id: 'others', text: 'Carbonates, phosphates and sulfides stay solid, except with Na⁺, K⁺ and NH₄⁺.' },
]
export const ruleText = (id: RuleId): string => RULES.find((r) => r.id === id)!.text

export const CATIONS = ['Na+', 'K+', 'NH4+', 'Mg2+', 'Ca2+', 'Ba2+', 'Al3+', 'Fe3+', 'Cu2+', 'Zn2+', 'Ag+', 'Pb2+'] as const
export const ANIONS = ['NO3-', 'Cl-', 'I-', 'SO4 2-', 'OH-', 'CO3 2-', 'PO4 3-', 'S2-'] as const

/** Borderline, or not stable in water: neither a starting salt nor a product. */
export const NEVER: readonly string[] = [
  'Ca(OH)2', 'CaSO4', 'Ag2SO4', 'PbCl2', 'PbBr2', 'AgOH', 'NH4OH',
  'Al2S3', 'Fe2S3', 'Al2(CO3)3', 'Fe2(CO3)3', // water takes these apart
  'FeI3', 'CuI2', // iodide reduces the metal
  'MgS', 'CaS', 'BaS', // they dissolve or react with water, against the last rule
]

export interface Salt {
  formula: string
  /** "Pb(NO₃)₂" */
  text: string
  name: string
  cation: NmIon
  anion: NmIon
  /** How many of each ion one formula unit holds. */
  cations: number
  anions: number
  soluble: boolean
  rule: RuleId
  /** Its verdict is not the one that most compounds with this anion have. */
  exception: boolean
}

const GROUP_ONE = ['Na', 'K', 'NH4']
const BY_ANION: Record<string, { rule: RuleId; soluble: boolean; except: readonly string[] }> = {
  Cl: { rule: 'halides', soluble: true, except: ['Ag', 'Pb'] },
  Br: { rule: 'halides', soluble: true, except: ['Ag', 'Pb'] },
  I: { rule: 'halides', soluble: true, except: ['Ag', 'Pb'] },
  SO4: { rule: 'sulfates', soluble: true, except: ['Ca', 'Sr', 'Ba', 'Pb'] },
  OH: { rule: 'hydroxides', soluble: false, except: ['Na', 'K', 'Sr', 'Ba'] },
  CO3: { rule: 'others', soluble: false, except: GROUP_ONE },
  PO4: { rule: 'others', soluble: false, except: GROUP_ONE },
  S: { rule: 'others', soluble: false, except: GROUP_ONE },
}

function build(cationText: string, anionText: string): Salt {
  const [cation, anion] = [nmIon(cationText), nmIon(anionText)]
  const formula = ionicFormula(cation, anion)
  const usual = BY_ANION[anion.formula]
  const always = GROUP_ONE.includes(cation.formula) || !usual
  const soluble = always || usual.soluble !== usual.except.includes(cation.formula)
  const [p, n] = [cation.charge, -anion.charge]
  const shared = p === n ? p : 1
  return {
    formula,
    text: formulaDisplay(formula),
    name: nameOfFormula(formula),
    cation,
    anion,
    cations: n / shared,
    anions: p / shared,
    soluble,
    rule: always ? 'always' : usual.rule,
    exception: usual !== undefined && soluble !== usual.soluble,
  }
}

const SALTS = new Map<string, Salt>()
const BY_FORMULA = new Map<string, Salt>()
const key = (c: NmIon, a: NmIon): string => `${c.text}|${a.text}`
for (const c of CATIONS) {
  for (const a of ANIONS) {
    const salt = build(c, a)
    if (NEVER.includes(salt.formula)) continue
    SALTS.set(key(salt.cation, salt.anion), salt)
    BY_FORMULA.set(salt.formula, salt)
  }
}

/** Every salt that may be drawn. */
export const ALL_SALTS: readonly Salt[] = [...SALTS.values()]
/** The salt of two ions, or null when it is never drawn. */
export const saltOf = (cation: NmIon, anion: NmIon): Salt | null => SALTS.get(key(cation, anion)) ?? null
export function saltNamed(formula: string): Salt {
  const s = BY_FORMULA.get(formula)
  if (!s) throw new Error(`netIonic: ${formula} is not in the table`)
  return s
}

/** "lead(II) nitrate, Pb(NO₃)₂" */
export const called = (s: { name: string; text: string }): string => `${s.name}, ${s.text}`
export const ion = (i: NmIon): string => ionDisplay(i)
export const pair = (a: NmIon, b: NmIon): string => `${ion(a)} and ${ion(b)}`

/** Two solutions that are poured together, and the two salts their ions can make by changing partners. */
export interface Mix {
  one: Salt
  two: Salt
  /** The cation of `one` with the anion of `two`, and the other way around. */
  products: readonly [Salt, Salt]
  /** The one that falls out, if any. */
  solid: Salt | null
}

/** Null when a salt is never drawn, a starting salt does not dissolve, the two share an ion, or two solids would form. */
export function mixOf(one: Salt, two: Salt): Mix | null {
  if (!one.soluble || !two.soluble || one.cation === two.cation || one.anion === two.anion) return null
  const [p, q] = [saltOf(one.cation, two.anion), saltOf(two.cation, one.anion)]
  if (!p || !q || (!p.soluble && !q.soluble)) return null
  // Magnesium, ammonium and phosphate together make another solid, one that holds all three.
  const cations = [one.cation.formula, two.cation.formula]
  if (cations.includes('Mg') && cations.includes('NH4') && [one, two].some((s) => s.anion.formula === 'PO4')) return null
  return { one, two, products: [p, q], solid: p.soluble ? (q.soluble ? null : q) : p }
}

/** An excess of hydroxide takes these three back into solution. */
export const GONE_AGAIN: readonly string[] = ['Al(OH)3', 'Zn(OH)2', 'Pb(OH)2']

/** Every pair of solutions that may be mixed, in one order. */
export const MIXES: readonly Mix[] = ALL_SALTS.flatMap((one, i) => ALL_SALTS.slice(i + 1).flatMap((two) => mixOf(one, two) ?? []))
export const turned = (m: Mix): Mix => ({ one: m.two, two: m.one, products: [m.products[1], m.products[0]], solid: m.solid })
