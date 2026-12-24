/**
 * The last page she was on before she went looking for help, for "Report a problem" on the About page: the way there
 * leads over Home or Settings, so those do not count. Kept in memory only, and gone with the tab.
 */
let last: string | null = null

/**
 * The last problem she had open: its path; 'attempt' when it was in a set or a review, whose address does not name the
 * problem (the unfinished attempt in the store does). A phone's problem screen closes to the module page, so the last
 * page alone would lose it.
 */
let problem: string | null = null

const ON_THE_WAY = new Set(['/', '/settings', '/about'])

export function notePage(path: string): void {
  const pathname = path.split('?')[0]!
  if (!ON_THE_WAY.has(pathname)) last = path
  if (/^\/(p|own)\/[^/]+\/[^/]+\/[^/]+/.test(pathname)) problem = path
  else if (/^\/(set|review)(\/|$)/.test(pathname)) problem = 'attempt'
}

/** Its path ("/p/inequalities/ineq.linear/abc?d=f"), or Home's when there was none. */
export function lastPage(): string {
  return last ?? '/'
}

export function lastProblem(): string | null {
  return problem
}

/** Tests only. */
export function forgetLastPage(): void {
  last = null
  problem = null
}
