import { describe, expect, it } from 'vitest'
import { COURSES, getModule, getReview, modulesInUnit, resolveReview, SAT_DOMAINS, unitReviewId, unitReviews } from '@/content'

describe('review definitions', () => {
  it('reads Unit 1 topics from the registry, including every inequality template', () => {
    const review = getReview('unit1')
    expect(review?.title).toBe('Unit 1 review')
    const topics = resolveReview(review!)
    // Saved Unit 1 sets name these topics: every id of the list that used to be written out is still a topic.
    expect(topics.map((t) => t.moduleId)).toEqual([
      'numberLine',
      'graphFeatures',
      'domainRange',
      'composition',
      'functionOps',
      'transformations',
      'piecewiseRate',
      'inequalities',
      'evenOdd',
      'inverses',
      'diffQuotient',
    ])
    expect(topics.map((t) => t.id)).toEqual(topics.map((t) => t.moduleId))
    expect(topics.every((t) => t.weight === undefined)).toBe(true)
    for (const topic of topics) {
      const mod = getModule(topic.moduleId)
      expect(topic.title).toBe(mod.title)
      expect(topic.templates.map((t) => t.id)).toEqual(mod.templates.map((t) => t.id))
    }
    const inequalities = topics.find((t) => t.moduleId === 'inequalities')!
    expect(inequalities.templates).toHaveLength(4)
    expect(inequalities.templates.map((t) => t.id)).toEqual([
      'ineq.linear',
      'ineq.distribute',
      'ineq.fraction',
      'ineq.compound',
    ])
    const ids = topics.map((t) => t.moduleId)
    expect(ids).not.toContain('propertiesDrill')
    expect(ids).not.toContain('sigFigs')
    expect(ids).not.toContain('atoms')
    expect(ids).not.toContain('electrons')
    expect(ids).not.toContain('quantumNumbers')
    expect(ids).not.toContain('periodic')
  })
})

describe('a review for every unit, from courses.ts', () => {
  const units = COURSES.flatMap((course) => course.units)

  it('every unit with two modules has one with a topic per module, and a unit with fewer has none', () => {
    let made = 0
    for (const unit of units) {
      const mods = modulesInUnit(unit).filter((m) => m.templates.length > 0)
      const id = unitReviewId(unit)
      if (mods.length >= 2) {
        made++
        expect(id, unit.id).toBeDefined()
        expect(resolveReview(getReview(id!)!).map((t) => t.moduleId), unit.id).toEqual(mods.map((m) => m.id))
      } else if (!SAT_DOMAINS.some((d) => d.unitId === unit.id)) {
        expect(id, unit.id).toBeUndefined()
      }
    }
    expect(made).toBeGreaterThanOrEqual(18)
  })

  it('ids and titles are unique, so no two classes share a review', () => {
    const reviews = unitReviews()
    expect(new Set(reviews.map((r) => r.id)).size).toBe(reviews.length)
    expect(new Set(reviews.map((r) => r.title)).size).toBe(reviews.length)
    expect(getReview('g1')?.title).toBe('Geometry Unit 1 review')
    expect(getReview('unit2')?.title).toBe('Unit 2 review')
    expect(getReview('ch5')?.title).toBe('Chemistry Chapter 5 review')
    // The SAT Math units keep the reviews of the skill map.
    expect(getReview('sat-algebra')?.satKind).toBe('sat-domain')
  })
})
