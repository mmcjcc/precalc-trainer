/** Writing quantities and conversion factors, and the exact factors the sig-fig engine works with. */
import { answerText, roundedTask, type Step } from '@/content/chemistry/measure'
import { ratOfNumber, tex } from '@/content/parts/format'
import { gradePart, measuredPart, type MeasuredBase, type MeasuredSlip } from '@/content/parts/grade'
import type { Part, PartsDraft, PartTrap } from '@/content/parts/types'
import { validateSigFigTask } from '@/engine'
import { scientificText } from '@/engine/sigfigs/decimal'
import { analyseSigFigTask } from '@/engine/sigfigs/evaluate'
import { canonicalForms } from '@/engine/sigfigs/round'
import type { SigFigTask, SigFigTerm } from '@/shared/types'

/** A unit in KaTeX: "cm²" is \text{cm}^{2}, and the micro sign is the Greek letter. "km/h" becomes a fraction. */
export function unitTex(unit: string): string {
  const [top, bottom] = unit.split('/')
  if (bottom !== undefined) return `\\dfrac{${unitTex(top!)}}{${unitTex(bottom)}}`
  const power = /[²³]$/.exec(unit)?.[0]
  const letters = power ? unit.slice(0, -1) : unit
  const name = letters.startsWith('µ') ? `\\mu\\text{${letters.slice(1)}}` : `\\text{${letters}}`
  return power ? `${name}^{${power === '²' ? 2 : 3}}` : name
}

/** A number with its unit, without the dollar signs: "385\ \text{mg}". */
export const qty = (text: string, unit: string): string => `${tex(text)}\\ ${unitTex(unit)}`

/** A conversion factor as a fraction: 1000 mg over 1 g. */
export const factorTex = (top: string, topUnit: string, bottom: string, bottomUnit: string): string => `\\dfrac{${qty(top, topUnit)}}{${qty(bottom, bottomUnit)}}`

/** An exact whole number of a conversion, with the reason it never limits the answer. */
export const exact = (text: string, note: string): SigFigTerm => ({ text, exact: true, note })

/** × 10ⁿ as a step that is always a whole number: × 1000 for n = 3, ÷ 1000 for n = −3. */
export function tenSteps(n: number, note: string): Step<'*' | '/'>[] {
  return n === 0 ? [] : [[n > 0 ? '*' : '/', exact(`1${'0'.repeat(Math.abs(n))}`, note)]]
}

/** From this size on an answer is written with a power of ten, and also below a thousandth. */
const MILLION = 1e6

/** An answer as the worked line shows it. `from` is the size where the powers of ten begin. */
export function shownText(task: SigFigTask, from = MILLION): string {
  const { rounded } = analyseSigFigTask(task)
  const text = answerText(task)
  const size = Math.abs(Number(text.replace(/ x 10\^/, 'e')))
  return rounded.m !== 0n && (size < 0.001 || size >= from) ? scientificText(rounded.m, rounded.place) : text
}

export interface Slip extends MeasuredSlip {
  /** The slip is copying a number the problem prints. */
  given?: true
}

type Measured = Extract<Part, { kind: 'measured' }>

/**
 * The kit keeps a slip whose first dropped digit is a 5 apart, in `moreTraps`. Only an exact half can be rounded two ways, so any other one
 * is put back here: 12.4 ÷ 7.40 = 1.6757 is 1.68 for everybody. Null when the slip was left out for another reason.
 */
function putBack(made: Measured, slip: Slip): PartTrap | null {
  const exactly = slip.task ? analyseSigFigTask(slip.task).exactValue : ratOfNumber(slip.value!)
  if (exactly.n === 0n) return null
  const { rounded } = analyseSigFigTask(roundedTask(exactly, analyseSigFigTask(made.task).evaluation.expected.sigFigs))
  if (rounded.firstDropped !== 5 || rounded.tie) return null
  const answer = canonicalForms(rounded.m, rounded.place).text
  const known = gradePart(made, { [made.id]: answer }).verdict !== 'wrong'
  return known ? null : { id: slip.id, answer, value: Number(exactly.n) / Number(exactly.d), witness: slip.witness }
}

/** `measuredPart` with three things more: `putBack`, slips that copy a given number, and an answer written with a power of ten where a book would. */
export function part(base: MeasuredBase, task: SigFigTask, slips: readonly (Slip | false)[], from = MILLION): Measured {
  const own = slips.filter((s) => s !== false)
  // Without the kit's own list of slips with a 5 next: here they stand among the traps, and the draws count on them.
  const made = { ...measuredPart(base, task, own), moreTraps: undefined }
  const traps = own.flatMap((s) => {
    const trap = made.traps.find((t) => t.id === s.id && t.witness === s.witness) ?? putBack(made, s)
    return trap ? [s.given ? { ...trap, given: true as const } : trap] : []
  })
  return { ...made, answer: shownText(task, from), traps }
}

/** The problem, or null when the sig-fig engine has a doubt about its numbers (an exact half, a carried digit). */
export function sound(draft: PartsDraft | null): PartsDraft | null {
  return draft?.parts.some((p) => p.kind === 'measured' && validateSigFigTask(p.task).length > 0) ? null : draft
}
