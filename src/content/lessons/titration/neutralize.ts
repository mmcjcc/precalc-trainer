/** tn.neutralize: the salt of an acid and a base, the balanced equation, and the moles of base for some moles of acid. */
import { makePart, planOf, rounded, roundedSlip } from '@/content/parts/build'
import { registerChecker } from '@/content/parts/checkers'
import { toFigs } from '@/content/parts/format'
import { shows } from '@/content/parts/leaks'
import type { Part, PartGrade, PartsDraft, PartsTemplate, PartTrap } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { ERROR_PATTERNS, gradeIonicFormula, ionicFormula, ionicFormulaMistakes, readChemicalFormula } from '@/engine'
import { ACIDS, BASES, capital, COUNT, equationOf, neutral, show, type Neutral } from './write'

// --- the formula of the salt, graded by the nomenclature engine -----------------------------------------------------------

interface Asked {
  cation: string
  anion: string
  /** Spellings the engine does not take but textbooks print: CH₃COOK. */
  also: string[]
  traps: PartTrap[]
  wrongNote: string
}

/** Water beside the salt, before or behind it: "Na₃PO₄ + 3H₂O". The engine would take the + for a charge. */
const WITH_WATER = /(?:[+,;&]|\band\b)\s*\d*\s*(?:H[2₂]O|HOH)(?![A-Za-z0-9])|^\s*\d*\s*(?:H[2₂]O|HOH)\s*(?:[+,;&]|and\b)/i

function gradeSalt({ cation, anion, also, traps, wrongNote }: Asked, text: string): PartGrade {
  if (WITH_WATER.test(text)) return { verdict: 'invalid', message: 'Write only the salt here. The water comes in the next part.' }
  const read = readChemicalFormula(text)
  const hers = read.ok ? read.value.text.replace(/\((?:aq|s|l|g)\)$/, '') : null
  if (hers !== null && also.includes(hers)) return { verdict: 'correct', message: "That's right." }
  const own = traps.find((t) => t.answer === hers)
  if (own) return { verdict: 'mistake', mistake: own.id, witness: own.witness, message: own.witness }
  const g = gradeIonicFormula(cation, anion, text)
  if (g.verdict === 'correct') return { verdict: 'correct', message: "That's right." }
  if (g.verdict === 'invalid') return { verdict: 'invalid', message: g.message }
  // The engine knows more ways to the same slip than the one listed. A slip that is not listed would show the answer.
  if (g.verdict === 'mistake' && traps.some((t) => t.id === g.mistake)) return { verdict: 'mistake', mistake: g.mistake, witness: g.witness, message: g.witness }
  return { verdict: 'wrong', message: wrongNote }
}

const CHECKER = 'tn.salt'
registerChecker(CHECKER, { grade: (data, text) => gradeSalt(data as Asked, text), show: (_data, text) => show(text) })

/** CH₃COOK for KCH₃COO: the acetate in front, in its three spellings. */
function acetateFirst({ acid, base, coefficients: [a, b] }: Neutral): string[] {
  if (acid.anion !== 'CH3COO^-') return []
  const metal = base.cation.replace(/\^.*/, '')
  return ['CH3COO', 'CH3CO2', 'C2H3O2'].map((f) => `${a === 1 ? f : `(${f})${a}`}${metal}${b === 1 ? '' : b}`)
}

function saltPart(n: Neutral): Part {
  const { acid, base, salt } = n
  const also = acetateFirst(n)
  const wrongNote = 'Write down the ion that the base brings and the ion that is left of the acid, each with its charge. Then combine them so that the charges cancel.'
  const partly = (acid.partly ?? []).map((ion): PartTrap => ({ id: 'tn_proton_left', answer: ionicFormula(base.cation, ion), witness: 'Your salt still holds hydrogen from the acid. In a complete neutralization the base takes every H⁺.' }))
  const engine = (ionicFormulaMistakes(base.cation, acid.anion) ?? []).filter((c) => !also.includes(c.text)).map((c): PartTrap => ({ id: c.id, answer: c.text, witness: c.witness }))
  const make = (traps: PartTrap[]): Part => ({
    id: 'a',
    label: 'Formula of the salt',
    ask: 'Which salt do they make? Write its formula.',
    kind: 'custom',
    checker: CHECKER,
    data: { cation: base.cation, anion: acid.anion, also, traps, wrongNote } satisfies Asked,
    input: 'text',
    answer: salt,
    hint: 'Type the formula. Subscripts can be typed as ordinary numbers.',
    nudge: 'H⁺ and OH⁻ join to make water. Which two ions are left over?',
    ruleCard: 'tn-neutral',
    reveal: [
      `${show(base.formula)} brings ${show(base.cation)}. Without its H⁺, ${show(acid.formula)} leaves ${show(acid.anion)}.`,
      `The charges cancel in ${show(salt)}.${also.length ? ` Many books write the same salt as ${show(also[0]!)}.` : ''}`,
    ],
    wrongNote,
    traps,
  })
  const bare = make([])
  const telling = (t: PartTrap): boolean => {
    const { title, lesson, example } = ERROR_PATTERNS[t.id]
    return [t.witness, title, lesson, example].some((text) => shows(text, bare, true))
  }
  return make([...partly, ...engine].filter((t, i, all) => !telling(t) && all.findIndex((u) => u.answer === t.answer) === i))
}

// --- the coefficients and the moles ---------------------------------------------------------------------------------------

function coefficientsPart(n: Neutral): Part {
  const { acid, base, salt, coefficients } = n
  const [a, b, s, w] = coefficients
  const sides = [acid.formula, base.formula, salt, 'H2O']
  return makePart(
    {
      id: 'b',
      label: 'Coefficients',
      ask: 'Balance the equation. Where no number would be printed, type a one.',
      kind: 'boxes',
      layout: 'inline',
      multiples: 'lowest',
      answer: coefficients.join('; '),
      boxes: sides.map((f, i) => ({ id: ['acid', 'base', 'salt', 'water'][i]!, label: show(f), ...(i === 0 ? {} : { before: i === 2 ? '→' : '+' }), after: show(f) })),
      hint: 'Fill in every box with the lowest whole numbers.',
      nudge: 'How many H⁺ can one unit of the acid give, and how many OH⁻ does one unit of the base bring? Make the two totals the same.',
      ruleCard: 'tn-neutral',
      reveal: [
        `Each ${show(acid.formula)} gives ${COUNT[acid.protons]} H⁺, and each ${show(base.formula)} brings ${COUNT[base.hydroxides]} OH⁻.`,
        `With ${a} ${show(acid.formula)} there are $${a} \\times ${acid.protons} = ${w}$ H⁺, and with ${b} ${show(base.formula)} there are $${b} \\times ${base.hydroxides} = ${w}$ OH⁻. They make ${w} H₂O.`,
        equationOf(n),
      ],
      wrongNote: 'Count the H⁺ that the acid gives and the OH⁻ that the base brings, coefficients included. They have to match, and each pair makes one H₂O.',
    },
    [
      { id: 'tn_ratio_ignored', answer: '1; 1; 1; 1', witness: `You took one of each. But one ${show(acid.formula)} gives ${COUNT[acid.protons]} H⁺, and one ${show(base.formula)} brings ${COUNT[base.hydroxides]} OH⁻.` },
      { id: 'tn_ratio_flipped', answer: `${b}; ${a}; *; *`, witness: `The two numbers on the left are the wrong way around. With them, the H⁺ and the OH⁻ do not match.` },
      ...[1, a, b, a + b].filter((k) => k !== w).map((k): PartTrap => ({ id: 'tn_water_count', answer: `${a}; ${b}; ${s}; ${k}`, witness: 'Acid, base and salt fit together. Now look at the water: every H⁺ on the left ends up in an H₂O of its own.' })),
    ],
  )
}

function molesPart({ acid, base, coefficients: [a, b] }: Neutral, moles: number): Part {
  const n = toFigs(moles, 2)
  const [A, B] = [show(acid.formula), show(base.formula)]
  return makePart({
    id: 'c',
    label: `Moles of ${B}`,
    ask: `How many moles of ${B} do you need for ${n} mol of ${A}? Give two significant figures.`,
    ...rounded((moles * b) / a, { figs: 2 }),
    unit: 'mol',
    hint: 'Type a number with two significant figures.',
    nudge: 'The coefficients tell you how many moles go together. Which of the two substances do you have, and which one do you want?',
    ruleCard: 'tn-ratio',
    reveal: [`The equation pairs ${a} mol of ${A} with ${b} mol of ${B}.`, `$${n} \\times \\dfrac{${b}}{${a}} = ${toFigs((moles * b) / a, 2)}$ mol of ${B}`],
    wrongNote: `Multiply the moles of ${A} by a fraction made of the two coefficients, with ${B} on top.`,
  }, [
    { id: 'tn_ratio_ignored', ...roundedSlip(moles, { figs: 2 }), given: true, witness: `That is as many moles as there are of ${A}. In this equation the two do not react one to one.` },
    { id: 'tn_ratio_flipped', ...roundedSlip((moles * a) / b, { figs: 2 }), witness: `Your ratio is upside down: you used ${a} mol of ${B} for ${b} mol of ${A}.` },
  ])
}

const STORIES: readonly ((acid: string, base: string) => string)[] = [
  (acid, base) => `${capital(acid)}, reacts with ${base}, until every H⁺ and every OH⁻ is used up.`,
  (acid, base) => `You neutralize ${acid}, completely with ${base}.`,
  (acid, base) => `${capital(base)}, is added to ${acid}, until the neutralization is complete.`,
  (acid, base) => `In a lab, ${acid}, and ${base}, neutralize each other completely.`,
]

export function neutralizeDraft(acid: string, base: string, moles: number, story = 0): PartsDraft {
  const n = neutral(acid, base)
  const [a, b] = n.coefficients
  return {
    title: 'A complete neutralization',
    prompt: STORIES[story % STORIES.length]!(`${n.acid.name}, ${show(acid)}`, `${n.base.name}, ${show(base)}`),
    parts: [saltPart(n), coefficientsPart(n), molesPart(n, moles)],
    params: { acid, base, moles, variant: `${a}:${b}` },
  }
}

const RATIOS = { '2:1': 36, '1:2': 18, '1:3': 16, '3:1': 16, '2:3': 9, '3:2': 5 } as const
const PAIRS = ACIDS.flatMap((x) => BASES.map((y) => neutral(x.formula, y.formula)))

function draw(rng: Rng, seed: number): PartsDraft | null {
  const ratio = planOf(seed, RATIOS)
  const n = rng.pick(PAIRS.filter(({ coefficients: [a, b] }) => `${a}:${b}` === ratio))
  const [a, b] = n.coefficients
  // The answer ends within two figures: 0.45 × 3 does not.
  const hundredths = rng.pick(Array.from({ length: 81 }, (_, i) => i + 10).filter((h) => (h * b) % a === 0 && ((h * b) / a < 100 || ((h * b) / a) % 10 === 0)))
  return neutralizeDraft(n.acid.formula, n.base.formula, hundredths / 100, rng.int(0, STORIES.length - 1))
}

export const NEUTRALIZE: PartsTemplate = {
  id: 'tn.neutralize',
  title: 'Acid plus base',
  description: 'Write the salt of a complete neutralization, balance the equation, and find the moles of base.',
  draw,
}
