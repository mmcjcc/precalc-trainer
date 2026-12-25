import type { PatternHit } from '@/shared/types'
import { CaughtBanner, MistakeAvatar } from './monsters/MonsterTag'
import { proseMath } from './proseMath'
import { StuckChip } from './Stuck'

/** Split a catalog example ("0.00450 → 6 figures ✗ → 3 figures") into arrow-joined plain segments. */
function ExampleLine({ example }: { example: string }) {
  const parts = example
    .split('→')
    .map((s) => s.trim())
    .filter(Boolean)
  if (parts.length === 0) return null
  return (
    <p className="mt-2 flex flex-wrap items-center gap-2 text-sm">
      <span className="text-navy/80">Example:</span>
      {parts.map((seg, i) => (
        <span key={i} className="flex items-center gap-2">
          {i > 0 && <span aria-hidden>→</span>}
          <code className="rounded bg-white px-1.5 py-0.5 font-mono text-sm text-navy ring-1 ring-navy-100">{proseMath(seg)}</code>
        </span>
      ))}
    </p>
  )
}

/**
 * One named mistake: title, lesson, the witness about her numbers, and the wrong → right example. `showTitle`
 * false leaves the title to what frames it (the phone composer's "Why?" sheet has it as its heading). With its title,
 * the mistake's monster stands beside it (caught, the first time: components/monsters).
 */
export function PatternLesson({ hit, witness, heading = 'p', showTitle = true }: { hit: PatternHit; witness?: string; heading?: 'p' | 'h3'; showTitle?: boolean }) {
  const Title = heading
  return (
    <div>
      {showTitle && <CaughtBanner pattern={hit.id} />}
      {showTitle && (
        <Title className="font-semibold">
          <MistakeAvatar pattern={hit.id} size={24} className="mr-1.5" />
          {proseMath(hit.title)}
        </Title>
      )}
      {hit.lesson && <p className="mt-1 text-sm">{proseMath(hit.lesson)}</p>}
      {witness && <p className="mt-1 text-sm font-medium">{proseMath(witness)}</p>}
      {hit.example && <ExampleLine example={hit.example} />}
    </div>
  )
}

/**
 * Wrong-answer card in the existing rejection styling (✗ + words, never color alone): the named
 * mistake(s) with lesson, example and witness, or the grader's plain message when nothing matched.
 * On a phone, the Stuck? chip sits under it (outside the alert, which stays the verdict's words only).
 */
export function SigFigRejection({ message, patterns }: { message: string; patterns: PatternHit[] }) {
  return (
    <>
      <SigFigRejectionCard message={message} patterns={patterns} />
      <StuckChip />
    </>
  )
}

function SigFigRejectionCard({ message, patterns }: { message: string; patterns: PatternHit[] }) {
  const single = patterns.length === 1 ? patterns[0]! : null
  return (
    <div role="alert" className="rounded-2xl border border-bad bg-bad-100 p-3 text-navy">
      {single && <CaughtBanner pattern={single.id} />}
      <p className="font-semibold">
        {single && <MistakeAvatar pattern={single.id} className="mr-1.5" />}
        <span aria-hidden>✗ </span>
        {single ? <>Not quite: {proseMath(single.title)}</> : patterns.length > 1 ? `Not quite: ${patterns.length} things to look at` : 'Not quite'}
      </p>
      {single ? (
        <>
          {single.lesson && <p className="mt-1 text-sm">{proseMath(single.lesson)}</p>}
          <p className="mt-1 text-sm font-medium">{proseMath(message)}</p>
          {single.example && <ExampleLine example={single.example} />}
        </>
      ) : patterns.length > 1 ? (
        <div className="mt-2 space-y-3">
          {patterns.map((hit) => (
            <PatternLesson key={hit.id} hit={hit} witness={hit.witness} heading="h3" />
          ))}
        </div>
      ) : (
        <p className="mt-1 text-sm">{proseMath(message)}</p>
      )}
    </div>
  )
}

/** Right-answer card: the grader's sentence plus any gentle note. */
export function SigFigCorrect({ message, note }: { message: string; note?: string }) {
  return (
    <div role="status" className="rounded-2xl border border-ok bg-ok-100 p-3 text-navy">
      <p className="font-semibold">
        <span aria-hidden>✓ </span>
        {proseMath(message)}
      </p>
      {note && <p className="mt-1 text-sm">{proseMath(note)}</p>}
    </div>
  )
}

/** The engine's worked explanation, one sentence per line, with its powers raised. */
export function SigFigExplanation({ steps, title = 'How it works out' }: { steps: readonly string[]; title?: string }) {
  if (steps.length === 0) return null
  return (
    <section className="rounded-2xl border border-navy-100 bg-navy-50 p-3 text-navy" aria-label={title}>
      <p className="text-xs font-semibold uppercase tracking-wide text-navy/80">{title}</p>
      <ol className="mt-1 list-decimal space-y-1 pl-5 text-sm">
        {steps.map((s, i) => (
          <li key={i}>{proseMath(s)}</li>
        ))}
      </ol>
    </section>
  )
}
