/**
 * The real start: the generated catalog and no module (every other test has all of them at once, testing/twins.ts). The
 * tests here run in order: what one loads stays loaded for the next.
 */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { getModule, getTemplate, MODULES } from '@/content'
import { artMarkup, monsterArt, variantTraits } from '@/components/monsters/art'
import { SPECIES } from '@/components/monsters/species'
import { ERROR_PATTERNS } from '@/engine/matchers/catalog'
import { mistakeTitle } from '@/engine/matchers/mistakeNames'
import { stepByStepType } from '@/problem/solveStyle'
import { loadContent } from '@/session/loadContent'
import { LESSON_MISTAKES, MODULE_OUTLINES } from './catalog.generated'
import { loadMistakeTexts } from './mistakeTexts'
import { ContentNotLoaded } from './outline'
import { contentLoaded, importPart, partsOf, ruleCardCount } from './packs'

vi.mock('@/content/boot', () => import('@/content/catalog'))

const loadedIds = () => MODULES.filter((m) => contentLoaded(m.id)).map((m) => m.id)
const titles = () => MODULES.map((m) => [m.id, m.subject, m.title, m.blurb, m.order, ruleCardCount(m.id), m.templates.map((t) => [t.id, t.title, t.description, t.version, t.knobs, stepByStepType(m.id, t.id)])])
const looks = () => SPECIES.map((s) => [s.id, s.variants.map((id) => [id, mistakeTitle(id), variantTraits(id), artMarkup(monsterArt(id)!)])])

let atStart: { titles: unknown; looks: unknown }
beforeAll(() => {
  atStart = { titles: titles(), looks: looks() }
})

const LONG = 300_000

describe('the content at the real start', () => {
  it('has every module and lesson by name, and none of their problems', () => {
    expect(MODULES.map((m) => m.id)).toEqual(MODULE_OUTLINES.map((o) => o.id))
    expect(MODULES.length).toBeGreaterThan(75)
    expect(loadedIds()).toEqual([])
    expect(getModule('inequalities').ruleCards).toEqual([])
    expect(ruleCardCount('inequalities')).toBeGreaterThan(0)
    expect(() => getTemplate('inequalities', 'ineq.linear').generate(1, {})).toThrow(ContentNotLoaded)
  })

  it('has the texts of all mistakes before any lesson is loaded (Monsters)', async () => {
    await loadMistakeTexts()
    for (const s of SPECIES) for (const id of s.variants) expect((ERROR_PATTERNS as Record<string, { lesson: string } | undefined>)[id]?.lesson, id).toBeTruthy()
    // Read from the lessons' mistakes.ts, not by loading the lessons: a lesson that keeps them elsewhere costs the page its problems too.
    expect(MODULE_OUTLINES.filter((o) => o.pack === 'lesson' && contentLoaded(o.id)).map((o) => o.id)).toEqual([])
    expect(looks()).toEqual(atStart.looks)
  }, LONG)

  it('every module is in the pack the catalog names, and comes with everything it needs', async () => {
    const packs = [...new Set(MODULE_OUTLINES.map((o) => o.pack))].filter((p) => p !== 'lesson')
    for (const pack of packs) {
      await importPart(pack)
      const alone = MODULE_OUTLINES.filter((o) => o.pack === pack && !o.lessons)
      expect(alone.filter((o) => !contentLoaded(o.id)).map((o) => o.id), pack).toEqual([])
    }
    for (const o of MODULE_OUTLINES.filter((m) => m.lessons)) {
      await loadContent([o.id])
      expect(contentLoaded(o.id), o.id).toBe(true)
    }
    expect(loadedIds()).toEqual(MODULE_OUTLINES.map((o) => o.id))
  }, LONG)

  it('nothing she sees changes when it loads: names, order, monsters', async () => {
    expect(titles()).toEqual(atStart.titles)
    expect(looks()).toEqual(atStart.looks)
    for (const list of Object.values(LESSON_MISTAKES)) for (const m of list) expect(ERROR_PATTERNS[m.id as keyof typeof ERROR_PATTERNS].title).toBe(m.title)
  }, LONG)

  it('a module of an older build has nothing to wait for', async () => {
    expect(partsOf('retired')).toEqual([])
    expect(contentLoaded('retired')).toBe(true)
    await loadContent(['retired'])
  })
})
