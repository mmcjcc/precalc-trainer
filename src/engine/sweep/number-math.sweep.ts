/**
 * Every problem type makes the same problem with the small math.js (engine/numberMath.ts) as with the whole library, and
 * its first line cards and its worked example are the same too: `npm run test:sweep -- number-math`. Run it after a new
 * version of math.js or a change in numberMath.ts; numberMath.test.ts compares what she types.
 */
import { all, create } from 'mathjs'
import { expect, it, vi } from 'vitest'

const SEEDS = [1, 2, 3, 7, 11, 42, 99, 1234, 98765, 0x7fffffff]

async function app() {
  const [content, cards, example] = await Promise.all([import('@/content'), import('@/problem/cardSources'), import('@/problem/workedExample')])
  const { math } = await import('../math')
  return { ...content, ...cards, ...example, math }
}

type App = Awaited<ReturnType<typeof app>>

const attempt = (make: () => unknown): string => {
  try {
    return JSON.stringify(make()) ?? 'undefined'
  } catch (error) {
    return `threw ${String(error)}`
  }
}

/** One text for each type and seed: the problem, the cards for its first line, and for one seed its example. */
function everything(a: App): Map<string, string> {
  const out = new Map<string, string>()
  for (const m of a.MODULES) {
    for (const t of m.templates) {
      for (const seed of SEEDS) {
        const make = () => a.generateProblem(m.id, t.id, seed, {})
        const name = `${m.id}/${t.id}/${seed}`
        out.set(name, attempt(make))
        out.set(`${name} cards`, attempt(() => a.lineCardsFor(make(), make().start ?? '', 0)))
        if (seed === SEEDS[0]) out.set(`${name} example`, attempt(() => a.buildWorkedExample(make())))
      }
    }
  }
  return out
}

it('every problem type, ten seeds: the same with both', async () => {
  const small = await app()
  const ours = everything(small)
  vi.resetModules()
  vi.doMock('../numberMath', () => ({ math: create(all, { predictable: true }) }))
  const whole = await app()
  // The whole library knows units; the small one does not.
  expect([whole.math.unit !== undefined, small.math.unit !== undefined]).toEqual([true, false])
  const theirs = everything(whole)
  expect(ours.size).toBeGreaterThan(5000)
  expect([...ours].filter(([name, text]) => theirs.get(name) !== text).map(([name]) => name)).toEqual([])
  expect(theirs.size).toBe(ours.size)
}, 3_600_000)
