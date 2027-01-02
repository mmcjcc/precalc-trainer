import type { ReactNode } from 'react'

/**
 * The small pictures of Home, the phone's Practice and More pages and the tablet layout's class column: 24 px line
 * icons in the current text color, and the colored square each one stands on. All of them are decoration: the words
 * beside an icon say what it is.
 */
export type BadgeTone = 'navy' | 'gold' | 'coral' | 'ok' | 'white' | 'soft'

const BADGE: Record<BadgeTone, string> = {
  navy: 'bg-navy text-white',
  // Navy on gold and on coral: the palette's rule for the two bright fills (index.css).
  gold: 'bg-gold text-navy',
  coral: 'bg-coral text-navy',
  ok: 'bg-ok text-white',
  white: 'bg-white text-navy',
  soft: 'bg-navy-100 text-navy',
}

export function IconBadge({ tone, children, small = false }: { tone: BadgeTone; children: ReactNode; small?: boolean }) {
  return (
    <span aria-hidden className={`flex shrink-0 items-center justify-center ${small ? 'h-9 w-9 rounded-xl' : 'h-11 w-11 rounded-2xl'} ${BADGE[tone]}`}>
      {children}
    </span>
  )
}

export type IconName =
  | 'star'
  | 'target'
  | 'flag'
  | 'steps'
  | 'graph'
  | 'cards'
  | 'gear'
  | 'info'
  | 'chat'
  | 'curve'
  | 'flask'
  | 'shapes'
  | 'exam'
  | 'book'

export function Icon({ name, size = 24 }: { name: IconName; size?: number }) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
    focusable: false,
  }
  switch (name) {
    case 'star':
      return (
        <svg {...common}>
          <path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z" />
        </svg>
      )
    case 'target':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8.5" />
          <circle cx="12" cy="12" r="4.5" />
          <circle cx="12" cy="12" r="1" fill="currentColor" />
        </svg>
      )
    case 'flag':
      return (
        <svg {...common}>
          <path d="M6 21V4" />
          <path d="M6 4.5h11l-2.5 4 2.5 4H6" />
        </svg>
      )
    case 'steps':
      return (
        <svg {...common}>
          <path d="M3 20h5v-5h5v-5h5V5h3" />
        </svg>
      )
    case 'graph':
      return (
        <svg {...common}>
          <path d="M12 3v18M3 13h18" strokeOpacity={0.55} />
          <path d="M5.5 4c1.8 9.5 4.3 13 6.5 13s4.7-3.5 6.5-13" />
        </svg>
      )
    case 'cards':
      return (
        <svg {...common}>
          <path d="M8 7h11a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H8" />
          <rect x="3" y="3" width="13" height="16" rx="2" />
          <path d="M6 8h7M6 12h7M6 16h4" />
        </svg>
      )
    case 'gear':
      return (
        <svg {...common}>
          <path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1" />
          <circle cx="15" cy="6" r="2" />
          <circle cx="9" cy="12" r="2" />
          <circle cx="17" cy="18" r="2" />
        </svg>
      )
    case 'info':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11v6" />
          <path d="M12 7.5v.1" />
        </svg>
      )
    case 'chat':
      return (
        <svg {...common}>
          <path d="M4 5h16v11H9l-5 4z" />
          <path d="M8.5 9.5h7M8.5 12.5h4" />
        </svg>
      )
    case 'curve':
      // Two axes and a curve through them: the functions class.
      return (
        <svg {...common}>
          <path d="M4 4v16h16" strokeOpacity={0.55} />
          <path d="M6 17c3 0 4-10 6.5-10S15 14 19 6" />
        </svg>
      )
    case 'flask':
      return (
        <svg {...common}>
          <path d="M9 3h6" />
          <path d="M10 3v6.5L4.8 18a2 2 0 0 0 1.7 3h11a2 2 0 0 0 1.7-3L14 9.5V3" />
          <path d="M7.5 15h9" />
        </svg>
      )
    case 'shapes':
      return (
        <svg {...common}>
          <path d="M3 20h13L3 7z" />
          <circle cx="17" cy="8" r="4" />
        </svg>
      )
    case 'exam':
      return (
        <svg {...common}>
          <rect x="5" y="4" width="14" height="17" rx="2" />
          <path d="M9 4V3h6v1" />
          <path d="m9 13 2 2 4-4.5" />
        </svg>
      )
    case 'book':
      return (
        <svg {...common}>
          <path d="M4 5a2 2 0 0 1 2-2h13v15H6a2 2 0 0 0-2 2z" />
          <path d="M4 20a2 2 0 0 0 2 1h13v-3" />
        </svg>
      )
  }
}

/** A class's picture and the color it keeps everywhere a class is shown. A class this list does not know gets the book. */
export function classLook(courseId: string): { icon: IconName; tone: BadgeTone } {
  switch (courseId) {
    case 'precalc':
      return { icon: 'curve', tone: 'navy' }
    case 'chemistry':
      return { icon: 'flask', tone: 'ok' }
    case 'geometry':
      return { icon: 'shapes', tone: 'gold' }
    case 'sat':
    case 'satrw':
      return { icon: 'exam', tone: 'coral' }
    default:
      return { icon: 'book', tone: 'soft' }
  }
}

export function ClassBadge({ courseId, small = false }: { courseId: string; small?: boolean }) {
  const look = classLook(courseId)
  return (
    <IconBadge tone={look.tone} small={small}>
      <Icon name={look.icon} size={small ? 20 : 24} />
    </IconBadge>
  )
}

export function Chevron({ down = false }: { down?: boolean }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      focusable="false"
      className={`shrink-0 ${down ? 'rotate-90' : ''}`}
    >
      <path d="m9 5 7 7-7 7" />
    </svg>
  )
}
