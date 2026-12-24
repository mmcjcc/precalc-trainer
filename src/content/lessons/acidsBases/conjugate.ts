/** ab.conjugate: the conjugate base of one species and the conjugate acid of another. */
import { atomCounts, readIon, sequenceKey } from '@/engine/nomenclature/formula'
import { makePart } from '@/content/parts/build'
import { registerChecker } from '@/content/parts/checkers'
import { showEntry } from '@/content/parts/grade'
import type { Part, PartGrade, PartsDraft, PartsTemplate, PartTrap } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { ACIDS, acidOf, baseOf, BASES, chargeWords, FACTS, formulaWith, fullOf, particleOf, show, type Particle } from './species'

// --- reading her formula ------------------------------------------------------------------------------------------

type FormulaPart = Extract<Part, { kind: 'formula' }>

interface Asked {
  /** The part as the kit's own formula part, for its answer, its spellings and its slips. */
  part: Pick<FormulaPart, 'id' | 'kind' | 'answer' | 'accept' | 'traps' | 'wrongNote'>
  /** The species the question names. */
  from: string
}

interface Read {
  /** The atoms in her order, and counted. */
  order: string
  counted: string
  /** Null: she wrote none. */
  charge: number | null
}

function readings(text: string): Read[] | string {
  const r = readIon(text.replace(/\(\s*aq\s*\)\s*$/i, '').trim())
  if (!r.ok) return r.error.message
  return r.value.map((v) => ({
    order: sequenceKey(v.parts),
    counted: [...atomCounts(v.parts)].map(([symbol, n]) => `${symbol}${n}`).sort().join(' '),
    charge: v.charge,
  }))
}

const own = (text: string): Read => {
  const r = readings(text)
  if (typeof r === 'string') throw new Error(`acidsBases: “${text}” cannot be read: ${r}`)
  return r[0]!
}

/**
 * The kit's formula reader wants a charge on every ion and none on a compound, and here the answer may be either. So a
 * formula without a charge is read as neutral, and "HSO₄⁻" for H₂SO₄ is a wrong answer with a name, not an unreadable one.
 */
function gradeSpecies({ part, from }: Asked, text: string): PartGrade {
  const hers = readings(text)
  if (typeof hers === 'string') return { verdict: 'invalid', message: hers }
  const charged = (r: Read) => r.charge ?? 0
  const answers = [part.answer, ...(part.accept ?? [])].map(own)
  if (hers.some((h) => answers.some((a) => h.order === a.order && charged(h) === charged(a)))) return { verdict: 'correct', message: "That's right." }
  if (hers.some((h) => answers.some((a) => h.counted === a.counted && charged(h) === charged(a)))) {
    return { verdict: 'invalid', message: 'Those are the right atoms and the right charge, but the formula is not written the usual way. Check the order.' }
  }
  const slip = part.traps.find((t) => {
    const s = own(t.answer)
    return hers.some((h) => h.counted === s.counted && charged(h) === charged(s))
  })
  if (slip) return { verdict: 'mistake', mistake: slip.id, witness: slip.witness, message: slip.witness }
  const right = hers.find((h) => h.counted === answers[0]!.counted)
  if (right?.charge === null) return { verdict: 'invalid', message: 'Those are the right atoms. This one also has a charge, so write that behind them.' }
  if (right) return { verdict: 'wrong', message: 'The atoms are right, but the charge is not. Start from the charge it had, and think about what one H⁺ carries.' }
  const start = own(from)
  if (hers.some((h) => h.counted === start.counted && charged(h) === charged(start))) return { verdict: 'wrong', message: 'That is the one you started from. Its partner differs from it by one proton.' }
  return { verdict: 'wrong', message: part.wrongNote }
}

const CHECKER = 'ab.species'
registerChecker(CHECKER, {
  grade: (data, text) => gradeSpecies(data as Asked, text),
  show: (data, text) => showEntry({ ...(data as Asked).part, label: '', hint: '', nudge: '', ruleCard: '', reveal: [] }, text),
})

/** A formula part with its slips, as `makePart` builds it, graded by the checker above. */
function speciesPart(base: Omit<FormulaPart, 'kind' | 'ion' | 'traps'>, slips: readonly (PartTrap | false)[], from: string): Part {
  const { kind, ion: _ion, accept, ...rest } = makePart({ ...base, kind: 'formula', ion: true }, slips) as FormulaPart
  const { id, answer, traps, wrongNote } = rest
  const data: Asked = { part: { id, kind, answer, traps, wrongNote, ...(accept ? { accept } : {}) }, from }
  return { ...rest, kind: 'custom', checker: CHECKER, data, input: 'text' }
}

/** The spelling some textbooks use for the same species. */
const ALSO: Readonly<Record<string, string>> = { 'OH^-': 'HO^-', HClO: 'HOCl', 'ClO^-': 'OCl^-' }

// --- the two parts --------------------------------------------------------------------------------------------------

/** What a species becomes when it gives one proton away (-1) or takes one up (+1), and the slips on the way. */
function neighborPart(id: 'a' | 'b', p: Particle, step: -1 | 1): Part {
  const away = step < 0
  const to = away ? baseOf(p) : acidOf(p)
  const [wrongWay, F] = [p.protons - step, show(p.formula)]
  const full = fullOf(p)
  // Every proton gone, or every place filled: only where that is more than the one step asked for.
  const all = full === null ? null : away ? (p.protons > 1 ? 0 : null) : full - p.protons > 1 ? full : null
  const backwards = p.charge - step
  const kind = away ? 'base' : 'acid'
  return speciesPart(
    {
      id,
      label: `Conjugate ${kind} of ${F}`,
      ask: `Write the formula of the conjugate ${kind} of ${F}.`,
      answer: to.formula,
      ...(ALSO[to.formula] ? { accept: [ALSO[to.formula]!] } : {}),
      hint: 'Type the formula, like BrO^-. Include the charge if there is one.',
      nudge: away ? 'What does an acid hand over, and what charge goes with it?' : 'What does a base pick up, and what charge comes with it?',
      ruleCard: 'ab-proton',
      reveal: [
        away ? `${F} gives one H⁺ away. It has one H less, and its charge goes down by one, from ${chargeWords(p.charge)} to ${chargeWords(to.charge)}.` : `${F} takes one H⁺ up. It has one H more, and its charge goes up by one, from ${chargeWords(p.charge)} to ${chargeWords(to.charge)}.`,
        `${F} ${away ? '−' : '+'} H⁺ → ${show(to.formula)}`,
      ],
      wrongNote: away ? 'Start from the formula you were given and take exactly one H⁺ away. Then count the H atoms and the charge again.' : 'Start from the formula you were given and add exactly one H⁺. Then count the H atoms and the charge again.',
    },
    [
      // Nobody gives NH₄⁺ a fifth H: a species that is already positive has no other neighbor.
      wrongWay >= 0 && !(away && p.charge > 0) && {
        id: 'ab_conjugate_wrong_way',
        answer: formulaWith(p.family, wrongWay),
        witness: away ? `You gave ${F} one more proton. That is its other neighbor, the one it turns into when it acts as a base.` : `You took a proton away from ${F}. That is its other neighbor, the one it turns into when it acts as an acid.`,
      },
      {
        id: 'ab_conjugate_charge_kept',
        answer: formulaWith(p.family, to.protons, p.charge),
        witness: `You ${away ? 'took the H away' : 'added the H'}, but the charge is still the one that ${F} had.`,
      },
      all !== null && {
        id: 'ab_conjugate_all_protons',
        answer: formulaWith(p.family, all),
        witness: away ? `You took every H away from ${F}. A conjugate pair is only one proton apart.` : 'You added H⁺ until there was no charge left. A conjugate pair is only one proton apart.',
      },
      // With no charge left over, the entry is the same as one where the charge was simply not typed.
      backwards !== 0 && {
        id: 'ab_conjugate_charge_backwards',
        answer: formulaWith(p.family, to.protons, backwards),
        witness: 'The H atoms are right, but you moved the charge the wrong way. Remember that H⁺ is positive.',
      },
    ],
    p.formula,
  )
}

/** The conjugate base of `acid` and the conjugate acid of `base`, both typed: "HSO4^-". */
export function conjugateDraft(acid: string, base: string): PartsDraft {
  const [x, y] = [particleOf(acid), particleOf(base)]
  return {
    title: 'One proton away',
    prompt: `${FACTS[acid]!.met} ${FACTS[base]!.met}`,
    parts: [neighborPart('a', x, -1), neighborPart('b', y, 1)],
    params: { acid, base },
  }
}

function draw(rng: Rng): PartsDraft | null {
  const x = rng.pick(ACIDS)
  // From one family, the second species or its slip would be the answer about the first.
  const y = rng.pick(BASES.filter((b) => particleOf(b).family !== particleOf(x).family))
  return conjugateDraft(x, y)
}

export const CONJUGATE: PartsTemplate = {
  id: 'ab.conjugate',
  title: 'Conjugate acids and bases',
  description: 'Write the conjugate base of one species and the conjugate acid of another.',
  draw,
}
