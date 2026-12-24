import { richToPlain } from '@/content/sat/rich'
import type { SatMcItem } from '@/content/sat/types'
import { RichText, ScrollLine } from './RichText'

/**
 * The four choices: a radio group, and beside each one a button that crosses it out. Crossed out is struck through and
 * dimmed, and picking it brings it back. Once `shown`, nothing changes any more and the right one and hers say so.
 * Room for the text comes first: at a large text size the button and the mark go under it, and what holds them (the
 * letter's circle, gaps, edges) is in px, so it does not grow along.
 */
export function Choices({
  item,
  name,
  labelledBy,
  answer,
  struck,
  shown = false,
  onPick,
  onStrike,
}: {
  item: SatMcItem
  /** One radio group per question. */
  name: string
  labelledBy: string
  answer: string | null
  struck: readonly string[]
  /** The answer is out: hers and the right one are marked. */
  shown?: boolean
  onPick?: (id: string) => void
  onStrike?: (id: string) => void
}) {
  return (
    <div role="radiogroup" aria-labelledby={labelledBy} className="space-y-2">
      {item.choices.map((c) => {
        const picked = answer === c.id
        const out = !shown && struck.includes(c.id)
        const mark = shown ? (c.right ? 'right' : picked ? 'wrong' : null) : null
        const look =
          mark === 'right'
            ? 'border-ok bg-ok-100'
            : mark === 'wrong'
              ? 'border-bad bg-white'
              : picked
                ? 'border-navy bg-navy-50'
                : `border-navy-100 bg-white ${shown ? '' : 'hover:border-navy'}`
        return (
          <div key={c.id} className="flex flex-wrap items-stretch justify-end gap-[6px]" data-choice={c.id} data-choice-state={mark ?? (out ? 'out' : picked ? 'picked' : 'open')}>
            <label
              className={`flex min-h-12 min-w-0 flex-1 basis-40 items-center gap-[12px] rounded-xl border-2 px-[12px] py-2 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-navy ${look} ${shown ? '' : 'cursor-pointer'}`}
            >
              <input
                type="radio"
                name={name}
                value={c.id}
                checked={picked}
                disabled={shown}
                onChange={() => onPick?.(c.id)}
                aria-label={`${c.id}: ${richToPlain(c.text)}${out ? ', crossed out' : ''}${mark === 'right' ? ', the right answer' : mark === 'wrong' ? ', your answer' : ''}`}
                className="sr-only"
              />
              <span
                aria-hidden
                className={`flex size-[min(2rem,40px)] shrink-0 items-center justify-center rounded-full border-2 text-sm font-semibold ${picked ? 'border-navy bg-navy text-white' : 'border-navy-100 text-navy'}`}
              >
                {c.id}
              </span>
              <span aria-hidden className="flex min-w-0 flex-1 flex-wrap items-center gap-x-[12px]">
                <span className={`min-w-0 flex-1 basis-40 text-ink ${out ? 'line-through opacity-50' : ''}`}>
                  <ScrollLine>
                    <RichText rich={c.text} tall />
                  </ScrollLine>
                </span>
                {mark && (
                  <span className={`text-sm font-semibold ${mark === 'right' ? 'text-ok' : 'text-bad'}`}>{mark === 'right' ? '✓ Right' : '✗ Yours'}</span>
                )}
              </span>
            </label>
            {!shown && onStrike && (
              <button
                type="button"
                aria-pressed={out}
                aria-label={out ? `Bring back ${c.id}` : `Cross out ${c.id}`}
                onClick={() => onStrike(c.id)}
                className="flex min-h-[44px] w-[max(44px,2.75em)] shrink-0 items-center justify-center rounded-xl text-sm font-semibold text-navy/80 hover:bg-navy-50"
              >
                <span aria-hidden className={out ? 'underline' : 'line-through decoration-2'}>
                  {out ? 'Undo' : c.id}
                </span>
              </button>
            )}
          </div>
        )
      })}
    </div>
  )
}
