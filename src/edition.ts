/**
 * Which build this is. The family web app (the default) has the AI tutor and the developer sandbox, behind the family's
 * sign-in. The store app (built with `--mode store`, which sets VITE_EDITION=store) has the same classes, runs offline
 * on a phone or a tablet, and has no tutor.
 */
export const EDITION: 'family' | 'store' = import.meta.env.VITE_EDITION === 'store' ? 'store' : 'family'

export const STORE = EDITION === 'store'
