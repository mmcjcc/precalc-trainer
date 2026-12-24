/**
 * Every bank file in this folder, reviewed or not: a new file is tested by being here. One file alone:
 *   node node_modules/vitest/vitest.mjs run src/content/sat/items/rw/bank -t rw.wic.1
 */
import { describe, expect, it } from 'vitest'
import { testSatBank } from '../../../testkit'
import type { BankRow } from '../../../bankJson'

const files = import.meta.glob<unknown>('./*.json', { eager: true, import: 'default' })

for (const [path, raw] of Object.entries(files)) testSatBank(path.slice(2).replace(/\.json$/, ''), raw)

describe('the whole bank', () => {
  const rows = Object.entries(files).flatMap(([path, raw]) => (Array.isArray(raw) ? (raw as BankRow[]).map((row) => ({ path, row })) : []))

  it('uses each id once, and each topicKey once in a pool', () => {
    const seen = new Map<string, string>()
    const twice: string[] = []
    for (const { path, row } of rows) {
      for (const key of [`id ${row.id}`, `topicKey "${row.topicKey}" in the ${row.pool} pool`]) {
        if (seen.has(key)) twice.push(`${key}: in ${seen.get(key)} and in ${path}`)
        else seen.set(key, path)
      }
    }
    expect(twice).toEqual([])
  })

  it('keeps a subject out of both pools', () => {
    const test = new Set(rows.filter((r) => r.row.pool === 'test').map((r) => r.row.topicKey))
    expect(rows.filter((r) => r.row.pool === 'practice' && test.has(r.row.topicKey)).map((r) => `${r.row.id}: ${r.row.topicKey}`)).toEqual([])
  })
})
