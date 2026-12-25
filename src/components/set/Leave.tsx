/**
 * The ways out of her results: "Done" under a set, "Done for today" under a finished problem. In the store app an ad may
 * come first, and then the words below say so before she taps (session/breaks.ts). In this repo they just go.
 */
import { useId, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useResultsBreak } from './useResultsBreak'

function Note({ id, className, children }: { id: string; className: string; children: string }) {
  return (
    <p id={id} className={`text-sm text-navy/80 ${className}`}>
      {children}
    </p>
  )
}

/**
 * `beside`: it stands beside the page's main button, in a row that wraps and lines its parts up at the top (the words
 * belong to "Done" alone: they stand under it, not under the main button). Otherwise it is as wide as the column,
 * centered under the main button.
 */
export function DoneButton({ onDone, timed = false, beside = false }: { onDone: () => void; timed?: boolean; beside?: boolean }) {
  const id = useId()
  const { notice, leave } = useResultsBreak({ timed })
  const button = (
    <button
      type="button"
      onClick={() => leave(onDone)}
      aria-describedby={notice ? id : undefined}
      className={`rounded-xl px-4 font-semibold text-navy underline hover:bg-navy-50 ${beside ? 'min-h-11' : 'min-h-12 w-full'}`}
    >
      Done
    </button>
  )
  if (beside)
    return (
      <div className="flex flex-col items-start">
        {button}
        {notice && (
          <Note id={id} className="px-4">
            {notice}
          </Note>
        )}
      </div>
    )
  return (
    <div>
      {button}
      {notice && (
        <Note id={id} className="text-center">
          {notice}
        </Note>
      )}
    </div>
  )
}

/** `offered` false: a plain link (the problem belongs to a set, whose results come later). */
export function DoneLink({ to, offered, className, children }: { to: string; offered: boolean; className: string; children: ReactNode }) {
  const id = useId()
  const navigate = useNavigate()
  const { notice, leave } = useResultsBreak({ timed: false }, offered)
  return (
    <div>
      <Link
        to={to}
        className={className}
        aria-describedby={notice ? id : undefined}
        onClick={(e) => {
          if (notice === null) return
          e.preventDefault()
          leave(() => navigate(to))
        }}
      >
        {children}
      </Link>
      {notice && (
        <Note id={id} className="text-center">
          {notice}
        </Note>
      )}
    </div>
  )
}
