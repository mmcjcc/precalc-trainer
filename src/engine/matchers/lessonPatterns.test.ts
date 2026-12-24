import { afterEach, describe, expect, it } from 'vitest'
import { ERROR_PATTERNS } from './catalog'
import { lessonPatterns, onLessonPatterns, registerLessonPatterns } from './lessonPatterns'

const mistake = (title: string) => ({ title, lesson: 'The rule.', example: 'a ✗ → b', species: 'sign' })
const catalog = ERROR_PATTERNS as Record<string, { title: string } | undefined>

afterEach(() => {
  registerLessonPatterns('fixtureA', {})
  registerLessonPatterns('fixtureB', {})
  registerLessonPatterns('vectors', {})
})

describe('the lessons’ own mistakes', () => {
  it('join the catalog, and a lesson registered again replaces only its own', () => {
    const size = Object.keys(catalog).length
    registerLessonPatterns('fixtureA', { fxa_one: mistake('One'), fxa_two: mistake('Two') })
    expect(catalog.fxa_one?.title).toBe('One')
    registerLessonPatterns('fixtureA', { fxa_two: mistake('Two again') })
    expect(catalog.fxa_one).toBeUndefined()
    expect(catalog.fxa_two?.title).toBe('Two again')
    expect(Object.keys(catalog)).toHaveLength(size + 1)
  })

  it('never take an id that is somebody else’s, and change nothing when refused', () => {
    registerLessonPatterns('fixtureA', { fxa_one: mistake('One') })
    expect(() => registerLessonPatterns('fixtureB', { fxb_new: mistake('New'), fxa_one: mistake('Mine') })).toThrow(/already in the catalog/)
    expect(() => registerLessonPatterns('fixtureB', { no_sign_flip: mistake('Mine') })).toThrow(/already in the catalog/)
    expect(catalog.fxb_new).toBeUndefined()
    expect(catalog.fxa_one?.title).toBe('One')
  })

  it('carry the prefix of a listed lesson, and come in the list’s order, not the order of registering', () => {
    expect(() => registerLessonPatterns('vectors', { vector_oops: mistake('No') })).toThrow(/must start with "vec_"/)
    registerLessonPatterns('fixtureA', { fxa_one: mistake('One') })
    const before = lessonPatterns().map((p) => p.id)
    registerLessonPatterns('vectors', { vec_b: mistake('B'), vec_a: mistake('A') })
    expect(lessonPatterns().map((p): string => p.id)).toEqual(['vec_b', 'vec_a', ...before])
  })

  it('tell whoever listens, until they stop', () => {
    let calls = 0
    const stop = onLessonPatterns(() => calls++)
    registerLessonPatterns('fixtureA', {})
    stop()
    registerLessonPatterns('fixtureA', {})
    expect(calls).toBe(1)
  })
})
