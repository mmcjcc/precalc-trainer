/** The release gate: closed until every math skill has questions, and then open by itself. */
import { afterEach, describe, expect, it } from 'vitest'
import { monsterCollection } from '@/components/monsters/collection'
import { SPECIES } from '@/components/monsters/species'
import type { MistakeCard } from '@/store'
import { MATH_SKILLS_WITHOUT_ITEMS, RW_SKILLS_WITHOUT_ITEMS, mistakeIsLive, satOpen, satPreview, setSatGateForTests, skillsWithoutFile } from './gate'
import { loadSatItems, resetSatItemsForTests, satPool } from './registry'
import { SAT_RW_SKILLS, SAT_SKILLS } from './skills'
import { SAT_SLIPS } from './slips'

afterEach(() => setSatGateForTests(null))

const ids = SAT_SKILLS.map((k) => k.id)

describe('the gate', () => {
  it('opens with the last item file, whatever number the file has, and not before', () => {
    const files = ids.map((id) => `./items/math/${id}.items.ts`)
    expect(skillsWithoutFile(ids, files)).toEqual([])
    expect(skillsWithoutFile(ids, files.slice(1))).toEqual([ids[0]])
    expect(skillsWithoutFile(ids, [...files.slice(1), `./items/math/${ids[0]}.2.items.ts`])).toEqual([])
    // One name inside another is another skill.
    expect(skillsWithoutFile(['rw.coe-text'], ['./items/rw/bank/rw.coe-text-old.1.json'])).toEqual(['rw.coe-text'])
  })
  it('follows the files that are really there', () => {
    expect(satOpen()).toBe(MATH_SKILLS_WITHOUT_ITEMS.length === 0 || satPreview())
  })
})

describe('the monsters only SAT questions can name', () => {
  const card = (pattern: string): MistakeCard => ({ key: `${pattern}|x`, pattern, skill: 'sat:geo.circles', count: 1, clean: 0, lastAt: 1, lastAttempt: 'a', squashed: false }) as unknown as MistakeCard
  const shown = (cards: MistakeCard[] = []) => new Set(monsterCollection(cards, SPECIES).species.flatMap((s) => s.monsters.map((m) => m.id)))

  it('are not on the Monsters page while the gate is closed; the class ones are', () => {
    setSatGateForTests(false)
    const ids = shown()
    expect(SAT_SLIPS.length).toBeGreaterThan(80)
    expect(SAT_SLIPS.filter((s) => ids.has(s.id))).toEqual([])
    const all = SPECIES.reduce((n, s) => n + s.variants.length, 0)
    expect(ids.size).toBe(all - SAT_SLIPS.length)
  })
  it('one she has caught always shows', () => {
    setSatGateForTests(false)
    expect(shown([card('st_sign_lost')]).has('st_sign_lost')).toBe(true)
  })
  it('come with the gate: the math ones at once, the reading ones when every reading skill has questions', () => {
    setSatGateForTests(true)
    expect(mistakeIsLive('st_sign_lost')).toBe(true)
    expect(SAT_SLIPS.filter((s) => s.id.startsWith('st_')).every((s) => shown().has(s.id))).toBe(true)
    const reading = SAT_SLIPS.filter((s) => s.id.startsWith('rw_'))
    expect(reading.every((s) => mistakeIsLive(s.id) === (RW_SKILLS_WITHOUT_ITEMS.length === 0))).toBe(true)
  })
  it('a reading file whose rows nobody has passed does not count: the gate says what the app really has', { timeout: 120_000 }, async () => {
    resetSatItemsForTests()
    await loadSatItems()
    const none = [...SAT_SKILLS, ...SAT_RW_SKILLS].map((k) => k.id).filter((id) => satPool(id, 'practice').length === 0)
    expect([...MATH_SKILLS_WITHOUT_ITEMS, ...RW_SKILLS_WITHOUT_ITEMS]).toEqual(none)
    resetSatItemsForTests()
  })
})
