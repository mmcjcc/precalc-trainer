/**
 * The ways out of her results: "Done" under a set, "Done for today" under a finished problem. In the store app an ad may
 * come first, and then the words below say so before she taps (session/breaks.ts). In this repo they just go.
 */
import { useId, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useResultsBreak } from './useResultsBreak'

function Note({ id, children }: { id: string; children: string }) {
  return (
    <p id={id} className="text-center text-sm text-navy/80">
      {children}
    </p>
  )
}

export function DoneButton({ onDone, timed = false }: { onDone: () => void; timed?: boolean }) {
  const id = useId()
  const { notice, leave } = useResultsBreak({ timed })
  return (
    <div>
      <button
        type="button"
        onClick={() => leave(onDone)}
        aria-describedby={notice ? id : undefined}
        className="min-h-12 w-full rounded-xl px-4 font-semibold text-navy underline hover:bg-navy-50"
      >
        Done
      </button>
      {notice && <Note id={id}>{notice}</Note>}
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
      {notice && <Note id={id}>{notice}</Note>}
    </div>
  )
}
