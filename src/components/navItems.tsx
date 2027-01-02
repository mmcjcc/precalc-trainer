/**
 * The app's destinations (docs/progress/phone-monsters.md, docs/progress/app-grapher.md, docs/progress/app-tablet.md,
 * docs/progress/phone-look.md).
 * The bottom tab bar (the phone layout) shows five, on every screen and in both editions: Home (today), Practice (the
 * class: its units, the path, the topics), Monsters, Progress and More (the grapher, the study sets, Settings, About).
 * The navigation rail (the tablet layout, 840 px and more) has the room for every page: Home (today and the class side
 * by side), Study, Monsters, Graph, Progress, Settings, then Ask while the tutor is configured. The drill has neither: it
 * keeps its route and is reached from its module in Unit 1 and from Progress; Ask is on the class page too. The Sandbox
 * is a page for whoever works on the checker: its route stays, and nothing in the app links to it.
 */
export type NavIcon = 'home' | 'practice' | 'monsters' | 'graph' | 'progress' | 'settings' | 'ask' | 'more'

export interface NavItem {
  to: string
  label: string
  icon: NavIcon
  /** Current only on this exact path (Home). */
  end?: boolean
}

const TABS: readonly NavItem[] = [
  { to: '/', label: 'Home', icon: 'home', end: true },
  { to: '/monsters', label: 'Monsters', icon: 'monsters' },
  { to: '/graph', label: 'Graph', icon: 'graph' },
  { to: '/progress', label: 'Progress', icon: 'progress' },
  { to: '/settings', label: 'Settings', icon: 'settings' },
]
const ASK: NavItem = { to: '/ask', label: 'Ask', icon: 'ask' }

/** The class page: Home's class part on a page of its own (the phone layout). */
export const PRACTICE = '/c'
/** The phone's page for what has no tab there: the grapher, the study sets, Settings, About. */
export const MORE = '/more'

const PHONE_TABS: readonly NavItem[] = [
  { to: '/', label: 'Home', icon: 'home', end: true },
  { to: PRACTICE, label: 'Practice', icon: 'practice' },
  { to: '/monsters', label: 'Monsters', icon: 'monsters' },
  { to: '/progress', label: 'Progress', icon: 'progress' },
  { to: MORE, label: 'More', icon: 'more' },
]

/** The phone's bottom tab bar: the five, always. */
export function tabItems(): readonly NavItem[] {
  return PHONE_TABS
}

/** The navigation rail (tablet layout): the five, then Ask (tutor configured). */
export function navItems(askOn: boolean): NavItem[] {
  return [...TABS, ...(askOn ? [ASK] : [])]
}

/** Pages the class leads to without a tab of their own: the tab bar marks Practice on them (Home, where there is no such tab). */
const UNDER_CLASS = ['/drill', '/ask', '/sat', '/own']
/** Pages the More page leads to (the phone layout). */
const UNDER_MORE = ['/graph', '/study', '/settings', '/about', '/privacy', '/tutor-log']

const under = (pathname: string, pages: readonly string[]) => pages.some((p) => pathname === p || pathname.startsWith(`${p}/`))

/** Top navigation: Home stays current on `/` and on a class deep link (`/c/...`). Other items match their path. */
export function isNavActive(pathname: string, to: string, end?: boolean): boolean {
  if (to === '/' && (pathname === '/c' || pathname.startsWith('/c/'))) return true
  if (end || to === '/') return pathname === to
  return pathname === to || pathname.startsWith(`${to}/`)
}

/**
 * The tab a page belongs to, so the tab bar always marks one. The phone's five: Practice for a class, a module page, the
 * unit review, the drill, Ask and her own problem; More for the grapher, the study sets, Settings, About and the tutor's
 * log; Home for today and the Sandbox. A list without Practice (the rail's) marks Home for the class pages, and Settings
 * for the tutor log and the About page (Settings links to them).
 */
export function tabOf(pathname: string, items: readonly NavItem[]): string | null {
  const has = (to: string) => items.some((i) => i.to === to)
  if (pathname === '/') return '/'
  if (pathname === '/c' || /^\/(c|m|review)\//.test(pathname) || under(pathname, UNDER_CLASS)) return has(PRACTICE) ? PRACTICE : '/'
  if (pathname === '/sandbox') return '/'
  const own = items.find((i) => i.to !== '/' && i.to !== PRACTICE && isNavActive(pathname, i.to, i.end))?.to
  if (own) return own
  if (has(MORE) && under(pathname, UNDER_MORE)) return MORE
  if (pathname === '/about' || pathname === '/tutor-log' || pathname.startsWith('/tutor-log/')) return has('/settings') ? '/settings' : null
  return null
}

/**
 * The rail's current item (the tablet layout: the five tabs, then Ask when it is there): the item
 * whose own page this is, else the tab the page belongs to, as the tab bar marks it (Home for a module page).
 */
export function railOf(pathname: string, items: readonly NavItem[]): string | null {
  return items.find((i) => i.to !== '/' && isNavActive(pathname, i.to, i.end))?.to ?? tabOf(pathname, items)
}

/** 24 px line icons in the current text color. Decorative: the label next to each says what it is. */
export function NavIconSvg({ icon }: { icon: NavIcon }) {
  const common = {
    width: 24,
    height: 24,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
    focusable: false,
  }
  switch (icon) {
    case 'home':
      return (
        <svg {...common}>
          <path d="M3 10.5 12 3l9 7.5" />
          <path d="M5 9.5V20h5v-6h4v6h5V9.5" />
        </svg>
      )
    case 'practice':
      // A pencil over the line it is writing.
      return (
        <svg {...common}>
          <path d="M4.5 16.5 15.5 5.5l3 3-11 11H4.5z" />
          <path d="m13.5 7.5 3 3" />
          <path d="M13 20h7" />
        </svg>
      )
    case 'more':
      return (
        <svg {...common}>
          <circle cx="5.5" cy="12" r="1.6" fill="currentColor" stroke="none" />
          <circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none" />
          <circle cx="18.5" cy="12" r="1.6" fill="currentColor" stroke="none" />
        </svg>
      )
    case 'monsters':
      // A little monster: horns, two eyes, a ragged hem.
      return (
        <svg {...common}>
          <path d="M5 20v-7a7 7 0 0 1 14 0v7l-2.3-1.6L14.3 20 12 18.4 9.7 20l-2.4-1.6z" />
          <path d="M8.6 7.3 7 3.6M15.4 7.3 17 3.6" />
          <circle cx="9.5" cy="12" r="1.1" fill="currentColor" stroke="none" />
          <circle cx="14.5" cy="12" r="1.1" fill="currentColor" stroke="none" />
        </svg>
      )
    case 'graph':
      // Crossed axes and a parabola (Progress has the L-shaped axes and bars).
      return (
        <svg {...common}>
          <path d="M12 3v18M3 13h18" strokeOpacity={0.55} />
          <path d="M5.5 4c1.8 9.5 4.3 13 6.5 13s4.7-3.5 6.5-13" />
        </svg>
      )
    case 'progress':
      return (
        <svg {...common}>
          <path d="M4 20V4" />
          <path d="M4 20h16" />
          <path d="M8 16v-4" />
          <path d="M12 16V8" />
          <path d="M16 16v-6" />
        </svg>
      )
    case 'settings':
      return (
        <svg {...common}>
          <path d="M4 6h9" />
          <path d="M17 6h3" />
          <circle cx="15" cy="6" r="2" />
          <path d="M4 12h3" />
          <path d="M11 12h9" />
          <circle cx="9" cy="12" r="2" />
          <path d="M4 18h11" />
          <path d="M19 18h1" />
          <circle cx="17" cy="18" r="2" />
        </svg>
      )
    case 'ask':
      return (
        <svg {...common}>
          <path d="M4 5h16v11H9l-5 4z" />
          <path d="M10 8.5a2 2 0 1 1 2.5 1.9c-.4.1-.5.4-.5.8v.3" />
          <path d="M12 13.6v.1" />
        </svg>
      )
  }
}
