/**
 * The constants every chemistry lesson prints, and the rule for which numbers a problem may keep.
 *
 * One table, so two chapters never disagree about a digit. A part that needs a constant prints its `line`; the grader's
 * task uses `termOf(constant)`; and `others` lists what an honest student may use instead (a value from her textbook, or
 * the one her teacher rounds to), so a lesson can refuse numbers where that choice would change the answer.
 */
import { sigFigPlaceName, validateSigFigTask } from '@/engine'
import { analyseSigFigTask } from '@/engine/sigfigs/evaluate'
import { rat, ratAbs, ratCmp, ratFromDec } from '@/engine/sigfigs/decimal'
import { AVOGADRO_TEXT, MOLAR_VOLUME_TEXT } from '@/content/modules/moles/facts'
import type { SigFigTask, SigFigTerm } from '@/shared/types'

export interface ChemConstant {
  /** The sentence a prompt prints (math: a letter with a subscript is KaTeX between dollar signs). */
  line: string
  /** The number as the sig-fig engine reads it: '6.022 x 10^23'. */
  text: string
  /** The same number for parts that work in ordinary decimals. */
  value: number
  /** Significant figures; null when it is exact by definition and never limits an answer. */
  figs: number | null
  unit: string
  /** Other values an honest student may use, in the same spelling as `text`. */
  others: readonly string[]
}

function measured(line: string, text: string, value: number, figs: number, unit: string, ...others: string[]): ChemConstant {
  return { line, text, value, figs, unit, others }
}

function defined(line: string, text: string, unit: string): ChemConstant {
  return { line, text, value: Number(text), figs: null, unit, others: [] }
}

export const CONSTANTS = {
  avogadro: measured('1 mol = 6.022 × 10²³ particles', AVOGADRO_TEXT, 6.022e23, 4, '1/mol'),
  /** At STP only: 0 °C and 1 atm. */
  molarVolume: measured('One mole of any gas fills 22.4 L at STP (0 °C and 1 atm)', MOLAR_VOLUME_TEXT, 22.4, 3, 'L/mol'),
  /** What is added to °C. Good to the ones place, so a sum keeps the ones place. */
  kelvin: measured('K = °C + 273', '273', 273, 3, 'K', '273.15'),
  /** 25 °C, the temperature of the tables in chapters 18 to 26. */
  roomKelvin: measured('25 °C = 298 K', '298', 298, 3, 'K', '298.15'),
  mmHgPerAtm: defined('1 atm = 760 mmHg (exact)', '760', 'mmHg/atm'),
  kPaPerAtm: measured('1 atm = 101.3 kPa', '101.3', 101.3, 4, 'kPa/atm'),
  gasAtm: measured('R = 0.08206 L·atm/(mol·K)', '0.08206', 0.08206, 4, 'L·atm/(mol·K)', '0.0821'),
  gasKPa: measured('R = 8.314 L·kPa/(mol·K)', '8.314', 8.314, 4, 'L·kPa/(mol·K)', '8.31'),
  gasJoule: measured('R = 8.314 J/(mol·K)', '8.314', 8.314, 4, 'J/(mol·K)', '8.31'),
  heatWater: measured('Specific heat of liquid water = 4.18 J/(g·°C)', '4.18', 4.18, 3, 'J/(g·°C)', '4.184'),
  heatIce: measured('Specific heat of ice = 2.06 J/(g·°C)', '2.06', 2.06, 3, 'J/(g·°C)'),
  heatSteam: measured('Specific heat of steam = 1.87 J/(g·°C)', '1.87', 1.87, 3, 'J/(g·°C)'),
  fusionWater: measured('Molar heat of fusion of water = 6.01 kJ/mol', '6.01', 6.01, 3, 'kJ/mol'),
  vaporizationWater: measured('Molar heat of vaporization of water = 40.7 kJ/mol', '40.7', 40.7, 3, 'kJ/mol'),
  freezingWater: measured('For water, $K_f = 1.86$ °C/m', '1.86', 1.86, 3, '°C/m'),
  boilingWater: measured('For water, $K_b = 0.512$ °C/m', '0.512', 0.512, 3, '°C/m'),
  waterProduct: measured('At 25 °C, $K_w = 1.0 \\times 10^{-14}$', '1.0 x 10^-14', 1e-14, 2, ''),
  /** Good to the hundredths place: a pH read to two decimals gives a pOH to two decimals. */
  phSum: measured('At 25 °C, pH + pOH = 14.00', '14.00', 14, 4, ''),
  joulesPerKilojoule: defined('1 kJ = 1000 J', '1000', 'J/kJ'),
  milliliters: defined('1 L = 1000 mL', '1000', 'mL/L'),
  gramsPerKilogram: defined('1 kg = 1000 g', '1000', 'g/kg'),
  secondsPerMinute: defined('1 min = 60 s', '60', 's/min'),
  dozen: defined('1 dozen = 12', '12', ''),
  percent: defined('1 = 100%', '100', '%'),
} as const satisfies Record<string, ChemConstant>

/** A constant as one number of a sig-fig task. */
export function termOf(constant: ChemConstant): SigFigTerm {
  return constant.figs === null ? { text: constant.text, exact: true, note: `defined: ${constant.line.replace(' (exact)', '')}` } : { text: constant.text }
}

// ---------------------------------------------------------------------------
// The rounding rule: measured answers (chapters 12 to 17)
// ---------------------------------------------------------------------------

const SMALLEST = rat(1n, 1000n)
const LARGEST = rat(9999n)

/**
 * Why a measured answer's numbers must be drawn again, or '' when they may stay. The engine grades every calculated answer
 * (× and ÷ keep the fewest figures, + and − the coarsest place, one rounding at the end), and these are the numbers where
 * two careful students could still write different things:
 *   - the first dropped digit is 5, so rounding one step early or by another custom changes the last digit;
 *   - a last figure that is a 0 with no decimal point after it: 870 meant as three figures reads as two. (1790 asked to
 *     three figures is clear, because its last figure is the 9.)
 *   - a size nobody writes without a power of ten, unless the part counts `particles`.
 */
export function measuredProblem(task: SigFigTask, options: { particles?: boolean } = {}): string {
  const issue = validateSigFigTask(task)[0]
  if (issue) return issue.message
  const { rounded } = analyseSigFigTask(task)
  if (rounded.firstDropped === 5) return 'the first dropped digit is 5'
  if (options.particles) return ''
  const size = ratAbs(ratFromDec({ int: rounded.m, exp: rounded.place }))
  if (ratCmp(size, SMALLEST) < 0 || ratCmp(size, LARGEST) > 0) return 'the answer is outside 0.001 to 9999'
  if (rounded.place >= 0 && rounded.m % 10n === 0n) return 'the last figure of the answer is a 0 that reads as a placeholder'
  return ''
}

// ---------------------------------------------------------------------------
// The number rule: stated rounding (chapters 18 to 26)
// ---------------------------------------------------------------------------

/** How a prompt says to round: decimal places, or significant figures. */
export type RoundTo = { places: number; figs?: undefined } | { figs: number; places?: undefined }

const COUNT_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six']

/** The words a prompt uses: 'to two significant figures', 'to the nearest tenth', 'to the nearest whole number'. */
export function roundWords(to: RoundTo): string {
  if (to.figs !== undefined) return `to ${COUNT_WORDS[to.figs] ?? to.figs} significant figure${to.figs === 1 ? '' : 's'}`
  if (to.places === 0) return 'to the nearest whole number'
  return `to the nearest ${sigFigPlaceName(-to.places).replace(/s$/, '')}`
}

/** One unit of the last place asked for. The power of ten is read from the number's own digits, so 1000 cannot slip to 999.9…. */
function unitOf(value: number, to: RoundTo): number {
  const place = to.figs !== undefined ? Number(value.toExponential().split('e')[1]) - to.figs + 1 : -to.places
  return Number(`1e${place}`)
}

/**
 * Why a stated-rounding answer must be drawn again, or ''. Doubles are enough because a value this near a half is refused,
 * and so is a slip this near the right answer: she must never be told "slip" for what may be honest rounding.
 */
export function decimalProblem(value: number, to: RoundTo, options: { slack?: 0 | 1; slips?: readonly number[] } = {}): string {
  if (!Number.isFinite(value)) return 'the answer is not a number'
  if (value === 0 && to.figs !== undefined) return 'zero has no significant figures'
  const unit = unitOf(value, to)
  const steps = Math.abs(value) / unit
  if (Math.abs(steps - Math.floor(steps) - 0.5) <= 0.001) return 'the answer sits on a rounding boundary'
  const target = Math.sign(value) * Math.round(steps) * unit
  const near = ((options.slack ?? 0) + 2) * unit
  // The hair above 1 keeps a slip exactly on the line on the refused side whatever the last bit of the double says.
  if (options.slips?.some((slip) => Math.abs(slip - target) <= near * (1 + 1e-9))) return 'a slip lands too close to the answer'
  return ''
}
