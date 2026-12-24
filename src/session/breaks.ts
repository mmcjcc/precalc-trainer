/**
 * The break after the results of a set: the one place the store app may show a full-screen ad.
 *
 * Google Play allows such an ad at the end of a section ("the break after the score screen") and forbids one that comes
 * between her tap on a button and what that button does. So her results always show at once, and the break comes when
 * she leaves them with "Done", and only when the words beside "Done" said so. Never by "Another set", which starts
 * something, and never by a tab, a link or the Back button.
 *
 * This repo shows no ads: nothing is registered, there are no words, and "Done" goes at once. The store app registers
 * its interstitial with `registerResultsBreak`. The results pages use components/set/useResultsBreak.ts.
 */

export interface SetEndInfo {
  /** The set ran in test mode (timed problems). */
  timed: boolean
}

export interface ResultsBreak {
  /** What comes after "Done" ("A short ad plays first."), or null while nothing would. */
  notice: (info: SetEndInfo) => string | null
  /** Show it, then call `go` (once): when it closes, fails or is skipped. */
  run: (go: () => void, info: SetEndInfo) => void
}

let registered: ResultsBreak | null = null

/** A second registration replaces the first. Returns a function that removes it again. */
export function registerResultsBreak(b: ResultsBreak): () => void {
  registered = b
  return () => {
    if (registered === b) registered = null
  }
}

/** The words for the results page, or null: no break is registered, none would come now, or it cannot say. */
export function resultsNotice(info: SetEndInfo): string | null {
  try {
    return registered?.notice(info) ?? null
  } catch {
    return null
  }
}

/** Is there anything to ask again? (An ad may finish loading while she reads her results.) */
export const hasResultsBreak = (): boolean => registered !== null

/**
 * Run the registered break, or `go` at once when none is registered. `go` runs at most once, and still runs when the
 * break throws: leaving her results never depends on an ad.
 */
export function runResultsBreak(go: () => void, info: SetEndInfo): void {
  let gone = false
  const once = () => {
    if (gone) return
    gone = true
    go()
  }
  const b = registered
  if (!b) {
    once()
    return
  }
  try {
    b.run(once, info)
  } catch {
    once()
  }
}
