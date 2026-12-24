import { useState, type ReactNode } from 'react'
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
}

/**
 * The run's one row: leave, where she is, the clock (a tap hides it), and at most two tools. Leaving saves. At a large
 * text size it wraps to a second row, never a third: the buttons and gaps are in px and do not grow with the text.
 */
export function RunBar({ number, total, secs, tools, onLeave }: { number: number; total: number; secs: number; tools: readonly BarTool[]; onLeave: () => void }) {
  const [hidden, setHidden] = useState(false)
  const square = 'flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-navy hover:bg-navy-50'
  return (
    <header className="flex flex-wrap items-center gap-x-[8px]" data-sat-bar="">
      <button type="button" onClick={onLeave} aria-label="Leave. Your place is saved." className={`-ml-[8px] ${square}`}>
        <span aria-hidden className="text-[min(1.5rem,32px)] leading-none">
          ×
        </span>
      </button>
      <h1 className="text-lg font-semibold text-navy">
        <span className="sr-only">Question </span>
        {number} of {total}
      </h1>
      <button
        type="button"
        onClick={() => setHidden((h) => !h)}
        aria-label={hidden ? 'Show the clock' : `Time ${clockText(secs)}. Hide the clock`}
        className={`${square} px-[8px] font-mono tabular-nums text-navy/80`}
      >
        {hidden ? (
          <svg {...icon} width={20} height={20}>
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v5l3 2" />
          </svg>
        ) : (
          clockText(secs)
        )}
      </button>
      <span className="ml-auto flex">
        {tools.map((t) => (
          <button key={t.label} type="button" onClick={t.onClick} aria-label={t.label} title={t.label} aria-haspopup={t.dialog ? 'dialog' : undefined} className={square}>
            {t.icon}
          </button>
        ))}
      </span>
    </header>
  )
}
