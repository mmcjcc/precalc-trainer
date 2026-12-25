/**
 * The ranking sets are built on demand (docs/progress/app-safety.md, C1). A seed picks a set by its place, so links and
 * saved problems need every list in the same order for good: these hashes were taken from the table as it was when it
 * was built at import. A change here changes problems: raise the template's `version` instead.
 */
import { describe, expect, it } from 'vitest'
import { sha256hex } from '@/sha256'
import { allTrendSets, hasTrendSets, trendSets } from './facts'
import { trendsTemplate } from './generate'

const LISTS = [
  ['radius', 'period', 192, '83ec3f0303c6ea58'],
  ['ionization', 'period', 381, '0b7a10c416d7c6e4'],
  ['electronegativity', 'period', 280, '51115230def3f0eb'],
  ['metallic', 'period', 280, 'f3df7229ef27389e'],
  ['radius', 'group', 75, '28ac624b9f226d47'],
  ['ionization', 'group', 87, '07e6c49125297b36'],
  ['electronegativity', 'group', 57, '36e3d5f4595c209a'],
  ['metallic', 'group', 75, '28ac624b9f226d47'],
  ['radius', 'diagonal', 5877, '919c9cd7735a0d45'],
  ['ionization', 'diagonal', 11680, '4aa5cb87687beb54'],
  ['electronegativity', 'diagonal', 5909, '8dea14a4703efb64'],
  ['metallic', 'diagonal', 6455, 'efe1cc8852f1fd4a'],
] as const

const hash = async (text: string) => (await sha256hex(text)).slice(0, 16)

describe('the ranking sets', () => {
  it.each(LISTS)('%s, %s: the same sets in the same order', async (property, scope, count, want) => {
    expect(hasTrendSets(property, scope)).toBe(true)
    const sets = trendSets(property, scope)
    expect(sets).toHaveLength(count)
    expect(await hash(JSON.stringify(sets.map((s) => s.zs)))).toBe(want)
    expect(sets[0]).toMatchObject({ property, scope })
    expect(trendSets(property, scope)).toBe(sets)
  })

  it('all of them together', () => {
    expect(allTrendSets()).toHaveLength(31_348)
  })

  it('the same seeds give the same problems', async () => {
    // Without the worked lines and the one sentence a slip's note got later on: their words may get better, the rest is as it was.
    const later = ' Check too which end the question starts from.'
    const problems = Array.from({ length: 200 }, (_, i) => JSON.stringify(trendsTemplate.generate(i + 1, {}), (key, value: unknown) => (key === 'reveal' ? undefined : value)))
    expect(await hash(problems.join('\n').replaceAll(later, ''))).toBe('975cbc2ce1327401')
  })
})
