/**
 * The store app is for anyone's class: the course names drop the family's "Honors", the exam class goes without the
 * exam's name (appInfo.ts), and chemistry counts its own units instead of a textbook's chapters. courses.test.ts has the
 * family's.
 */
import { describe, expect, it, vi } from 'vitest'
import { MODULE_OUTLINES } from './catalog.generated'
import { COURSES } from './courses'
import { SAT_DOMAINS, SAT_RW_DOMAINS, SAT_RW_SKILLS, SAT_SKILLS } from './sat/skills'

vi.mock('@/edition', () => ({
  EDITION: 'store',
  STORE: true,
}))

describe('course names in the store app', () => {
  it('are the plain class names', () => {
    expect(COURSES.map((c) => c.title)).toEqual(['Precalculus', 'Chemistry', 'Geometry', 'College Exam Prep', 'Exam Reading & Writing'])
    expect(COURSES.map((c) => c.short)).toEqual(['Precalculus', 'Chemistry', 'Geometry', 'Exam Prep', 'Exam R&W'])
  })

  it('chemistry has units of its own: numbered from 1, no chapter, none of the book’s titles', () => {
    const chemistry = COURSES.find((c) => c.id === 'chemistry')!
    expect(chemistry.units.map((u) => u.label)).toEqual(chemistry.units.map((_, i) => `Unit ${i + 1}`))
    expect(chemistry.units).toHaveLength(24)
    // The ids are the family's: saved work is filed under them.
    expect(chemistry.units.map((u) => u.id)).toEqual(chemistry.units.map((_, i) => `ch${i + 2}`))
    const book = ['Matter and change', 'Measurements', 'Atomic structure', 'Electrons in atoms', 'Chemical nomenclature', 'The behavior of gases', 'Kinetics']
    for (const title of book) expect(chemistry.units.map((u) => u.title)).not.toContain(title)
    expect(new Set(chemistry.units.map((u) => u.title)).size).toBe(24)
    expect(MODULE_OUTLINES.filter((m) => /\bchapter\b/i.test(m.blurb)).map((m) => m.id)).toEqual([])
  })

  it('the exam’s parts and skills have names of their own, not the College Board’s', () => {
    const parts = [...SAT_DOMAINS, ...SAT_RW_DOMAINS].map((d) => d.title)
    const skills = [...SAT_SKILLS, ...SAT_RW_SKILLS].map((k) => k.title)
    expect(parts).toEqual([
      'Algebra', 'Quadratics and functions', 'Percents, data and chance', 'Geometry and trig',
      'Words and how texts work', 'What a text says', 'Grammar and punctuation', 'Putting ideas together',
    ])
    expect(skills).toHaveLength(30)
    expect(new Set([...parts, ...skills]).size).toBe(38)
    const theirs = /Advanced Math|Problem-Solving|Trigonometry|Craft and|Information and|Conventions|Expression of|in context|Cross-text|Central ideas|Command of|Inference|Boundaries|^Transitions$|Rhetorical|Nonlinear|Equivalent|one variable|two variables|One-variable|Two-variable|statistical claims/i
    expect([...parts, ...skills].filter((title) => theirs.test(title))).toEqual([])
    // The classes say the same, part by part.
    for (const id of ['sat', 'satrw']) {
      const units = COURSES.find((c) => c.id === id)!.units
      expect(units.map((u) => u.label)).toEqual(['Part 1', 'Part 2', 'Part 3', 'Part 4'])
      for (const u of units) expect(parts).toContain(u.title)
    }
    expect(MODULE_OUTLINES.filter((m) => /^(Boundaries|Form, structure)/.test(m.title)).map((m) => m.id)).toEqual([])
  })
})
