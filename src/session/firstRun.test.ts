import { describe, expect, it } from 'vitest'
import { COURSES, unitsWithModules, type CourseDef } from '@/content'
import { defaultUnit } from './firstRun'

describe('where a class with no unit chosen opens', () => {
  const unit = (id: string, moduleId: string) => ({ id, label: id, title: id, moduleIds: [moduleId] })

  it('a chapter added later never moves an older student, and never changes where a new one starts', () => {
    const chemistry: CourseDef = {
      id: 'chemistry',
      title: 'Chemistry',
      short: 'Chemistry',
      units: [unit('ch3', 'sigFigs'), unit('ch11', 'reactions'), unit('ch12', 'moles'), unit('ch25', 'atoms')],
    }
    expect(defaultUnit(chemistry, false).id).toBe('ch11')
    expect(defaultUnit(chemistry, true).id).toBe('ch3')
  })

  it('a class with no such unit opens on its last one for an older student', () => {
    const other: CourseDef = { id: 'other', title: 'Other', short: 'Other', units: [unit('a', 'sigFigs'), unit('b', 'atoms')] }
    expect(defaultUnit(other, false).id).toBe('b')
  })

  it('every class still has the unit an older student opens on', () => {
    const opened = Object.fromEntries(COURSES.filter((c) => unitsWithModules(c).length > 0).map((c) => [c.id, defaultUnit(c, false).id]))
    expect(opened).toMatchObject({ precalc: 'unit7', chemistry: 'ch11', geometry: 'g12' })
  })
})
