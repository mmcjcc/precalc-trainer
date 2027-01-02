import { STORE } from '@/edition'

/**
 * The app's own mark: beside its name (the phone's Home, the welcome page) and on top of the rail. The picture of its icon. The store app's is a
 * square-root sign whose hook is a check mark, over an x (android/app/src/main/res/drawable/ic_launcher_mark.xml); the
 * family web app's is its favicon's line (public/favicon.svg). Decoration: the name stands beside it.
 */
export function BrandMark({ size = 32, onDark = false }: { size?: number; onDark?: boolean }) {
  const tile = onDark ? 'fill-white/15' : 'fill-navy'
  if (STORE) {
    return (
      <svg width={size} height={size} viewBox="18 18 72 72" aria-hidden focusable="false" className="shrink-0" data-brand-mark="">
        <rect x="18" y="18" width="72" height="72" rx="17" className={tile} />
        <path d="M31 57l6-4 8 18 12-36h21" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M62 45l12 18M74 45 62 63" fill="none" stroke="#F96167" strokeWidth="5" strokeLinecap="round" />
      </svg>
    )
  }
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden focusable="false" className="shrink-0" data-brand-mark="">
      <rect width="64" height="64" rx="14" className={tile} />
      <path d="M14 40h12l6-18 6 22 6-14h6" fill="none" stroke="#F9E795" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="50" cy="30" r="4" fill="#F96167" />
    </svg>
  )
}
