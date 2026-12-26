/**
 * The store app is for anyone's class: the course names drop the family's "Honors", and the exam class goes without the
 * exam's name (appInfo.ts). courses.test.ts has the family's.
 */
import { describe, expect, it, vi } from 'vitest'
import { COURSES } from './courses'

vi.mock('@/edition', () => ({
  EDITION: 'store',
  STORE: true,
}))

describe('course names in the store app', () => {
  it('are the plain class names', () => {
    expect(COURSES.map((c) => c.title)).toEqual(['Precalculus', 'Chemistry', 'Geometry', 'College Exam Prep', 'Exam Reading & Writing'])
    expect(COURSES.map((c) => c.short)).toEqual(['Precalculus', 'Chemistry', 'Geometry', 'Exam Prep', 'Exam R&W'])
  })
})
