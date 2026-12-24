import type { LessonMistake } from '@/content/parts/types'

// In this order they join their species, so only ever add to the end of a list, and keep the four lists in this order.

export const ZERO_MISTAKES: Record<string, LessonMistake> = {
  gap_stopped_at_rational: { title: 'The factor that is left has zeros too', lesson: 'Dividing out the rational zeros leaves a quadratic. Its zeros are zeros of the polynomial as well, even when they are irrational or not real.', example: 'f(x) = (x − r)(x² + bx + c): only r ✗ → r and both solutions of x² + bx + c = 0', species: 'phantom', card: 'pz-all' },
}

export const COOLING_MISTAKES: Record<string, LessonMistake> = {
  gap_surroundings_ignored: { title: 'Only the difference decays', lesson: 'The temperature itself does not shrink toward zero. What shrinks is the difference from the surroundings, so subtract S from every temperature before you compare them.', example: 'e^(−kt) = T/T₀ ✗ → e^(−kt) = (T − S)/(T₀ − S)', species: 'interest', card: 'em-cooling' },
  gap_surroundings_not_added: { title: 'Add the surroundings back', lesson: 'The exponential part is only the difference that is still left. The temperature is that difference added to the temperature of the surroundings.', example: 'T = (T₀ − S)e^(−kt) ✗ → T = S + (T₀ − S)e^(−kt)', species: 'interest', card: 'em-cooling' },
  gap_warming_sign: { title: 'Something cold starts below the surroundings', lesson: 'When the object starts colder than its surroundings, T₀ − S is negative. Keep that sign: the temperature climbs toward S from below and never passes it.', example: 'T₀ < S: T = S + |T₀ − S|e^(−kt) ✗ → T = S + (T₀ − S)e^(−kt)', species: 'interest', card: 'em-cooling' },
}

export const SPEED_MISTAKES: Record<string, LessonMistake> = {
  gap_rev_not_converted: { title: 'Turn revolutions into radians', lesson: 'Angular speed in radians counts radians, not turns. Every revolution is a full circle of radians, so change the revolutions before you use them.', example: 'n revolutions = n radians ✗ → n revolutions = n · 2π radians', species: 'spin', card: 'am-speed' },
  gap_rev_half_turn: { title: 'A revolution is a full turn', lesson: 'π radians is only halfway around. A whole revolution brings the wheel back to where it started, and that takes twice as much.', example: 'n revolutions = n · π radians ✗ → n · 2π radians', species: 'spin', card: 'am-speed' },
  gap_minutes_not_hours: { title: 'From minutes to hours', lesson: 'In an hour the wheel goes on turning for sixty minutes, so a speed for each hour is sixty times the speed for each minute. Write every unit as a fraction and watch the minutes cancel.', example: 'miles per minute as miles per hour ✗ → miles per minute · minutes in an hour', species: 'spin', card: 'am-units' },
}

export const BEARING_MISTAKES: Record<string, LessonMistake> = {
  gap_bearing_as_angle: { title: 'The change of bearing is outside the triangle', lesson: 'The change of bearing tells how far the path swings away from straight ahead. The angle of the triangle lies between the way back and the new leg, on the other side of that line.', example: 'angle at the turn = change of bearing ✗ → a half turn − change of bearing', species: 'spin', card: 'ot-bearing' },
}
