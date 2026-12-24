/**
 * The lessons built with the parts kit, checked by rule, so that adding one never edits a test: every folder is listed in
 * shared/lessons.ts and registered once, every lesson has a prefix of its own and one place in one class, and Home shows
 * it where that class lists it.
 */
import { describe, expect, it } from 'vitest'
import { COURSES, hasModule, MODULES, modulesInUnit } from '@/content'
import { lessonDefs, lessonExtensions, lessonOf } from '@/content/parts/define'
import { otherModulesLoadedBy } from '@/content/parts/importGraph'
import { ERROR_PATTERNS, lessonPatterns } from '@/engine'
import { isLessonId, lessonOrder, LESSONS, type LessonEntry } from '@/shared/lessons'

const FOLDERS = Object.keys(import.meta.glob('./*/index.ts')).map((path) => path.split('/')[1]!)
const LISTED: readonly LessonEntry[] = LESSONS
const written = LISTED.filter((l) => FOLDERS.includes(l.id) && !l.extends)
/** Folders that add problem types to modules that exist already. */
const adding = LISTED.filter((l) => FOLDERS.includes(l.id) && l.extends)

describe('the parts-kit lessons', () => {
  it('are listed once, each with a prefix no other mistake uses', () => {
    expect(new Set(LESSONS.map((l) => l.id)).size).toBe(LESSONS.length)
    expect(new Set(LESSONS.map((l) => l.prefix)).size).toBe(LESSONS.length)
    const others = Object.keys(ERROR_PATTERNS).filter((id) => !lessonPatterns().some((p) => p.id === id))
    for (const { prefix } of LESSONS) {
      expect(prefix).toMatch(/^[a-z][a-z0-9]*$/)
      expect(others.filter((id) => id.startsWith(`${prefix}_`)), prefix).toEqual([])
    }
  })

  it('have a line in shared/lessons.ts for every folder', () => {
    expect(FOLDERS.filter((id) => lessonOrder(id) < 0)).toEqual([])
  })

  it('register once each, with problem types and rule cards', () => {
    for (const { id, prefix } of written) {
      const mine = MODULES.filter((m) => m.id === id)
      expect(mine, id).toHaveLength(1)
      expect(mine[0]!.templates.length, id).toBeGreaterThan(0)
      expect(mine[0]!.ruleCards.length, id).toBeGreaterThan(0)
      for (const t of mine[0]!.templates) expect(t.id.startsWith(`${prefix}.`), t.id).toBe(true)
    }
    // Nothing registers a lesson that has no folder, and lessonDefs keeps the list's order.
    expect(MODULES.filter((m) => isLessonId(m.id)).map((m) => m.id).sort()).toEqual(written.map((l) => l.id).sort())
    expect(lessonDefs().map((d) => d.id)).toEqual(written.map((l) => l.id))
  })

  it.each(written.map((l) => l.id))('%s loads no other module’s problems, so its tests stay quick', (id) => {
    expect(otherModulesLoadedBy(`/src/content/lessons/${id}/index.ts`)).toEqual([])
  })

  it('own their mistakes: listed in the catalog under the lesson’s prefix, in the lesson’s order', () => {
    for (const { id, prefix } of [...written, ...adding]) {
      const mine = lessonPatterns().filter((p) => p.lessonId === id)
      for (const p of mine) {
        expect(p.id.startsWith(`${prefix}_`), p.id).toBe(true)
        expect(ERROR_PATTERNS[p.id]).toMatchObject({ id: p.id, title: p.title })
      }
      expect(mine.map((p): string => p.id)).toEqual([...lessonDefs(), ...lessonExtensions()].filter((d) => d.id === id).flatMap((d) => Object.keys(d.mistakes)))
    }
  })

  it('that extend modules extend the ones they are listed with, after those modules’ own problem types', () => {
    for (const { id, prefix, extends: modules } of adding) {
      const mine = lessonExtensions().filter((x) => x.id === id)
      expect(mine.map((x): string => x.module).sort(), id).toEqual([...modules!].sort())
      for (const { module, templates } of mine) {
        const all = MODULES.find((m) => m.id === module)!.templates.map((t) => t.id)
        const first = all.findIndex((t) => lessonOf(t) !== undefined)
        expect(all.slice(first).every((t) => lessonOf(t) !== undefined), `${module}: an old problem type stands after a new one`).toBe(true)
        for (const t of templates) {
          expect(t.id.startsWith(`${prefix}.`), t.id).toBe(true)
          expect(all).toContain(t.id)
        }
      }
    }
  })

  it('have one place in one class, shown where the class lists them', () => {
    for (const { id } of LISTED.filter((l) => isLessonId(l.id))) {
      const units = COURSES.flatMap((c) => c.units).filter((u) => u.moduleIds.includes(id))
      expect(units.map((u) => u.id), id).toHaveLength(1)
      if (hasModule(id)) expect(modulesInUnit(units[0]!).map((m): string => m.id), `${id}: its order puts it somewhere else in its unit`).toEqual(units[0]!.moduleIds.filter((x) => hasModule(x)))
    }
    const orders = MODULES.map((m) => m.order)
    for (const { id } of written) expect(orders.filter((o) => o === MODULES.find((m) => m.id === id)!.order), `${id}: another module has its order`).toHaveLength(1)
  })
})
