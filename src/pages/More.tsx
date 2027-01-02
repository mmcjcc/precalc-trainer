import { Link } from 'react-router-dom'
import { Chevron, Icon, IconBadge, type BadgeTone, type IconName } from '@/components/today/icons'
import { STORE } from '@/edition'
import { useTutorStatus } from '@/tutor/useTutorStatus'

interface Row {
  to: string
  title: string
  line: string
  icon: IconName
  tone: BadgeTone
}

/**
 * The phone's fifth tab: the pages that have no tab of their own there (components/navItems.tsx). One row each, with
 * what the page is for. The tablet layout has all of them on its rail and never links here.
 */
export function MorePage() {
  const tutor = useTutorStatus()
  const rows: Row[] = [
    { to: '/graph', title: 'Graph', line: 'Plot a function and read its graph', icon: 'graph', tone: 'navy' },
    { to: '/study', title: 'Study sets', line: 'Flashcards for anything you need to memorize', icon: 'cards', tone: 'gold' },
    ...(tutor.status?.configured
      ? [{ to: '/ask', title: 'Ask', line: 'Type a problem from your homework', icon: 'chat', tone: 'ok' } satisfies Row]
      : []),
    { to: '/settings', title: 'Settings', line: 'Calculator, keypad, sounds, rewards and your data', icon: 'gear', tone: 'soft' },
    {
      to: '/about',
      title: 'About this app',
      line: STORE ? 'Your privacy, the licences, and how to reach us' : 'Your privacy, and reporting a problem',
      icon: 'info',
      tone: 'coral',
    },
  ]
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <header>
        <h1 className="text-3xl font-semibold text-navy">More</h1>
      </header>
      <ul className="space-y-3" data-more-list="">
        {rows.map((row) => (
          <li key={row.to}>
            <Link to={row.to} className="flex min-h-16 items-center gap-3 rounded-3xl bg-navy-50 p-3 pr-4 text-navy hover:bg-navy-100">
              <IconBadge tone={row.tone}>
                <Icon name={row.icon} />
              </IconBadge>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{row.title}</span>
                <span className="block text-sm text-navy/80">{row.line}</span>
              </span>
              <Chevron />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default MorePage
