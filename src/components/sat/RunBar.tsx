import type { ReactNode } from 'react'
import { clockText } from './words'

const icon = {
  width: 24,
  height: 24,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
}

export function CalculatorIcon() {
  return (
    <svg {...icon}>
      <rect x="5" y="3" width="14" height="18" rx="2" />
      <path d="M8.5 7h7M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16.5h.01M12 16.5h.01M15.5 16.5h.01" />
    </svg>
  )
}
export function PencilIcon() {
  return (
    <svg {...icon}>
      <path d="M4 20l1-4L16 5l3 3L8 19l-4 1ZM14 7l3 3" />
    </svg>
  )
}
export function MoreIcon() {
  return (
    <svg {...icon}>
      <path d="M5 12h.01M12 12h.01M19 12h.01" strokeWidth={3} />
    </svg>
  )
}

export interface BarTool {
  label: string
  icon: ReactNode
  onClick: () => void
  dialog?: boolean
  /** A tool that stays open beside the question: is it? */
  pressed?: boolean
}

const square = 'flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-navy hover:bg-navy-50'

/**
 * The run's clock. A tap hides it, and the page keeps that, since the calculator shows it too. Practice counts up; a test
 * counts down (`left`), then up again in extra time (`extra`). `note` stands in its place for a moment, hidden or not.
 */
export function RunClock({
  secs,
  left,
  extra,
  note,
  hidden,
  onToggle,
}: {
  secs: number
  left?: number
  extra?: boolean
  note?: string | undefined
  hidden: boolean
  onToggle: () => void
}) {
  // Rounded up: it says 0:00 when the time is up and not a second before.
  const text = extra ? `+${clockText(secs)}` : clockText(left === undefined ? secs : Math.ceil(left))
  const words = extra ? `Extra time ${clockText(secs)}` : left === undefined ? `Time ${text}` : `${text} left`
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={hidden ? 'Show the clock' : `${words}. Hide the clock`}
      data-sat-clock={hidden ? 'hidden' : 'shown'}
      className={`${square} px-[8px] font-mono tabular-nums text-navy/80`}
    >
      {note !== undefined ? (
        <strong className="font-sans text-coral-700">{note}</strong>
      ) : hidden ? (
        <svg {...icon} width={20} height={20}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </svg>
      ) : (
        text
      )}
    </button>
  )
}

/**
 * The run's one row: leave, where she is (on a test it opens all questions), the clock, and at most two tools. Leaving
 * saves. At a large text size it wraps to a second row, never a third: the buttons and gaps are in px and do not grow
 * with the text.
 */
export function RunBar({
  number,
  total,
  clock,
  tools,
  onLeave,
  onPosition,
  sticky = false,
}: {
  number: number
  total: number
  /** A `RunClock`. */
  clock: ReactNode
  tools: readonly BarTool[]
  onLeave: () => void
  onPosition?: () => void
  /** A phone in a test: the clock stays on the screen however far she scrolls. Not on a low window or over the keypad, where it would take the room of the question. */
  sticky?: boolean
}) {
  const where = (
    <>
      <span className="sr-only">Question </span>
      {number} of {total}
    </>
  )
  return (
    <header
      className={`flex flex-wrap items-center gap-x-[8px] ${
        sticky ? 'top-[env(safe-area-inset-top,0px)] z-20 -mx-4 border-b border-navy-100 bg-white px-4 [@media(min-height:480px)]:sticky [html[data-keypad-open]_&]:static' : ''
      }`}
      data-sat-bar={sticky ? 'sticky' : ''}
    >
      <button type="button" onClick={onLeave} aria-label="Leave. Your place is saved." className={`-ml-[8px] ${square}`}>
        <span aria-hidden className="text-[min(1.5rem,32px)] leading-none">
          ×
        </span>
      </button>
      <h1 className="text-lg font-semibold text-navy">
        {onPosition ? (
          <button
            type="button"
            onClick={onPosition}
            aria-haspopup="dialog"
            aria-label={`Question ${number} of ${total}. See all questions`}
            className={`${square} gap-[4px] px-[6px] whitespace-nowrap`}
          >
            <span>{where}</span>
            <svg {...icon} width={14} height={14} strokeWidth={3}>
              <path d="M5 9l7 7 7-7" />
            </svg>
          </button>
        ) : (
          where
        )}
      </h1>
      {clock}
      <span className="ml-auto flex">
        {tools.map((t) => (
          <button key={t.label} type="button" onClick={t.onClick} aria-label={t.label} title={t.label} aria-haspopup={t.dialog ? 'dialog' : undefined} aria-pressed={t.pressed} className={`${square} ${t.pressed ? 'bg-navy-100' : ''}`}>
            {t.icon}
          </button>
        ))}
      </span>
    </header>
  )
}
