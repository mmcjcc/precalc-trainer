import type { LessonMistake } from '@/content/parts/types'

/** The Electron Hoarder's family: ions already live there. */
const species = 'bonding'

/** In this order they join the species, so only ever add to the end. */
export const MISTAKES: Record<string, LessonMistake> = {
  aq_molecule_splits: { title: 'Molecules stay in one piece', lesson: 'A sugar or an alcohol dissolves molecule by molecule. The bonds inside each molecule hold, so there are no ions and no loose atoms in the water.', example: 'one sugar molecule → a heap of atoms ✗ → one dissolved molecule', species, card: 'aq-electrolytes' },
  aq_strong_for_weak: { title: 'Not every acid or base is strong', lesson: 'Only a short list of acids and bases comes apart completely. With all the others, most of the molecules stay whole and just a few make ions at any moment.', example: 'every acid splits completely ✗ → only the ones on the short list do', species, card: 'aq-electrolytes' },
  aq_salt_stays_whole: { title: 'Dissolving takes the formula apart', lesson: 'A formula with ions in it does not swim around as one unit. Water pulls the ions off one by one, and each of them counts as a particle of its own. Strong acids come apart in the same way.', example: 'Ca(OH)₂ in water: one particle ✗ → Ca²⁺ + OH⁻ + OH⁻', species, card: 'aq-count' },
  aq_polyatomic_split: { title: 'A polyatomic ion leaves as one piece', lesson: 'The atoms inside a polyatomic ion are held by covalent bonds, and water does not break those. Count the ion once, however many atoms it has.', example: 'OH⁻ → O and H ✗ → OH⁻ stays OH⁻', species, card: 'aq-count' },
  aq_colloid_suspension: { title: 'Does it settle?', lesson: 'Colloids and suspensions both scatter light. Time tells them apart, and so does filter paper: the bigger pieces of a suspension sink and get caught, the smaller ones of a colloid do neither.', example: 'it scatters light, so it must settle ✗ → watch it, or filter it', species, card: 'aq-mixtures' },
  aq_cloudy_solution: { title: 'A solution is clear', lesson: 'Single ions and molecules are too small to scatter light. If you can see the beam from the side, there are bigger pieces in the mixture, even when it looks the same all the way through.', example: 'the beam shows, and it is a solution ✗ → the beam shows, so the pieces are too big for one', species, card: 'aq-mixtures' },
  aq_unlike_dissolves: { title: 'Like goes with like', lesson: 'Charges pull on charges. Ions and polar molecules go with a polar solvent, and nonpolar molecules go with a nonpolar one. Ask first whether the solute has charges or charged ends.', example: 'polar with nonpolar ✗ → polar with polar, nonpolar with nonpolar', species, card: 'aq-like' },
}
