/**
 * Which skill of a test module gets which levels. The plan says how many questions each skill has and how many are easy,
 * medium and hard in all; the pool says what there is. Drawing one after another would leave the last skills with what is
 * left over, and use up the hard questions of one skill while another has plenty. So all of it is weighed at once, as the
 * cheapest flow of questions from the skills, through the levels they have, to the levels that are wanted. Pure.
 */
import type { SatLevel } from '@/content/sat/types'

const LEVELS: readonly SatLevel[] = [1, 2, 3]

export interface Need {
  count: number
  /** What a first, second, third question of this level costs, cheapest first: as many numbers as there are questions. */
  costs: Record<SatLevel, readonly number[]>
}

/** What it costs when a question is one level off the one that is wanted. */
export const LEVEL_OFF = 1000

interface Arc {
  from: number
  to: number
  room: number
  cost: number
}

/**
 * How many questions of each level every skill gives, or null when one has too few. The levels add up to `want` as far as
 * the pool allows; where it does not, the next level stands in.
 */
export function dealLevels(needs: readonly Need[], want: Record<SatLevel, number>): Record<SatLevel, number>[] | null {
  // Points: the start, the end, three levels as they are, three as they are wanted, then the skills.
  const START = 0
  const END = 1
  const has = (l: SatLevel) => 1 + l
  const wants = (l: SatLevel) => 4 + l
  const skill = (i: number) => 8 + i
  const arcs: Arc[] = []
  // Each arc is followed by its way back, so arcs[i ^ 1] undoes arcs[i].
  const arc = (from: number, to: number, room: number, cost: number) => arcs.push({ from, to, room, cost }, { from: to, to: from, room: 0, cost: -cost })

  const units: { skill: number; level: SatLevel; arc: number }[] = []
  needs.forEach((need, i) => {
    arc(START, skill(i), need.count, 0)
    for (const level of LEVELS) {
      for (const cost of need.costs[level].slice(0, need.count)) {
        units.push({ skill: i, level, arc: arcs.length })
        arc(skill(i), has(level), 1, cost)
      }
    }
  })
  for (const a of LEVELS) {
    for (const b of LEVELS) arc(has(a), wants(b), Infinity, LEVEL_OFF * Math.abs(a - b))
    arc(wants(a), END, want[a], 0)
  }

  const points = 8 + needs.length
  const total = needs.reduce((n, x) => n + x.count, 0)
  for (let sent = 0; sent < total; sent++) {
    // The cheapest way for one more question (Bellman and Ford: ways back have negative costs).
    const dist = new Array<number>(points).fill(Infinity)
    const via = new Array<number>(points).fill(-1)
    dist[START] = 0
    for (let round = 0, changed = true; changed && round < points; round++) {
      changed = false
      arcs.forEach((a, k) => {
        const d = dist[a.from]! + a.cost
        if (a.room > 0 && d < dist[a.to]! - 1e-6) {
          dist[a.to] = d
          via[a.to] = k
          changed = true
        }
      })
    }
    if (dist[END] === Infinity) return null
    for (let p = END; p !== START; p = arcs[via[p]!]!.from) {
      arcs[via[p]!]!.room -= 1
      arcs[via[p]! ^ 1]!.room += 1
    }
  }
  const out = needs.map((): Record<SatLevel, number> => ({ 1: 0, 2: 0, 3: 0 }))
  for (const u of units) if (arcs[u.arc]!.room === 0) out[u.skill]![u.level] += 1
  return out
}
