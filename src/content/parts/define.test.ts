import { afterAll, describe, expect, it } from 'vitest'
import { ERROR_PATTERNS } from '@/engine'
import type { ErrorPatternId, ModuleId } from '@/shared/types'
import { getModule, MODULES } from '../registry'
import { cardForMistake, commonRefusals, defineLesson, drawLesson, lessonDef, lessonDefs, lessonMistakes, TRIES } from './define'
import { loadedBy, otherModulesLoadedBy } from './importGraph'
import { FIXTURE_LESSON as LESSON, QUADRATIC, RATE, VECTOR } from './kit.fixture'
import type { LessonDef, PartsAnswer, PartsTemplate } from './types'

const module = defineLesson(LESSON)
const make = (t: PartsTemplate, seed: number) => module.templates.find((x) => x.id === t.id)!.generate(seed, {})

/** The fixture with some of it changed, under a name of its own. */
const variant = (id: string, more: Partial<LessonDef>): LessonDef => ({
  ...LESSON,
  id,
  templates: LESSON.templates.map((t) => ({ ...t, id: `${id}.${t.id}` })),
  mistakes: Object.fromEntries(Object.entries(LESSON.mistakes).map(([k, m]) => [`${id}_${k}`, m])),
  ...more,
})

describe('defineLesson', () => {
  it('registers the module, its cards, its catalog entries and its definition', () => {
    expect(getModule('kitFixture' as ModuleId)).toBe(module)
    expect(module.ruleCards).toBe(LESSON.cards)
    expect(module.templates.map((t) => [t.id, t.version])).toEqual([['fx.vector', 1], ['fx.rate', 1], ['fx.quadratic', 2]])
    expect(ERROR_PATTERNS['fx_no_root' as ErrorPatternId]).toMatchObject({ id: 'fx_no_root', title: 'The square of the length' })
    expect(lessonDef('kitFixture')).toBe(LESSON)
    expect(lessonDefs()).toContain(LESSON)
    expect(lessonMistakes().filter((m) => m.lessonId === 'kitFixture').map((m): string => m.id)).toEqual(Object.keys(LESSON.mistakes))
  })

  it('can be called again for the same lesson without a second copy', () => {
    const before = MODULES.length
    defineLesson(LESSON)
    expect(MODULES).toHaveLength(before)
    expect(lessonDefs().filter((d) => d.id === 'kitFixture')).toHaveLength(1)
  })

  it.each<[string, Partial<LessonDef>, RegExp]>([
    ['twoTemplates', { templates: [{ ...VECTOR, id: 'q.a' }, { ...RATE, id: 'q.a' }] }, /q\.a is declared twice/],
    ['twoCards', { cards: [...LESSON.cards, LESSON.cards[0]!] }, /fx-component is declared twice/],
    ['taken', { templates: [VECTOR] }, /fx\.vector already belongs to kitFixture/],
    ['lostCard', { cardFor: { geo_magnitude_no_root: 'fx-nowhere' } }, /rule card fx-nowhere is not in this lesson/],
    ['takenMistake', { mistakes: { fx_no_root: LESSON.mistakes.fx_no_root! } }, /already in the catalog/],
  ])('refuses a lesson with a fault: %s', (id, more, why) => {
    expect(() => defineLesson(variant(id, more))).toThrow(why)
    expect(lessonDef(id)).toBeUndefined()
    expect(MODULES.some((m) => m.id === (id as ModuleId))).toBe(false)
  })
})

describe('a problem', () => {
  it('carries what every screen needs', () => {
    const p = make(VECTOR, 12)
    const a = p.answer as PartsAnswer
    expect(p).toMatchObject({ id: 'kitFixture/fx.vector@1/c', kind: 'parts', skill: 'fx.vector', title: 'A vector between two points', start: null, canonical: [], graph: { kind: 'none' } })
    expect(p.instructions).toBe('Answer one part at a time. Each part is checked on its own.')
    expect(p.statementText).toBe(a.prompt)
    expect(p.params).toMatchObject({ variant: 'points', trap: a.trap })
    expect(a.expectedDisplay).toMatch(/^Component form: ⟨−?\d+, −?\d+⟩; Magnitude: /)
    const trap = a.parts.find((x) => x.id === a.trapPart)!.traps.find((t) => t.id === a.trap)!
    expect(a.trapAnswer).toBe(trap.answer)
  })

  it('lists every card a part or a slip can open, once', () => {
    const a = make(VECTOR, 3).answer as PartsAnswer
    expect(a.ruleCards).toEqual(['fx-component', 'fx-size', 'fx-reverse'])
  })

  it('is the same for the same seed, whatever was drawn before', () => {
    const first = make(QUADRATIC, 40)
    make(QUADRATIC, 41)
    expect(make(QUADRATIC, 40)).toEqual(first)
  })

  it('has its version in its id', () => {
    expect(make(QUADRATIC, 1).id).toBe('kitFixture/fx.quadratic@2/1')
  })
})

describe('the promised slip', () => {
  const tally = (t: PartsTemplate) => {
    const counts: Record<string, number> = {}
    for (let seed = 1; seed <= 300; seed++) {
      const id = (make(t, seed).answer as PartsAnswer).trap!
      counts[id] = (counts[id] ?? 0) + 1
    }
    return counts
  }
  it('comes out evenly over seeds', () => {
    const counts = tally(VECTOR)
    expect(Object.keys(counts).sort()).toEqual(['fx_added', 'fx_no_root', 'fx_reversed'])
    for (const n of Object.values(counts)) expect(Math.abs(n - 100)).toBeLessThan(30)
  })
  it('follows the draft when it names one', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const { drawn } = drawLesson(QUADRATIC, LESSON, seed)
      expect(drawn!.answer.trap).toBe(drawn!.draft.promise![0])
    }
  })
  it('falls back to a slip the draw has', () => {
    const wants: PartsTemplate = { ...VECTOR, id: 'wants', draw: (rng, seed) => ({ ...VECTOR.draw(rng, seed)!, promise: ['fx_upside_down' as ErrorPatternId] }) }
    const drawn = [1, 2, 3, 4, 5, 6].map((seed) => drawLesson(wants, LESSON, seed).drawn).find(Boolean)!
    expect(['fx_added', 'fx_no_root', 'fx_reversed']).toContain(drawn.answer.trap)
  })
})

describe('drawing again', () => {
  it('skips the numbers a template turns down, and stays with the seed', () => {
    let calls = 0
    const picky: PartsTemplate = { ...VECTOR, draw: (rng, seed) => (++calls % 5 === 0 ? VECTOR.draw(rng, seed) : null) }
    const { drawn, refusals } = drawLesson(picky, LESSON, 7)
    expect(drawn).not.toBeNull()
    expect(refusals.length).toBeGreaterThanOrEqual(4)
  })

  it('gives up with the reasons, most common first', () => {
    const id = 'hopeless'
    const never = defineLesson(
      variant(id, {
        templates: [
          { ...RATE, id: 'hopeless.null', draw: () => null },
          {
            ...VECTOR,
            id: 'hopeless.leak',
            draw: (rng, seed) => {
              const d = VECTOR.draw(rng, seed)
              const size = d?.parts[1]
              return d && size?.kind === 'exact' ? { ...d, prompt: `${d.prompt} Its length is ${size.answer}.` } : null
            },
          },
        ],
      }),
    )
    expect(() => never.templates[0]!.generate(3, {})).toThrow(`hopeless.null, seed 3: no good problem in ${TRIES} draws. Most common: ${TRIES} × the template turned its own numbers down`)
    expect(() => never.templates[1]!.generate(3, {})).toThrow(/× b: the answer “.*” can be read in the prompt/)
  })

  it('survives a draw that throws, and marks it as the lesson’s fault', () => {
    let calls = 0
    const shaky: PartsTemplate = {
      ...VECTOR,
      draw: (rng, seed) => {
        if (++calls === 1) throw new Error('division by zero')
        return VECTOR.draw(rng, seed)
      },
    }
    const { drawn, refusals } = drawLesson(shaky, LESSON, 7)
    expect(drawn).not.toBeNull()
    expect(refusals[0]).toMatchObject({ text: 'the draw threw: division by zero', lesson: true })
  })

  it('counts refusals that differ only in their numbers as one', () => {
    const text = (n: number) => ({ text: `a: the answer “${n}” can be read in the prompt`, lesson: false })
    expect(commonRefusals([text(4), text(5), { text: 'other', lesson: false }])).toEqual(['2 × a: the answer “4” can be read in the prompt', '1 × other'])
  })
})

it('the card for a slip: the lesson’s choice for a borrowed one, the slip’s own, then the part’s', () => {
  const part = drawLesson(VECTOR, LESSON, 2).drawn!.answer.parts[1]!
  const id = (s: string) => s as ErrorPatternId
  expect(cardForMistake(LESSON, part, id('fx_reversed'))).toBe('fx-reverse')
  expect(cardForMistake(LESSON, part, id('fx_no_root'))).toBe('fx-size')
  expect(cardForMistake({ ...LESSON, cardFor: { geo_magnitude_no_root: 'fx-rate' } }, part, 'geo_magnitude_no_root')).toBe('fx-rate')
})

/**
 * A lesson's test loads the lesson and the kit, and must stay quick: so nothing the kit imports may register another
 * module. The walk reads the source files, so it also names the path that broke the rule.
 */
describe('the import graph', () => {
  it.each(['/src/content/parts/define.ts', '/src/content/parts/testing.ts'])('%s loads no other module', (start) => {
    expect(loadedBy(start).size).toBeGreaterThan(20)
    expect(otherModulesLoadedBy(start)).toEqual([])
  })
})

afterAll(() => {
  // Other tests in this worker must not meet the fixture among the real modules.
  for (const m of MODULES.filter((x) => ['kitFixture', 'hopeless'].includes(x.id))) MODULES.splice(MODULES.indexOf(m), 1)
})
