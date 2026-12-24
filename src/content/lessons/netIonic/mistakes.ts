import type { LessonMistake } from '@/content/parts/types'

/** The Electron Hoarder's family: ions already live there. */
const species = 'bonding'

/**
 * In this order they join the species, so only ever add to the end. The first two are about a question with two answers,
 * soluble or insoluble, so their words name both or neither.
 */
export const MISTAKES: Record<string, LessonMistake> = {
  ni_exception_missed: { title: 'Read the rule to its end', lesson: 'Most solubility rules come with a short list of exceptions, and the exceptions are what gets asked. Look for both ions of the compound: one picks the rule, and the other may be on its list.', example: 'the anion alone decides ✗ → check the anion, then check the cation', species, card: 'ni-rules' },
  ni_everything_dissolves: { title: 'Water does not win every time', lesson: 'Some ions hold on to each other more tightly than water can pull. When two such ions meet, they do not stay apart. The solubility rules, and the few strong acids and bases, tell you which ones.', example: 'every pair of ions stays apart ✗ → look each new pair up', species, card: 'ni-rules' },
  ni_wrong_solid: { title: 'Look up each new pair', lesson: 'When two solutions are mixed, two new pairs of ions are possible. Neither of them has to form anything. Take each pair to the rules on its own before you decide.', example: 'one of the two must fall out ✗ → look up both, and none, one or the other falls out', species, card: 'ni-rules' },
  ni_reactors_as_spectators: { title: 'Spectators only watch', lesson: 'Spectator ions are in the water before the mixing and still there afterwards, unchanged. The ions that end up together in the product took part, so they are the ones that stay in the net ionic equation.', example: 'Sr²⁺ + SO₄²⁻ → SrSO₄, spectators Sr²⁺ ✗ → the others are the spectators', species, card: 'ni-three' },
  ni_starting_pair: { title: 'They came together, they part in the water', lesson: 'A compound that has dissolved is no longer a pair: its two ions swim separately. After the mixing, one of them may react while the other one only watches. So take one ion from each solution, not both from the same.', example: 'both ions of one starting compound ✗ → one ion from each of the two solutions', species, card: 'ni-three' },
}
