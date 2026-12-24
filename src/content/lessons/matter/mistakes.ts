import type { LessonMistake } from '@/content/parts/types'

/** The Particle Pickpocket's family: what a sample is made of. */
const species = 'atom'

/**
 * In this order they join the species, so only ever add to the end. Each text names all the choices of a part or none of them:
 * a student reads it while later parts are still open.
 */
export const MISTAKES: Record<string, LessonMistake> = {
  mt_compound_as_mixture: { title: 'Joined is not the same as mixed', lesson: 'Count the kinds of particle, not the elements. Atoms that are joined in a fixed ratio make one kind of particle, and that is one substance.', example: 'several elements in a fixed ratio: a homogeneous mixture ✗ → a compound', species },
  mt_uniform_is_pure: { title: 'Looking the same is not enough', lesson: 'A pure substance (an element or a compound) has one kind of particle. A homogeneous mixture has several, spread out so evenly that you cannot see them.', example: 'no parts to be seen: a pure substance ✗ → a pure substance or a mixture, so ask what it is made of', species },
  mt_element_compound: { title: 'Element or compound?', lesson: 'An element has one kind of atom, and one symbol names it. A compound has two or more kinds, joined in a fixed ratio.', example: 'two symbols in the formula: an element ✗ → a compound', species },
  mt_filter_dissolved: { title: 'A filter cannot catch what is dissolved', lesson: 'Dissolved particles are about as small as the water around them, so they run through the paper with it. Look for another difference between the two.', example: 'a clear solution: pour it through paper ✗ → use what boils, what stays behind or what travels', species },
  mt_dissolving_chemical: { title: 'Spread out, but still the same', lesson: 'When something dissolves, melts or boils, its particles only move apart or change places. Bring them back together and you have the old substance again.', example: 'a solid melts: chemical ✗ → physical', species },
  mt_new_substance_missed: { title: 'Something new has formed', lesson: 'Compare what is there at the end with what was there at the start. When it has other properties and does not simply turn back, the atoms have been joined in a new way.', example: 'a new substance with new properties: physical ✗ → chemical', species },
  mt_intensive_extensive: { title: 'Cut the sample in half', lesson: 'An extensive property is halved together with the sample. An intensive property stays as it was, because it belongs to the substance and not to the amount.', example: 'the same for a crumb and a whole bar: extensive ✗ → intensive', species },
}
