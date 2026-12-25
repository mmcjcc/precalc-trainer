import { useId, useState } from 'react'
import { KEYPAD_SETS } from '@/components/keypadKeys'
import { MathTextInput } from '@/components/MathTextInput'
import { checkEntry } from '@/content/sat/typed'
import { useKeypadRoom } from './useKeypadRoom'

/**
 * The box of a question without choices. It takes what the test takes: five characters, six with a minus sign. A refused
 * key says why under the box, and the app says how it reads what is there.
 */
export function TypedBox({
  labelledBy,
  value,
  onChange,
  onEnter,
  enter,
  note = null,
}: {
  labelledBy: string
  value: string
  onChange: (text: string) => void
  onEnter: () => void
  /** What the keypad's Enter does here. */
  enter: { label: string; name: string }
  /** What Check has to say about what is typed; it takes the place of the line under the box. */
  note?: string | null
}) {
  const id = useId()
  const [text, setText] = useState(value)
  const [problem, setProblem] = useState<string | null>(() => checkEntry(value).problem ?? null)
  const reads = checkEntry(text).reads
  // "42 reads as 42" helps nobody: say it for a fraction, a decimal or a minus sign.
  const showsReading = reads !== undefined && /[^0-9]/.test(text)
  const line = note ?? problem ?? (showsReading ? `Reads as ${reads}` : 'A whole number, a decimal like 3.5, or a fraction like 7/2.')
  useKeypadRoom(id, line)
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        onEnter()
      }}
      className="space-y-1.5"
    >
      <label htmlFor={id} className="block font-semibold text-navy">
        Your answer
      </label>
      {/* What has to stay in sight over the keypad: the box, and the line that says why a key did nothing. */}
      <div data-keypad-region="" data-sat-answer="" className="space-y-1.5">
        <MathTextInput
          id={id}
          type="text"
          value={text}
          onChange={(e) => {
            const next = checkEntry(e.target.value)
            setText(next.text)
            setProblem(next.problem ?? null)
            onChange(next.text.trim())
          }}
          keypad={{ keys: KEYPAD_SETS.number, enter }}
          aria-describedby={`${labelledBy} ${id}-line`}
          autoCapitalize="off"
          autoCorrect="off"
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="go"
          className="min-h-12 w-44 max-w-full rounded-xl border-2 border-navy-100 bg-white px-3 font-mono text-xl text-ink outline-none focus:border-navy"
        />
        <p id={`${id}-line`} aria-live="polite" className={`min-h-6 text-sm ${note ? 'font-semibold text-navy' : 'text-navy/80'}`} data-sat-entry-line="">
          {line}
        </p>
      </div>
    </form>
  )
}
