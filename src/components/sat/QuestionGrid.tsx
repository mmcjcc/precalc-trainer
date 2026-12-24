import type { moduleOverview } from '@/session/sat/testRun'
import { questionsText } from './words'

export type Overview = ReturnType<typeof moduleOverview>

/** "3 blank, 2 marked": what is still open in the module, or null when nothing is. */
export function openText({ blank, marked, unreadable }: Overview): string | null {
  const parts = [blank > 0 ? `${blank} blank` : '', marked > 0 ? `${marked} marked` : '', unreadable > 0 ? `${unreadable} not a number yet` : ''].filter(Boolean)
  return parts.length > 0 ? parts.join(', ') : null
}

/**
 * All questions of the module, in the order they are asked, to go to any of them. It says what she did with each one
 * (answered, blank, marked) in words as well as by its look, and nothing about right or wrong.
 */
export function QuestionGrid({ overview, module, onGo, onHandIn }: { overview: Overview; module: string; onGo: (slot: number) => void; onHandIn: () => void }) {
  const { questions, total, blank, marked, unreadable } = overview
  const answered = total - blank
  const gone = questions.length - total
  return (
    <div className="space-y-4">
      <p className="text-navy" data-sat-grid-count="">
        {answered === total ? `All ${total} answered` : `${answered} of ${questionsText(total)} answered`}
        {marked > 0 && `, ${marked} marked`}.{gone > 0 && ` ${gone} ${gone === 1 ? 'was updated and does' : 'were updated and do'} not count.`}
      </p>
      <ol className="grid grid-cols-[repeat(auto-fill,minmax(max(46px,2.75em),1fr))] gap-[8px]" aria-label="Questions" data-sat-grid="">
        {questions.map((q) => {
          const words = [`Question ${q.number}`, q.marked ? 'marked' : '', q.gone ? 'updated, does not count' : q.unreadable ? 'not a number yet' : q.answered ? 'answered' : 'blank', q.current ? 'you are here' : '']
          return (
            <li key={q.number}>
              <button
                type="button"
                onClick={() => onGo(q.number - 1)}
                aria-current={q.current ? 'true' : undefined}
                aria-label={words.filter(Boolean).join(', ')}
                className={`relative flex min-h-[46px] w-full items-center justify-center overflow-hidden rounded-xl border-2 font-semibold ${
                  q.gone ? 'border-dashed border-navy/50 bg-white text-navy/80 line-through' : q.answered ? 'border-navy bg-navy text-white' : 'border-navy/50 bg-white text-navy'
                } ${q.current ? 'ring-3 ring-coral-700 ring-offset-2' : ''}`}
              >
                {q.number}
                {q.unreadable && '?'}
                {q.marked && (
                  <svg aria-hidden viewBox="0 0 16 16" className="absolute right-0 top-0 size-[16px]">
                    <path d="M0 0h16v16Z" fill="var(--color-gold)" stroke="var(--color-navy)" />
                  </svg>
                )}
              </button>
            </li>
          )
        })}
      </ol>
      <p className="text-sm text-navy/80" aria-hidden>
        Filled: answered. Outline: blank. Gold corner: marked. Ring: you are here.{unreadable > 0 ? ' “?”: not a number yet.' : ''}
        {gone > 0 ? ' Struck through: updated, does not count.' : ''}
      </p>
      <button type="button" onClick={onHandIn} data-sat-hand-in="" className="min-h-12 w-full rounded-xl border border-navy-100 bg-white px-4 font-semibold text-navy hover:bg-navy-50">
        Hand in {module}
      </button>
    </div>
  )
}
