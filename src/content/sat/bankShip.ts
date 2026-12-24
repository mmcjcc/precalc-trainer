/**
 * What the app ships of a reading-bank file: only the items that passed their review in their present version, without the
 * review, the sources of their facts and the notes about the topic. Used by the build (vite.config.ts), so it imports
 * nothing. In development and in the tests the files are read whole, and bankJson.ts applies the same rule.
 */
type Row = Record<string, unknown>

/** The fields for the writers and the checkers. No screen shows them. */
export const BANK_NOTES = ['facts', 'review', 'truth', 'topic'] as const

/** Passed, and not edited since (`review.v` is the version that was read). */
export function bankRowPassed(row: Row): boolean {
  if (row.shipped === true) return true
  const review = row.review as Row | undefined
  return typeof review === 'object' && review !== null && review.status === 'passed' && review.v === row.v
}

export function shipBank(rows: unknown): Row[] {
  if (!Array.isArray(rows)) return []
  return (rows as Row[]).filter(bankRowPassed).map((row) => {
    const out: Row = { ...row, shipped: true }
    for (const key of BANK_NOTES) delete out[key]
    return out
  })
}

/** How many questions of a bank file practice can draw. */
export function passedForPractice(rows: unknown): number {
  return shipBank(rows).filter((row) => row.pool === 'practice').length
}

/**
 * Vite plugin. In the build every bank file goes through shipBank before it becomes a chunk. Everywhere, `<file>.json?passed`
 * is only the number of questions practice can draw from it: gate.ts asks that at the start, without the questions.
 */
export function satBankPlugin() {
  let build = false
  return {
    name: 'sat-bank',
    enforce: 'pre' as const,
    configResolved(config: { command: string }) {
      build = config.command === 'build'
    },
    transform(code: string, id: string) {
      const file = /\/sat\/items\/rw\/bank\/[^/]+\.json(\?.*)?$/.exec(id.replace(/\\/g, '/'))
      if (!file) return null
      if (/[?&]passed\b/.test(file[1] ?? '')) return { code: String(passedForPractice(JSON.parse(code))), map: null }
      return build ? { code: JSON.stringify(shipBank(JSON.parse(code))), map: null } : null
    },
  }
}
