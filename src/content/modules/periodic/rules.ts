/**
 * Rule cards for the periodic table. Shown on hint rung 2, while the part can still be answered, so no
 * card has a number or a reason sentence that a template can ask for. The families, the classes and the
 * block letters are the words to learn: the card names them all, never one alone, and never beside the
 * element a problem asks about (`cardLeaks` in grade.ts, checked on every seed). Examples use everyday
 * elements or none, and no example states an answer.
 */
import type { RuleCard } from '@/content/types'
import type { PtWhyReason } from '@/content/types'
import type { ErrorPatternId } from '@/shared/types'

export const WHY_TEXT: Record<PtWhyReason, string> = {
  protons: 'More protons pull on the same shell',
  shells: 'There is another shell of electrons',
  shielding: 'Inner electrons shield the outer electrons',
}

export const PT_RULES: readonly RuleCard[] = [
  {
    id: 'pt.row',
    title: 'Count the rows from the top',
    body: 'The period is the row the element sits in, starting at the top of the table. It is not the count of electrons in the outer shell.',
    example: 'the outer-shell count of sodium used as its period ✗ → count the rows down to sodium',
  },
  {
    id: 'pt.column',
    title: 'Count the columns from the left',
    body: 'The group is the column. Use the long form of the table and count every column from the left, including the middle ten. The two rows set below the main table are not given a column number.',
    example: 'only the tall columns counted for chlorine ✗ → the ten short middle columns count too',
  },
  {
    id: 'pt.block',
    title: 'The block is the last subshell',
    body: 'The block letter is the subshell that receives the last electron. The first two columns are the s block, the six columns on the right are the p block, the ten in the middle are the d block, and the two rows below the table are the f block. Helium is the exception: it is printed above the p block, but its electrons fill the first shell, which has only an s subshell.',
    example: 'helium placed by its column ✗ → the subshell that filled last decides the block',
  },
  {
    id: 'pt.class',
    title: 'Left, right, or the staircase',
    body: 'Metals are to the left of the staircase and in the two rows below the table. Nonmetals are to the right of it, and hydrogen is a nonmetal too, even though it sits at the top of the first column. Six elements along the staircase are the metalloids, with some properties of each: boron, silicon, germanium, arsenic, antimony, and tellurium. Aluminum touches the staircase as well, but it is a metal.',
    example: 'aluminum counted with the metalloids because it touches the staircase ✗ → only the six named here count',
  },
  {
    id: 'pt.family',
    title: 'Match the column to its family',
    body: 'The first column, other than hydrogen, is the alkali metals. The second column is the alkaline earth metals. The ten middle columns are the transition metals. The column just before the last is the halogens, and the last column is the noble gases.',
    example: 'hydrogen given the family of its column ✗ → hydrogen is in none of these families',
  },
  {
    id: 'pt.valence',
    title: 'Only the outer shell counts',
    body: 'Valence electrons are the electrons in the outermost shell, not every electron in the atom and not the row number. On the right side of the table, take ten off the column number. Helium is a pair, not the count used for the later noble gases.',
    example: 'the column number of sulfur, 16, used as its valence count ✗ → take ten off',
  },
  {
    id: 'pt.rank',
    title: 'Radius and ionization energy run opposite ways',
    body: 'Atomic radius and metallic character grow down a column and toward the left. First ionization energy and electronegativity grow up a column and toward the right. A diagonal counts only when both of those pulls agree.',
    example: 'asked for smallest to largest, listed from the largest ✗ → start at the end the question names',
  },
  {
    id: 'pt.size',
    title: 'Ions change size when electrons move',
    body: 'A positive ion has lost electrons, so the nucleus pulls a smaller cloud in more tightly than in the atom. A negative ion has gained electrons, and that extra repulsion spreads the cloud out past the atom.',
    example: 'a positive ion called larger than its atom ✗ → the neutral atom is larger',
  },
  {
    id: 'pt.iso',
    title: 'Same electrons, so compare protons',
    body: 'Ions in one isoelectronic series hold the same number of electrons. The ion with fewer protons holds that cloud less tightly, so it is larger. The electron count of the neutral atom is not the size order.',
    example: 'ions ordered by the electrons of their neutral atoms ✗ → fewer protons means the larger ion',
  },
  {
    id: 'pt.why',
    title: 'Same row or a new row',
    body: 'Elements in one row share an outer shell. Across that row the nucleus pulls harder as you move right. Down a column there is a new shell, and the inner electrons stand between the nucleus and the outer electron.',
    example: 'two neighbors in one row, explained by a new shell ✗ → the nucleus pulls harder on the shell they share',
  },
]

const RULE_INDEX = new Map(PT_RULES.map((card) => [card.id, card]))

export function ptRule(id: string): RuleCard {
  const card = RULE_INDEX.get(id)
  if (!card) throw new Error(`missing periodic rule card ${id}`)
  return card
}

/** Which card to put first when she hits this slip. */
export const PT_RULE_FOR: Partial<Record<ErrorPatternId, string>> = {
  pt_trend_reversed: 'pt.rank',
  pt_radius_like_ionization: 'pt.rank',
  pt_group_number_valence: 'pt.valence',
  pt_hydrogen_metal: 'pt.class',
  pt_helium_p_block: 'pt.block',
  pt_cation_larger: 'pt.size',
  pt_anion_smaller: 'pt.size',
  pt_isoelectronic_electron_count: 'pt.iso',
  pt_period_as_valence: 'pt.row',
  pt_f_as_d_block: 'pt.block',
  pt_helium_octet: 'pt.valence',
  pt_valence_is_atomic_number: 'pt.valence',
  pt_valence_is_period: 'pt.valence',
  pt_alkaline_called_alkali: 'pt.family',
  pt_alkali_called_alkaline: 'pt.family',
  pt_metalloid_called_metal: 'pt.class',
  pt_metal_called_metalloid: 'pt.class',
  pt_why_shells_across_period: 'pt.why',
  pt_why_shielding_same_shell: 'pt.why',
  pt_why_protons_down_group: 'pt.why',
}
