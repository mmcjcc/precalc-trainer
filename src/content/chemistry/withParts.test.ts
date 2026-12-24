/** The chemistry helpers with the parts kit, the way a lesson uses them: the numbers are chapter 12's and 14's hand-worked cases. */
import { describe, expect, it } from 'vitest'
import { agreeing, gradePart, measuredPart, type MeasuredBase, type MeasuredSlip } from '@/content/parts/grade'
import type { ErrorPatternId } from '@/shared/types'
import { CONSTANTS } from './constants'
import { moleRatio, reaction } from './equations'
import { molarMassOf } from './masses'
import { answerText, chainTask, honestRoutes, kelvin } from './measure'

const base: MeasuredBase = { id: 'a', label: 'Answer', hint: 'h', nudge: 'n', ruleCard: 'card', reveal: ['r'], wrongNote: 'Look again.' }
// Only the grading is under test, so any distinct ids that exist will do.
const IDS: ErrorPatternId[] = ['mo_molar_mass_inverted', 'mo_stopped_at_moles', 'mo_avogadro_inverted', 'mo_diatomic_single', 'mo_hydrate_water_once']
const slips = (...tasks: MeasuredSlip['task'][]): MeasuredSlip[] => tasks.map((task, i) => ({ id: IDS[i]!, task, witness: `slip ${i}` }))

describe('a measured part built from these helpers', () => {
  it('5.396 g Al to g Cl2', () => {
    const r = reaction('c.alcl3')
    const M = { Al: molarMassOf('Al'), Cl2: molarMassOf('Cl2') }
    const [up, down] = moleRatio(r, 'Al', 'Cl2')
    const [flipUp, flipDown] = moleRatio(r, 'Cl2', 'Al')
    const task = chainTask('5.396', ['/', M.Al], up, down, ['*', M.Cl2])
    const part = measuredPart(
      base,
      task,
      slips(
        chainTask('5.396', ['/', M.Al], ['*', M.Cl2]),
        chainTask('5.396', ['/', M.Al], flipUp, flipDown, ['*', M.Cl2]),
        chainTask('5.396', up, down),
        chainTask('5.396', ['/', M.Al], up, down),
        chainTask('5.396', ['/', M.Al], up, down, up, ['*', M.Cl2]),
      ),
    )
    expect(part.answer).toBe('21.27')
    expect(part.traps.map((t) => t.answer)).toEqual(['14.18', '9.453', '8.094', '0.3000', '63.81'])
    expect(gradePart(part, { a: '21.27' }).verdict).toBe('correct')
    for (const t of part.traps) expect(gradePart(part, { a: t.answer })).toMatchObject({ verdict: 'mistake', mistake: t.id })
    // Moles rounded to four figures and carried on, or kept to five, and the periodic table's own weights.
    const moles = chainTask('5.396', ['/', M.Al], up, down)
    const carried = [0, 1].map((guard) => chainTask(answerText(moles, guard), ['*', M.Cl2]))
    expect(agreeing(task, [...carried, ...honestRoutes(task, { masses: ['Al', 'Cl2'] })])).toBe(true)
  })

  it('PV = nRT, and numbers where the other R would change the answer are caught', () => {
    const T = kelvin('26')
    const task = chainTask('1.25', ['*', '3.40'], ['/', CONSTANTS.gasAtm], ['/', T])
    const part = measuredPart(
      base,
      task,
      slips(
        chainTask('1.25', ['*', '3.40'], ['/', CONSTANTS.gasKPa], ['/', T]),
        chainTask('1.25', ['*', '3.40'], ['/', CONSTANTS.gasAtm], ['/', '26']),
        chainTask(CONSTANTS.gasAtm, ['*', T], ['/', '1.25'], ['/', '3.40']),
      ),
    )
    expect(part.answer).toBe('0.173')
    expect(part.traps.map((t) => t.answer)).toEqual(['0.00171', '1.99', '5.77'])
    const sources = { constants: [CONSTANTS.gasAtm], celsius: ['26'] }
    expect(agreeing(task, honestRoutes(task, sources))).toBe(true)
    // To four figures 0.08206 gives 0.1732 and 0.0821 gives 0.1731: a lesson must draw again.
    const fine = chainTask('1.250', ['*', '3.400'], ['/', CONSTANTS.gasAtm], ['/', '299.0'])
    expect(agreeing(fine, honestRoutes(fine, { constants: [CONSTANTS.gasAtm] }))).toBe(false)
  })
})
