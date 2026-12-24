import { afterEach, describe, expect, it, vi } from 'vitest'
import { generateProblem, getModule } from '@/content'
import { ContentNotLoaded } from './outline'
import { redraw } from './registry'
import { mixSeed } from './rng'

const TYPE = ['factoring', 'fa.gcf'] as const

/** Makes the type refuse some seeds, as its own checks would. */
function refusing(refused: (seed: number) => boolean) {
  const template = getModule(TYPE[0]).templates.find((t) => t.id === TYPE[1])!
  const { generate } = template
  vi.spyOn(template, 'generate').mockImplementation((seed, knobs) => {
    if (refused(seed)) throw new Error(`refused ${seed}`)
    return generate(seed, knobs)
  })
}

describe('a problem that its own type refuses', () => {
  const quiet = () => vi.spyOn(console, 'error').mockImplementation(() => {})

  afterEach(() => {
    redraw.on = false
    vi.restoreAllMocks()
  })

  it('is heard in a test', () => {
    refusing((seed) => seed === 419)
    expect(() => generateProblem(...TYPE, 419)).toThrow('refused 419')
  })

  it('is another one of the same type for a student, under the seed she asked for', () => {
    const next = generateProblem(...TYPE, mixSeed(419, 1))
    refusing((seed) => seed === 419)
    redraw.on = true
    const log = quiet()
    const made = generateProblem(...TYPE, 419)
    expect(made.answer).toEqual(next.answer)
    expect(made.seed).toBe(419)
    expect(made.id).toBe(`factoring/fa.gcf@1/${(419).toString(36)}`)
    expect(generateProblem(...TYPE, 419)).toEqual(made)
    expect(log).toHaveBeenCalled()
  })

  it('goes on to a later draw when the next one is refused too, and gives up with the first reason', () => {
    refusing((seed) => seed === 419 || seed === mixSeed(419, 1))
    redraw.on = true
    quiet()
    expect(generateProblem(...TYPE, 419).seed).toBe(419)
    vi.restoreAllMocks()
    quiet()
    refusing(() => true)
    expect(() => generateProblem(...TYPE, 419)).toThrow('refused 419')
  })

  it('is not looked for again when only the files of the lesson are missing', () => {
    const template = getModule(TYPE[0]).templates.find((t) => t.id === TYPE[1])!
    const made = vi.spyOn(template, 'generate').mockImplementation(() => {
      throw new ContentNotLoaded(TYPE[0])
    })
    redraw.on = true
    const log = quiet()
    expect(() => generateProblem(...TYPE, 419)).toThrow(ContentNotLoaded)
    expect(made).toHaveBeenCalledTimes(1)
    expect(log).not.toHaveBeenCalled()
  })
})
