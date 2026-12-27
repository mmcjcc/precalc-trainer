/**
 * The acids and bases of the lesson as families: one core, holding from none to a few protons. A conjugate is the same
 * core with one proton more or less, so every formula, and what every slip gives, is written from the core and never listed.
 */
import { formulaDisplay } from '@/engine'

interface Family {
  /** What is left when every proton is gone, and its charge. */
  core: string
  charge: number
  /** How many protons its neutral or usual full form holds: "all the protons". */
  full: number
}

const FAMILIES: Record<string, Family> = {
  F: { core: 'F', charge: -1, full: 1 },
  CN: { core: 'CN', charge: -1, full: 1 },
  NO2: { core: 'NO2', charge: -1, full: 1 },
  ClO: { core: 'ClO', charge: -1, full: 1 },
  CO3: { core: 'CO3', charge: -2, full: 2 },
  SO4: { core: 'SO4', charge: -2, full: 2 },
  SO3: { core: 'SO3', charge: -2, full: 2 },
  S: { core: 'S', charge: -2, full: 2 },
  PO4: { core: 'PO4', charge: -3, full: 3 },
  // Nobody strips ammonia or water down to the bare atom, so these two have no "all the protons".
  N: { core: 'N', charge: -3, full: 0 },
  O: { core: 'O', charge: -2, full: 0 },
}

/** One acid or base: its family and how many protons it holds. */
export interface Particle {
  family: string
  protons: number
  /** As it is typed: "HSO4^-". */
  formula: string
  charge: number
}

const chargeText = (n: number): string => (n === 0 ? '' : `^${Math.abs(n) === 1 ? '' : Math.abs(n)}${n > 0 ? '+' : '-'}`)

function atoms(family: string, protons: number): string {
  const { core } = FAMILIES[family]!
  const h = protons === 0 ? '' : protons === 1 ? 'H' : `H${protons}`
  // NH₃ and OH⁻ are written with the H behind, all others with the H in front.
  return family === 'N' || (family === 'O' && protons === 1) ? `${core}${h}` : `${h}${core}`
}

/** The formula with these protons, and the charge a slip may have got wrong. */
export function formulaWith(family: string, protons: number, charge = FAMILIES[family]!.charge + protons): string {
  return `${atoms(family, protons)}${chargeText(charge)}`
}

export function particle(family: string, protons: number): Particle {
  return { family, protons, formula: formulaWith(family, protons), charge: FAMILIES[family]!.charge + protons }
}

/** The protons of the form with all of them, or null where that is not a thing to say. */
export const fullOf = (p: Particle): number | null => FAMILIES[p.family]!.full || null

const KNOWN = new Map(Object.keys(FAMILIES).flatMap((f) => [0, 1, 2, 3, 4].map((n) => [formulaWith(f, n), particle(f, n)] as const)))

export function particleOf(formula: string): Particle {
  const p = KNOWN.get(formula)
  if (!p) throw new Error(`acidsBases: ${formula} is in no family`)
  return p
}

export const baseOf = (p: Particle): Particle => particle(p.family, p.protons - 1)
export const acidOf = (p: Particle): Particle => particle(p.family, p.protons + 1)

/** For reading: "HSO₄⁻". */
export const show = formulaDisplay

/** A charge in words she reads: "0", "1−", "2+". */
export const chargeWords = (n: number): string => (n === 0 ? '0' : `${Math.abs(n)}${n > 0 ? '+' : '−'}`)

interface Known {
  /** In the middle of a sentence, for a lot of them: "ammonia", "fluoride ions". */
  called: string
  /** One sentence about where she meets it, with its name and formula. */
  met: string
  /**
   * How strongly its conjugate acid holds the proton (pKa of the conjugate acid). The equations use it to leave out pairs
   * that would hardly react at all, and no problem prints it. A substance that is only ever the acid here has none.
   */
  holds?: number
}

export const FACTS: Record<string, Known> = {
  HF: { called: 'hydrofluoric acid', met: 'Hydrofluoric acid, HF, can etch glass.' },
  HCN: { called: 'hydrogen cyanide', met: 'Crushed apple seeds give off traces of hydrogen cyanide, HCN, which is a poison.' },
  HNO2: { called: 'nitrous acid', met: 'Nitrous acid, HNO₂, forms when polluted air meets raindrops.' },
  HClO: { called: 'hypochlorous acid', met: 'Hypochlorous acid, HClO, kills germs in swimming pools.' },
  H2CO3: { called: 'carbonic acid', met: 'Carbonic acid, H₂CO₃, gives sparkling water its sharp taste.' },
  H2SO4: { called: 'sulfuric acid', met: 'Car batteries are filled with sulfuric acid, H₂SO₄, and water.' },
  H3PO4: { called: 'phosphoric acid', met: 'Many colas contain phosphoric acid, H₃PO₄.' },
  H2S: { called: 'hydrogen sulfide', met: 'Rotten eggs smell of hydrogen sulfide, H₂S.' },
  'HSO4^-': { called: 'hydrogen sulfate ions', met: 'Some toilet bowl cleaners contain the hydrogen sulfate ion, HSO₄⁻.', holds: -3 },
  'HSO3^-': { called: 'hydrogen sulfite ions', met: 'The hydrogen sulfite ion, HSO₃⁻, helps to keep dried apricots from turning brown.', holds: 1.9 },
  'HCO3^-': { called: 'hydrogen carbonate ions', met: 'Baking soda contains the hydrogen carbonate ion, HCO₃⁻.', holds: 6.4 },
  'H2PO4^-': { called: 'dihydrogen phosphate ions', met: 'Many baking powders contain the dihydrogen phosphate ion, H₂PO₄⁻.', holds: 2.1 },
  'HPO4^2-': { called: 'hydrogen phosphate ions', met: 'Every cell of your body contains the hydrogen phosphate ion, HPO₄²⁻.', holds: 7.2 },
  'HS^-': { called: 'hydrosulfide ions', met: 'The water of some hot springs contains the hydrosulfide ion, HS⁻.', holds: 7 },
  'NH4^+': { called: 'ammonium ions', met: 'Many lawn fertilizers contain the ammonium ion, NH₄⁺.' },
  'H3O^+': { called: 'hydronium ions', met: 'Every sour drink contains the hydronium ion, H₃O⁺.' },
  H2O: { called: 'water', met: 'More than half of your body is water, H₂O.', holds: 0 },
  NH3: { called: 'ammonia', met: 'Many window cleaners contain ammonia, NH₃.', holds: 9.2 },
  'OH^-': { called: 'hydroxide ions', met: 'Most drain cleaners contain the hydroxide ion, OH⁻.', holds: 14 },
  'F^-': { called: 'fluoride ions', met: 'Most toothpastes contain the fluoride ion, F⁻.', holds: 3.2 },
  'CN^-': { called: 'cyanide ions', met: 'Some gold mines use the cyanide ion, CN⁻, to dissolve the gold.', holds: 9.2 },
  'NO2^-': { called: 'nitrite ions', met: 'The nitrite ion, NO₂⁻, keeps ham and bacon pink.', holds: 3.3 },
  'ClO^-': { called: 'hypochlorite ions', met: 'Laundry bleach contains the hypochlorite ion, ClO⁻.', holds: 7.5 },
  'CO3^2-': { called: 'carbonate ions', met: 'Chalk and marble contain the carbonate ion, CO₃²⁻.', holds: 10.3 },
  'SO4^2-': { called: 'sulfate ions', met: 'Plaster contains the sulfate ion, SO₄²⁻.', holds: 2 },
  'SO3^2-': { called: 'sulfite ions', met: 'Some photo developers contain the sulfite ion, SO₃²⁻.', holds: 7.2 },
  'PO4^3-': { called: 'phosphate ions', met: 'Some heavy-duty cleaners contain the phosphate ion, PO₄³⁻.', holds: 12.3 },
  'S^2-': { called: 'sulfide ions', met: 'The ores of many metals contain the sulfide ion, S²⁻.', holds: 13 },
}

/** What a problem may ask the conjugate base of. */
export const ACIDS = ['HF', 'HCN', 'HNO2', 'HClO', 'H2CO3', 'H2SO4', 'H3PO4', 'H2S', 'HSO4^-', 'HSO3^-', 'HCO3^-', 'H2PO4^-', 'HPO4^2-', 'HS^-', 'NH4^+', 'H3O^+', 'H2O'] as const
/** What a problem may ask the conjugate acid of. */
export const BASES = ['NH3', 'H2O', 'OH^-', 'F^-', 'CN^-', 'NO2^-', 'ClO^-', 'CO3^2-', 'HCO3^-', 'SO4^2-', 'SO3^2-', 'HSO4^-', 'PO4^3-', 'HPO4^2-', 'H2PO4^-', 'S^2-', 'HS^-'] as const
