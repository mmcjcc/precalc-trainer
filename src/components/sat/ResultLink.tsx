import { Link } from 'react-router-dom'
import { relativeDays, type SatResult } from '@/store'
import { runTitle, scoreText } from './words'

/** One result as a link: what it was, how it went, when. */
export function ResultLink({ result }: { result: SatResult }) {
  return (
    <Link to={`/sat/result/${result.id}`} className="flex min-h-12 items-center justify-between gap-3 rounded-xl border border-navy-100 bg-white px-4 py-2 text-navy hover:bg-navy-50">
      <span className="min-w-0">
        <span className="block font-semibold">{runTitle(result, result.rows?.[0]?.k)}</span>
        <span className="block text-sm text-navy/80">
          {scoreText(result)} · {relativeDays(result.endedAt)}
        </span>
      </span>
      <span aria-hidden className="text-lg">
        ›
      </span>
    </Link>
  )
}
