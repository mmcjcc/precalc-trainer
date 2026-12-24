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

/** Vite plugin for the build: every bank file goes through shipBank before it becomes a chunk. */
export function satBankPlugin() {
  return {
    name: 'sat-bank',
    apply: 'build' as const,
    enforce: 'pre' as const,
    transform(code: string, id: string) {
      if (!/\/sat\/items\/rw\/bank\/[^/]+\.json(?:\?.*)?$/.test(id.replace(/\\/g, '/'))) return null
      return { code: JSON.stringify(shipBank(JSON.parse(code))), map: null }
    },
  }
}
