/** ni.soluble: do two compounds dissolve in water, and which rule settles the second one? */
import { makePart, planOf } from '@/content/parts/build'
import type { Part, PartsDraft, PartsTemplate, PartTrap } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { ALL_SALTS, called, ion, RULES, ruleText, type RuleId, type Salt } from './solubility'

const verdictSlip = (s: Salt): PartTrap | null => {
  const answer = s.soluble ? 'insoluble' : 'soluble'
  if (s.exception) return { id: 'ni_exception_missed', answer, witness: `You gave ${s.text} the answer that most compounds with ${ion(s.anion)} have, and did not check the exceptions.` }
  // MgCl₂ taken for insoluble: no rule was half read, so there is no name for it.
  return s.soluble ? null : { id: 'ni_everything_dissolves', answer, witness: `You let water pull ${s.text} apart, as if it could do that to every solid.` }
}

function verdictPart(id: 'a' | 'b', s: Salt, reveal: string): Part {
  return makePart(
    {
      id,
      label: `${s.text} in water`,
      ask: `Is ${s.text} soluble or insoluble in water?`,
      kind: 'choice',
      layout: 'row',
      choices: [
        { id: 'soluble', text: 'Soluble' },
        { id: 'insoluble', text: 'Insoluble' },
      ],
      answer: s.soluble ? 'soluble' : 'insoluble',
      nudge: 'Which two ions is it made of? Look for each of them in the solubility rules.',
      ruleCard: 'ni-rules',
      reveal: [reveal],
      wrongNote: `Go through the solubility rules from the top, and stop at the first one that fits ${s.text}.`,
    },
    [verdictSlip(s)],
  )
}

/** In c, rule by rule: may it stand beside the right one? A salt of sodium must not meet the rule for its own anion, which fits too. */
export const mayOffer = (s: Salt, rule: RuleId): boolean => rule !== s.rule && !(s.rule === 'always' && rule === anionRule(s))
const ANION_RULE: Record<string, RuleId> = { Cl: 'halides', Br: 'halides', I: 'halides', SO4: 'sulfates', OH: 'hydroxides', CO3: 'others', PO4: 'others', S: 'others' }
export const anionRule = (s: Salt): RuleId | null => ANION_RULE[s.anion.formula] ?? null

export function solubleDraft(first: Salt, second: Salt, offered: readonly RuleId[], wording = 0): PartsDraft {
  const [A, B] = [called(first), called(second)]
  return {
    title: 'Soluble or insoluble?',
    prompt: [
      `You stir a spoonful of ${A}, into one beaker of water and a spoonful of ${B}, into another. Use the solubility rules to say what happens in each.`,
      `Two jars of powder stand in the lab. One holds ${A}, and the other holds ${B}. Before you make solutions, you check them with the solubility rules.`,
      `A class tests two solids in water: ${A}, and ${B}. Predict the results with the solubility rules.`,
    ][wording]!,
    parts: [
      verdictPart('a', first, `${first.text} is made of ${ion(first.cation)} and ${ion(first.anion)}. ${ruleText(first.rule)} So this one ${first.soluble ? 'dissolves' : 'stays solid'}.`),
      verdictPart('b', second, second.soluble ? `Water pulls ${ion(second.cation)} and ${ion(second.anion)} apart, so ${second.text} dissolves. The rule behind it comes next.` : `${ion(second.cation)} and ${ion(second.anion)} hold on to each other too tightly for water, so ${second.text} stays solid. The rule behind it comes next.`),
      makePart({
        id: 'c',
        label: `The rule for ${second.text}`,
        ask: `Which rule settles it for ${second.text}?`,
        kind: 'choice',
        layout: 'stack',
        choices: RULES.filter((r) => r.id === second.rule || offered.includes(r.id)),
        answer: second.rule,
        nudge: `Write down the two ions of ${second.text}. Which rule speaks about one of them?`,
        ruleCard: 'ni-rules',
        reveal: [`${second.text} is made of ${ion(second.cation)} and ${ion(second.anion)}. ${ruleText(second.rule)}`],
        wrongNote: `That rule is not about ${second.text}. The right one names one of its two ions, and it agrees with what you just found.`,
      }),
    ],
    params: { variant: second.soluble ? 'second dissolves' : 'second stays solid', first: first.formula, second: second.formula, offered: offered.join(' ') },
  }
}

// ---------------------------------------------------------------------------
// Drawing
// ---------------------------------------------------------------------------

type Kind = `${RuleId} ${'yes' | 'no'} ${'usual' | 'exception'}`
const kindOf = (s: Salt): Kind => `${s.rule} ${s.soluble ? 'yes' : 'no'} ${s.exception ? 'exception' : 'usual'}`
/** Left out: sodium and the like with chloride, sulfate or hydroxide, where two rules fit. */
export const POOL: readonly Salt[] = ALL_SALTS.filter((s) => s.rule !== 'always' || anionRule(s) === null || anionRule(s) === 'others')

/** How often each sort of salt is wanted: picked two at a time, half of them dissolve, and most pairs hold an exception. */
const WANTED: Partial<Record<Kind, number>> = {
  'always yes usual': 11,
  'halides yes usual': 13,
  'sulfates yes usual': 13,
  'always yes exception': 20,
  'hydroxides yes exception': 6,
  'halides no exception': 11,
  'sulfates no exception': 9,
  'hydroxides no usual': 12,
  'others no usual': 15,
}
/** Both salts at once. They follow different rules, and at least one of them can be got wrong in a way that has a name. */
const PLANS = Object.fromEntries(
  Object.entries(WANTED).flatMap(([a, x]) =>
    Object.entries(WANTED)
      .filter(([b]) => a.split(' ')[0] !== b.split(' ')[0] && !(a.endsWith('yes usual') && b.endsWith('yes usual')))
      .map(([b, y]) => [`${a}|${b}`, x * y]),
  ),
) as Record<string, number>

function draw(rng: Rng, seed: number): PartsDraft | null {
  const [a, b] = planOf(seed, PLANS).split('|') as [Kind, Kind]
  const [first, second] = [a, b].map((k) => rng.pick(POOL.filter((s) => kindOf(s) === k))) as [Salt, Salt]
  if (first.cation === second.cation) return null
  const offered = rng.shuffle(RULES.map((r) => r.id).filter((r) => mayOffer(second, r))).slice(0, 3)
  return solubleDraft(first, second, offered, rng.int(0, 2))
}

export const SOLUBLE: PartsTemplate = {
  id: 'ni.soluble',
  title: 'Soluble or insoluble?',
  description: 'Decide with the solubility rules whether two compounds dissolve in water, and say which rule settles it.',
  draw,
}
