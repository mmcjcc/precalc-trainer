import { useState } from 'react'
import { KEYPAD_SETS } from '@/components/keypadKeys'
import { MathTextInput } from '@/components/MathTextInput'
import { plainNumber } from '@/grapher/format'
import { evaluateConstant } from '@/grapher/model'
import { useStore } from '@/store'

const DONE = { label: 'Done', name: 'done' }

interface Props {
  id?: string
  label: string
  value: number
  onCommit: (v: number) => void
  /** Why a number cannot stand here ("The step has to be above 0."); null when it can. */
  refuse?: (v: number) => string | null
  className?: string
}

/**
 * A number box that commits on Enter or when she leaves it, and shows the stored value otherwise. What cannot stand in it
 * brings the stored value back with a message that says why; an emptied box just gets its value back.
 */
export function NumberBox({ id, label, value, onCommit, refuse, className = 'w-20' }: Props) {
  const [draft, setDraft] = useState<string | null>(null)
  const commit = () => {
    if (draft === null) return
    const v = evaluateConstant(draft)
    const why = v === null ? 'Type one number, like 2.5, -1/2 or 2pi.' : (refuse?.(v) ?? null)
    if (v !== null && why === null) onCommit(v)
    else if (draft.trim() !== '') useStore.getState().toast(`It stays ${plainNumber(value).replace('-', '−')}.`, { detail: why ?? undefined })
    setDraft(null)
  }
  return (
    <MathTextInput
      id={id}
      type="text"
      aria-label={label}
      value={draft ?? plainNumber(value)}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault()
          commit()
        }
      }}
      keypad={{ keys: KEYPAD_SETS.number, enter: DONE }}
      inputMode="decimal"
      autoComplete="off"
      spellCheck={false}
      className={`min-h-11 min-w-0 rounded-lg border-2 border-navy-100 bg-white px-2 font-mono text-[max(16px,1rem)] text-ink outline-none focus:border-navy ${className}`}
    />
  )
}

