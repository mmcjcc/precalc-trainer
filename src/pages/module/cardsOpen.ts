/**
 * The rule cards she opened, while their file is still on its way. It may be gone after a new release; then the page
 * reloads by itself, and without this note the list would be closed again, as if her tap had done nothing.
 */
const KEY = 'pct.cardsOpen'

export function keepCardsOpen(moduleId: string): void {
  try {
    window.sessionStorage.setItem(KEY, moduleId)
  } catch {
    /* then the list is closed after a reload */
  }
}

/** The cards are here, or she closed the list or left: nothing to come back to. */
export function letCardsClose(): void {
  try {
    window.sessionStorage.removeItem(KEY)
  } catch {
    /* nothing was kept either */
  }
}

export function wereCardsOpen(moduleId: string): boolean {
  try {
    return window.sessionStorage.getItem(KEY) === moduleId
  } catch {
    return false
  }
}
