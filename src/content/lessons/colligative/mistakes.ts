import type { LessonMistake } from '@/content/parts/types'

/** The Mole Muddler's family. */
const species = 'mole'

/** In this order they join the species, so only ever add to the end. */
export const MISTAKES: Record<string, LessonMistake> = {
  co_particles_left_out: { title: 'A salt counts more than once', lesson: 'Freezing and boiling points feel every particle in the water. A salt comes apart into ions, and each ion is a particle of its own. The factor i in the formula stands for that.', example: 'ΔT = K × m for a salt ✗ → ΔT = i × K × m', species, card: 'co-count' },
  co_rank_by_molality: { title: 'Molality is only half of it', lesson: 'The molality counts formula units, not particles. Multiply it by the particles that each unit gives, and compare those products.', example: 'the bigger m has more particles ✗ → the bigger i × m has more particles', species, card: 'co-count' },
  co_point_reversed: { title: 'Which way do the points move?', lesson: 'More particles push the freezing point down, the boiling point up, and the vapor pressure down. Fewer particles leave all three closer to pure water. Say that sentence first, and then pick the end you need.', example: 'more particles, higher freezing point ✗ → more particles, lower freezing point', species, card: 'co-shift' },
  co_kf_for_kb: { title: 'Kf freezes, Kb boils', lesson: 'Every solvent has two constants. The small letter says which change it belongs to: f for freezing and b for boiling.', example: 'boiling: i × Kf × m ✗ → boiling: i × Kb × m', species, card: 'co-shift' },
  co_point_wrong_way: { title: 'Down to freeze, up to boil', lesson: 'Dissolved particles get in the way of freezing and of boiling, so the liquid range grows at both ends. The change is taken away from the freezing point and added to the boiling point.', example: 'freezing point + ΔT ✗ → freezing point − ΔT', species, card: 'co-shift' },
  co_change_as_point: { title: 'A change is not a temperature', lesson: 'ΔT says how far the boiling point moves. The new boiling point is where it lands, and it starts from the boiling point of the pure solvent.', example: 'new boiling point = ΔT ✗ → new boiling point = old one + ΔT', species, card: 'co-shift' },
  co_k_multiplied: { title: 'Backwards means divide', lesson: 'For a solute that stays whole, ΔT is K times m. To get m back out of it, divide ΔT by K.', example: 'm = ΔT × K ✗ → m = ΔT ÷ K', species, card: 'co-mass' },
  co_molality_as_moles: { title: 'Per kilogram is not yet how many', lesson: 'A molality tells you the moles for one whole kilogram of solvent. Your beaker holds a different amount, so multiply by its kilograms to get the moles that are really in it.', example: 'mol = m ✗ → mol = m × kg of solvent', species, card: 'co-mass' },
}
