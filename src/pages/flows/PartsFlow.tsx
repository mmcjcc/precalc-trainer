import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { PartsFigureView } from '@/components/figures/PartsFigureView'
import { GraphItButton } from '@/components/grapher/GraphItButton'
import { useKeypadStore } from '@/components/keypadStore'
import { MathLines, MathText } from '@/components/MathText'
import { PartsStatement } from '@/components/PartsStatement'
import { SigFigRejection } from '@/components/SigFigFeedback'
import { cardForMistake, lessonOf } from '@/content/parts/define'
import { entryText, gradePart } from '@/content/parts/grade'
import type { Part, PartEntries, PartGrade, PartsAnswer } from '@/content/parts/types'
import { getModule } from '@/content/registry'
import type { RuleCard } from '@/content/types'
import { patternHit } from '@/engine'
import { graphItFromParts } from '@/grapher/graphIt'
import { countKnown } from '@/problem/parts'
import type { ProgressLine } from '@/problem/stepEngine'
import { verdictFromParts } from '@/problem/tutorVerdict'
import { useStore } from '@/store'
import { HintLadder, NotAnAttemptNotice, useHintLadder } from './hintLadder'
import { signature } from './parts/entries'
import { PartInput } from './parts/PartInput'
import { PartShown } from './parts/PartShown'
import { savePolyEntries } from './polyUi'
import { ProblemFrame } from './ProblemFrame'
import type { FlowProps } from './types'

/** Log one check. Unreadable input is not an attempt; a named slip is stored under its catalog id. */
function recordPartGrade(grade: PartGrade): void {
  if (grade.verdict === 'invalid') return
  useStore.getState().recordFinalAnswer({
    correct: grade.verdict === 'correct',
    ...(grade.verdict === 'mistake' ? { pattern: grade.mistake } : {}),
    via: 'text',
  })
}

function GradeNote({ grade }: { grade: PartGrade }) {
  if (grade.verdict === 'invalid') return <NotAnAttemptNotice messages={[grade.message]} />
  if (grade.verdict === 'mistake') return <SigFigRejection message={grade.witness} patterns={[patternHit(grade.mistake, grade.witness)]} />
  if (grade.verdict === 'wrong') return <SigFigRejection message={grade.message} patterns={[]} />
  return null
}

/**
 * Every lesson built with the parts kit (content/parts): the problem on top, then its parts one at a time. A part opens
 * when the one before it is right; finished parts stay on the page with her answer. Each part has its own three-rung
 * hint ladder. A wrong answer names the slip and never says the right answer; unreadable input is not an attempt. Her
 * entries and the part she is on survive a reload.
 */
export function PartsFlow(props: FlowProps) {
  const answer = props.instance.answer
  if (answer.type === 'parts') return <Body {...props} answer={answer} />
  return <p className="text-navy">This problem has no parts to work on. Pick another from the topic page.</p>
}

function Body({ instance, attempt, flags, templateTitle, completion, finish, answer }: FlowProps & { answer: PartsAnswer }) {
  const done = Boolean(completion)
  const { parts } = answer
  const last = parts.length - 1
  const [entries, setEntries] = useState<PartEntries>(() => ({ ...attempt?.final?.polyEntries }))
  const [passed, setPassed] = useState(() => Math.min(attempt?.final?.polyStage ?? 0, last))
  const [feedback, setFeedback] = useState<{ index: number; grade: PartGrade; text: string } | null>(null)
  /** What a right answer was told besides "Correct" ("Write the final zero too"), by part. */
  const [notes, setNotes] = useState<Record<number, string>>({})
  // Kept with the attempt: the same answer checked again after a reload is still the same attempt.
  const lastChecked = useRef<string | null>(attempt?.final?.partsChecked ?? null)
  const sections = useRef(new Map<number, HTMLElement>())
  const part = parts[passed]!
  const hint = useHintLadder(attempt, done, passed)

  const restoredFor = useRef<string | null>(attempt?.id ?? null)
  useEffect(() => {
    if (!attempt || restoredFor.current === attempt.id) return
    restoredFor.current = attempt.id
    lastChecked.current = attempt.final?.partsChecked ?? null
    setFeedback(null)
    setNotes({})
    setEntries({ ...attempt.final?.polyEntries })
    setPassed(Math.min(attempt.final?.polyStage ?? 0, last))
  }, [attempt, last])

  /** Focus in an open part: after a check that could not be read, the box it stopped at or one still empty; else the first control. */
  const focusPart = useCallback((index: number, stopped: { box?: string } | null) => {
    const section = sections.current.get(index)
    const find = (selector: string) => section?.querySelector<HTMLElement>(selector)
    const named = stopped?.box === undefined ? undefined : [...(section?.querySelectorAll<HTMLElement>('[data-part-box]') ?? [])].find((el) => el.dataset.partBox === stopped.box)
    const target = named || (stopped && find('[data-part-empty]')) || find('[data-part-first]') || find('input, button')
    target?.focus({ preventScroll: true })
  }, [])

  const opened = useRef(passed)
  useEffect(() => {
    if (opened.current === passed) return
    opened.current = passed
    focusPart(passed, null)
    // An open keypad brings its own box into view.
    if (useKeypadStore.getState().target === null) sections.current.get(passed)?.scrollIntoView?.({ block: 'nearest' })
  }, [passed, focusPart])

  function update(patch: PartEntries) {
    const next = { ...entries, ...patch }
    setEntries(next)
    savePolyEntries(next)
    setFeedback((f) => (f && f.grade.verdict === 'invalid' ? null : f))
  }

  function check() {
    if (done) return
    savePolyEntries(entries)
    const grade = gradePart(part, entries)
    setFeedback({ index: passed, grade, text: entryText(part, entries) })
    if (grade.verdict === 'invalid') {
      focusPart(passed, grade)
      return
    }
    // The same answer checked twice is one attempt.
    const key = `${passed} ${signature(part, entries)}`
    if (lastChecked.current === key) return
    lastChecked.current = key
    recordPartGrade(grade)
    const s = useStore.getState()
    s.setFinal({ partsChecked: key })
    if (grade.verdict !== 'correct') {
      s.setFinal({ firstCorrect: false })
      return
    }
    if (grade.note) setNotes((n) => ({ ...n, [passed]: grade.note! }))
    if (passed === last) {
      finish()
      return
    }
    s.setFinal({ polyStage: passed + 1 })
    setPassed(passed + 1)
  }

  const shown = feedback && feedback.index === passed ? feedback : null
  const mistake = shown?.grade.verdict === 'mistake' ? shown.grade.mistake : null

  const mod = getModule(instance.moduleId)
  const { card, related } = useMemo(() => {
    const byId = new Map(mod.ruleCards.map((c) => [c.id, c]))
    const def = lessonOf(instance.templateId)
    const firstId = mistake && def ? cardForMistake(def, part, mistake) : part.ruleCard
    const others = answer.ruleCards.filter((id) => id !== firstId).map((id) => byId.get(id))
    return { card: byId.get(firstId) ?? null, related: others.filter((c): c is RuleCard => c !== undefined) }
  }, [mod, instance.templateId, answer, part, mistake])

  const graph = useMemo(() => (done ? graphItFromParts(answer) : null), [done, answer])
  const total = parts.length
  const counted = done || countKnown(answer, passed)
  const progress: ProgressLine = {
    stage: done ? total : passed,
    total,
    ...(counted ? {} : { open: true }),
    label: done ? (total > 1 ? 'all parts checked' : 'answer checked') : part.label,
    solved: done,
    offPath: false,
  }

  return (
    <ProblemFrame
      instance={instance}
      attempt={attempt}
      flags={flags}
      templateTitle={templateTitle}
      progress={progress}
      completion={completion}
      tutorVerdict={shown ? verdictFromParts(shown.grade, part, shown.text) : undefined}
      nudgeText="Still here? The part that is open is waiting for you below. The hint button is right there."
      keymap={{ onHint: hint.advance }}
      statement={<PartsStatement answer={answer} finished={done ? total : passed} />}
      hints={
        <HintLadder
          rung={hint.rung}
          nudge={part.nudge}
          card={card}
          related={related}
          explanation={part.reveal}
          worked={<MathLines lines={part.reveal} title="Worked explanation" />}
          onAdvance={hint.advance}
          disabled={done}
        />
      }
    >
      {parts.map((p, i) => {
        if (i > passed) return null
        const open = i === passed && !done
        const titleId = `part-title-${i}`
        return (
          <section
            key={p.id}
            ref={(el) => {
              if (el) sections.current.set(i, el)
              else sections.current.delete(i)
            }}
            aria-labelledby={titleId}
            data-part={p.id}
            className="space-y-3 rounded-2xl border border-navy-100 bg-white p-3 sm:p-4"
          >
            <h2 id={titleId} className="font-semibold text-navy">
              {!counted ? `Part ${i + 1}: ${p.label}` : total > 1 ? `Part ${i + 1} of ${total}: ${p.label}` : p.label}
            </h2>
            {p.ask && (
              <p className="text-sm text-navy">
                <MathText text={p.ask} />
              </p>
            )}
            {p.figure && <PartsFigureView figure={p.figure} />}
            {open ? (
              <OpenPart key={attempt?.id ?? ''} part={p} entries={entries} grade={shown?.grade ?? null} onChange={update} onSubmit={check} />
            ) : (
              <>
                <PartShown part={p} entries={entries} />
                {(total > 1 || notes[i]) && (
                  <p role="status" className="text-sm text-navy">
                    <span className="font-semibold">
                      <span aria-hidden>✓ </span>
                      Correct.
                    </span>
                    {notes[i] && ` ${notes[i]}`}
                  </p>
                )}
              </>
            )}
          </section>
        )
      })}

      {done && (
        <section aria-labelledby="parts-worked-title" className="space-y-3 rounded-2xl border border-navy-100 bg-white p-4">
          <h2 id="parts-worked-title" className="font-semibold text-navy">
            The answer, worked out
          </h2>
          {parts.map((p) => (
            <MathLines key={p.id} lines={p.reveal} title={total > 1 ? p.label : 'How it works out'} asWritten={total > 1} />
          ))}
          {graph && <GraphItButton request={graph} note="This problem is finished and saved. If you come back to it from the graph, it starts fresh." />}
        </section>
      )}
    </ProblemFrame>
  )
}

function OpenPart({ part, entries, grade, onChange, onSubmit }: { part: Part; entries: PartEntries; grade: PartGrade | null; onChange: (patch: PartEntries) => void; onSubmit: () => void }) {
  const note = useRef<HTMLDivElement>(null)
  useEffect(() => {
    // Under a tall part the note would open below the edge of the screen. An open keypad brings it into view itself.
    if (grade && useKeypadStore.getState().target === null) note.current?.scrollIntoView?.({ block: 'nearest' })
  }, [grade])
  return (
    <div className="space-y-4">
      <PartInput part={part} entries={entries} invalid={grade?.verdict === 'invalid'} badBox={grade?.verdict === 'invalid' ? grade.box : undefined} onChange={onChange} onSubmit={onSubmit} checkLabel={`Check ${part.label}`} />
      {grade && (
        <div ref={note} className="scroll-mt-20 scroll-mb-24">
          <GradeNote grade={grade} />
        </div>
      )}
    </div>
  )
}
