import { useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { PartsFigureView } from '@/components/figures/PartsFigureView'
import { Katex } from '@/components/Katex'
import { SymbolStrip } from '@/components/MathSymbolStrip'
import { MathText } from '@/components/MathText'
import { MathTextInput } from '@/components/MathTextInput'
import { SigFigNumeralInput } from '@/components/SigFigNumeralInput'
import { insertToken, type StripKey } from '@/components/symbolStrip'
import { useMathKeypadOn } from '@/components/useMathKeypad'
import type { Part, PartChoice, PartEntries, PartsFigure } from '@/content/parts/types'
import { composeSigFigText } from '@/engine'
import { mathWords } from '@/shared/mathText'
import { boxKey, fractionView, fractionWords, readIds, readPlaced, splitMeasured, toggleChoice, togglePlace, writePlaced, type FractionView, type PartOf, type Place } from './entries'
import { keysFor, usesKeypad, wordButton, wordsOf } from './keys'
import { previewTex } from './preview'

/**
 * The open part's input, one per kind of answer. Every control has a name, a 44 px target and works from the keyboard;
 * nothing here grades. `data-part-first` marks where focus goes when the part opens. When a check could not be read it
 * goes to the box the grader named (`data-part-box`), else to one still to fill (`data-part-empty`).
 */
interface Common {
  entries: PartEntries
  onChange: (patch: PartEntries) => void
  invalid: boolean
  /** The id of the box the last check could not read, on a part with several. */
  badBox?: string
}

const BOX = 'min-h-12 rounded-xl border-2 border-navy-100 bg-white font-mono text-[max(16px,1rem)] text-ink outline-none focus:border-navy focus-visible:ring-2 focus-visible:ring-gold'
const PICK = 'border-navy bg-gold-100'
const UNPICKED = 'border-navy-100 bg-white hover:border-navy'
/** The label around a radio button or a checkbox shows the focus ring, since the control itself is small. */
const RING = 'has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-gold'

const NO_AUTO = { autoCapitalize: 'off', autoCorrect: 'off', autoComplete: 'off', spellCheck: false, enterKeyHint: 'go' } as const

export function PartInput({ part, onSubmit, checkLabel, ...common }: Common & { part: Part; onSubmit: () => void; checkLabel: string }) {
  if (part.kind === 'measured') return <MeasuredInput part={part} onSubmit={onSubmit} checkLabel={checkLabel} {...common} />
  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault()
        onSubmit()
      }}
    >
      <KindInput part={part} {...common} />
      <button type="submit" aria-label={checkLabel} className="btn-chunky min-h-12 rounded-xl bg-navy px-6 font-semibold text-white hover:bg-navy-600">
        Check
      </button>
    </form>
  )
}

function KindInput({ part, ...common }: Common & { part: Exclude<Part, { kind: 'measured' }> }) {
  switch (part.kind) {
    case 'choice':
      return <ChoiceInput part={part} {...common} />
    case 'multi':
      return <MultiInput part={part} {...common} />
    case 'order':
      return <OrderInput part={part} {...common} />
    case 'boxes':
      return <BoxesInput part={part} {...common} />
    case 'fraction':
      return <FractionInput part={part} {...common} />
    default:
      return <TextInput part={part} {...common} />
  }
}

function Hint({ id, text }: { id: string; text: string }) {
  return (
    <p id={id} className="text-xs text-navy/70">
      {text}
    </p>
  )
}

/** Inserts a strip key where the caret is and puts the caret back after it. */
function insertInto(el: HTMLInputElement | null, value: string, key: StripKey, onChange: (v: string) => void): void {
  const start = el?.selectionStart ?? value.length
  const next = insertToken(value, start, el?.selectionEnd ?? start, key)
  onChange(next.value)
  requestAnimationFrame(() => {
    el?.focus()
    el?.setSelectionRange(next.caret, next.caret)
  })
}

// ---------------------------------------------------------------------------
// One box: numbers, points, formulas, equations, sets, chemical formulas
// ---------------------------------------------------------------------------

function TextInput({ part, entries, onChange, invalid }: Common & { part: Part }) {
  const box = useRef<HTMLInputElement>(null)
  const keypadOn = useMathKeypadOn()
  const value = entries[part.id] ?? ''
  const keys = keysFor(part)
  const words = wordsOf(part)
  const id = `part-${part.id}`
  const preview = previewTex(part, value)
  const set = (v: string) => onChange({ [part.id]: v })
  const money = part.kind === 'decimal' && part.money
  const wide = part.kind === 'expression' || part.kind === 'equation' || part.kind === 'values' || part.kind === 'interval' || part.kind === 'complex' || part.kind === 'custom'
  const letters = 'vars' in part ? part.vars : undefined
  return (
    <div className="space-y-2">
      {preview && (
        <div role="group" aria-label="Preview" className="flex min-h-10 items-center overflow-x-auto rounded-lg bg-navy-50 px-3 py-1.5 text-navy">
          <Katex tex={preview} />
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {/* The heading above says the same words; the label is for whoever cannot see it. */}
        <label htmlFor={id} className="sr-only">
          {part.label}
        </label>
        {money && (
          <span id={`${id}-money`} className="text-lg font-semibold text-navy">
            $
          </span>
        )}
        <MathTextInput
          ref={box}
          id={id}
          type="text"
          value={value}
          keypad={usesKeypad(part) ? { keys, ...(letters ? { vars: letters } : {}) } : undefined}
          onChange={(e) => set(e.target.value)}
          aria-invalid={invalid ? true : undefined}
          aria-describedby={`${money ? `${id}-money ` : ''}${part.unit ? `${id}-unit ` : ''}${id}-hint`}
          data-part-first=""
          className={`${BOX} min-w-0 px-3 py-2 ${wide ? 'w-full max-w-md' : 'w-full max-w-56'}`}
          {...NO_AUTO}
        />
        {part.unit && (
          <span id={`${id}-unit`} className="text-lg font-semibold text-navy">
            {part.unit}
          </span>
        )}
      </div>
      {words.length > 0 && (
        <div role="group" aria-label={`${part.label}: answers in words`} className="flex flex-wrap gap-2">
          {words.map((w) => {
            const { label, name } = wordButton(w)
            return (
              <button
                key={w}
                type="button"
                aria-label={name}
                aria-pressed={value === w}
                onClick={() => set(value === w ? '' : w)}
                className={`min-h-11 min-w-11 rounded-xl border-2 px-3 font-semibold text-navy ${value === w ? PICK : UNPICKED}`}
              >
                {label}
              </button>
            )
          })}
        </div>
      )}
      {!(keypadOn && usesKeypad(part)) && keys.length > 0 && <SymbolStrip keys={keys} onInsert={(k) => insertInto(box.current, value, k, set)} />}
      <Hint id={`${id}-hint`} text={part.hint} />
    </div>
  )
}

/** A measured number: the significant-figures input, whose two boxes are stored as the one text the grader reads. */
function MeasuredInput({ part, entries, onChange, onSubmit, checkLabel, invalid }: Common & { part: PartOf<'measured'>; onSubmit: () => void; checkLabel: string }) {
  const stored = entries[part.id] ?? ''
  const [typed, setTyped] = useState(() => splitMeasured(stored))
  // What she typed stays in the box she typed it in; after a reload the stored text is split again.
  const shown = composeSigFigText(typed.coefficient, typed.power) === stored ? typed : splitMeasured(stored)
  return (
    <div className="space-y-2">
      <SigFigNumeralInput
        coefficient={shown.coefficient}
        power={shown.power}
        onChange={(next) => {
          setTyped(next)
          onChange({ [part.id]: composeSigFigText(next.coefficient, next.power) })
        }}
        onSubmit={onSubmit}
        unit={part.unit ?? ''}
        submitLabel="Check"
        submitName={checkLabel}
        label={part.label}
        signed={part.signed === true}
        describedBy={`part-${part.id}-hint`}
        invalid={invalid}
      />
      <Hint id={`part-${part.id}-hint`} text={part.hint} />
    </div>
  )
}

// ---------------------------------------------------------------------------
// Choices
// ---------------------------------------------------------------------------

/** What a figure says, for a choice's name. A table has no such sentence, so it stays readable itself. */
function figureWords(figure: PartsFigure): string {
  return figure.kind === 'table' ? (figure.spec.caption ?? '') : figure.spec.ariaLabel
}

export function choiceName(choice: PartChoice): string {
  return [mathWords(choice.text), choice.figure ? figureWords(choice.figure) : ''].filter(Boolean).join(': ')
}

function ChoiceFace({ choice }: { choice: PartChoice }) {
  return (
    <span className="min-w-0 flex-1 space-y-1">
      {choice.text && (
        <span className="block overflow-x-auto">
          <MathText text={choice.text} />
        </span>
      )}
      {choice.figure && (
        // The control's own name already says what the picture shows.
        <span className="block" aria-hidden={choice.figure.kind === 'table' ? undefined : true}>
          <PartsFigureView figure={choice.figure} small />
        </span>
      )}
    </span>
  )
}

const LAYOUTS = { stack: 'flex flex-col gap-2', row: 'flex flex-wrap gap-2', grid: 'grid grid-cols-2 gap-2' } as const

function ChoiceInput({ part, entries, onChange }: Common & { part: PartOf<'choice'> }) {
  const value = entries[part.id] ?? ''
  const layout = part.layout ?? (part.choices.some((c) => c.figure) ? 'grid' : 'stack')
  const id = `part-${part.id}`
  return (
    <fieldset className="space-y-2" aria-describedby={`${id}-hint`}>
      <legend className="sr-only">{part.label}</legend>
      <div className={LAYOUTS[layout]}>
        {part.choices.map((c, i) => (
          <label key={c.id} className={`flex min-h-11 min-w-11 cursor-pointer items-start gap-2 rounded-xl border-2 px-3 py-2 text-navy ${RING} ${value === c.id ? PICK : UNPICKED}`}>
            <input
              type="radio"
              name={id}
              value={c.id}
              checked={value === c.id}
              onChange={() => onChange({ [part.id]: c.id })}
              aria-label={choiceName(c)}
              data-part-first={i === 0 ? '' : undefined}
              className="mt-1 h-4 w-4 shrink-0 accent-navy"
            />
            <ChoiceFace choice={c} />
          </label>
        ))}
      </div>
      <Hint id={`${id}-hint`} text={part.hint} />
    </fieldset>
  )
}

function MultiInput({ part, entries, onChange }: Common & { part: PartOf<'multi'> }) {
  const value = entries[part.id]
  const picked = new Set(readIds(value))
  const shown = part.choices.map((c) => c.id)
  const id = `part-${part.id}`
  return (
    <fieldset className="space-y-2" aria-describedby={`${id}-hint`}>
      <legend className="sr-only">{part.label}</legend>
      <div className={part.choices.some((c) => c.figure) ? LAYOUTS.grid : LAYOUTS.stack}>
        {part.choices.map((c, i) => (
          <label key={c.id} className={`flex min-h-11 min-w-11 cursor-pointer items-start gap-2 rounded-xl border-2 px-3 py-2 text-navy ${RING} ${picked.has(c.id) ? PICK : UNPICKED}`}>
            <input
              type="checkbox"
              checked={picked.has(c.id)}
              onChange={() => onChange({ [part.id]: toggleChoice(value, c.id, shown) })}
              aria-label={choiceName(c)}
              data-part-first={i === 0 ? '' : undefined}
              className="mt-1 h-4 w-4 shrink-0 accent-navy"
            />
            <ChoiceFace choice={c} />
          </label>
        ))}
      </div>
      <Hint id={`${id}-hint`} text={part.hint} />
    </fieldset>
  )
}

/**
 * Put the cards in order: a tap gives a card the next number, another tap takes it back. The cards never move, so the
 * keyboard's focus stays on the one just pressed.
 */
function OrderInput({ part, entries, onChange }: Common & { part: PartOf<'order'> }) {
  const value = entries[part.id]
  const placed = readIds(value)
  const id = `part-${part.id}`
  const names = new Map(part.items.map((c) => [c.id, choiceName(c)]))
  return (
    <div role="group" aria-label={part.label} aria-describedby={`${id}-hint`} className="space-y-2">
      <p className="text-sm text-navy/80">Tap the cards in order. Tap a numbered card to take it back.</p>
      <div className="flex flex-col gap-2">
        {part.items.map((c, i) => {
          const at = placed.indexOf(c.id)
          return (
            <button
              key={c.id}
              type="button"
              aria-pressed={at >= 0}
              aria-label={at >= 0 ? `${names.get(c.id)}, number ${at + 1}` : `${names.get(c.id)}, not placed`}
              onClick={() => onChange({ [part.id]: togglePlace(value, c.id) })}
              data-part-first={i === 0 ? '' : undefined}
              className={`flex min-h-11 items-center gap-3 rounded-xl border-2 px-3 py-2 text-left text-navy ${at >= 0 ? PICK : UNPICKED}`}
            >
              <span aria-hidden className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 text-sm font-semibold ${at >= 0 ? 'border-navy bg-navy text-white' : 'border-dashed border-navy/40'}`}>
                {at >= 0 ? at + 1 : ''}
              </span>
              <ChoiceFace choice={c} />
            </button>
          )
        })}
      </div>
      <p aria-live="polite" className="sr-only">
        {placed.length === 0 ? '' : `Your order: ${placed.map((x) => names.get(x) ?? x).join(', then ')}`}
      </p>
      <Hint id={`${id}-hint`} text={part.hint} />
    </div>
  )
}

// ---------------------------------------------------------------------------
// Several boxes: a row, a matrix, or inside an equation
// ---------------------------------------------------------------------------

/** A matrix's brackets around its rows. Four columns fit a 375 px phone. */
export function MatrixFrame({ columns, children }: { columns: number; children: ReactNode }) {
  return (
    <div className="inline-flex max-w-full items-stretch gap-1">
      <span aria-hidden className="w-2 shrink-0 border-y-2 border-l-2 border-navy" />
      <div className="grid min-w-0 gap-1.5 py-1.5" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 4.5rem))` }}>
        {children}
      </div>
      <span aria-hidden className="w-2 shrink-0 border-y-2 border-r-2 border-navy" />
    </div>
  )
}

function BoxesInput({ part, entries, onChange, invalid, badBox }: Common & { part: PartOf<'boxes'> }) {
  const inputs = useRef(new Map<number, HTMLInputElement>())
  // The box the symbol strip types into: the last one she was in.
  const [active, setActive] = useState(0)
  const keypadOn = useMathKeypadOn()
  const keys = keysFor(part)
  const id = `part-${part.id}`
  const columns = part.layout === 'matrix' ? (part.matrix?.[1] ?? part.boxes.length) : 0
  const valueOf = (i: number) => entries[boxKey(part.id, part.boxes[i]!.id)] ?? ''
  const set = (i: number, v: string) => onChange({ [boxKey(part.id, part.boxes[i]!.id)]: v })

  /** Up and down move between a matrix's rows, as on a calculator. */
  function move(e: KeyboardEvent, i: number) {
    if (!columns || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return
    const next = inputs.current.get(e.key === 'ArrowDown' ? i + columns : i - columns)
    if (!next) return
    e.preventDefault()
    next.focus()
    next.select()
  }

  const box = (i: number) => {
    const b = part.boxes[i]!
    const value = valueOf(i)
    return (
      <MathTextInput
        ref={(el: HTMLInputElement | null) => {
          if (el) inputs.current.set(i, el)
          else inputs.current.delete(i)
        }}
        type="text"
        value={value}
        keypad={{ keys }}
        inputMode={part.multiples === 'lowest' ? 'numeric' : 'text'}
        onChange={(e) => set(i, e.target.value)}
        onFocus={() => setActive(i)}
        onKeyDown={(e) => move(e, i)}
        aria-label={`${part.label}: ${b.label}`}
        aria-invalid={invalid && (value.trim() === '' || b.id === badBox) ? true : undefined}
        aria-describedby={`${id}-hint`}
        data-part-box={b.id}
        data-part-first={i === 0 ? '' : undefined}
        data-part-empty={value.trim() === '' ? '' : undefined}
        className={`${BOX} px-1 py-2 text-center ${columns ? 'w-full min-w-0' : 'w-20'}`}
        {...NO_AUTO}
      />
    )
  }

  return (
    <div role="group" aria-label={part.label} aria-describedby={`${id}-hint`} className="space-y-2">
      {columns ? (
        <MatrixFrame columns={columns}>
          {part.boxes.map((b, i) => (
            <div key={b.id} className="min-w-0">
              {box(i)}
            </div>
          ))}
        </MatrixFrame>
      ) : (
        <div className={`flex flex-wrap items-center gap-y-3 text-lg text-navy ${part.layout === 'inline' ? 'gap-x-1.5' : 'gap-x-5'}`}>
          {part.boxes.map((b, i) => (
            <span key={b.id} className="inline-flex items-center gap-1.5">
              <BoxLead part={part} index={i} />
              {box(i)}
              {b.after && <MathText text={b.after} />}
            </span>
          ))}
        </div>
      )}
      {!keypadOn && keys.length > 0 && <SymbolStrip keys={keys} onInsert={(k) => insertInto(inputs.current.get(active) ?? null, valueOf(active), k, (v) => set(active, v))} />}
      <Hint id={`${id}-hint`} text={part.hint} />
    </div>
  )
}

/**
 * What stands before a box. In a row every box shows its label ("x ="), unless the lesson wrote its own words there;
 * inside an equation the equation itself says what the box is.
 */
export function BoxLead({ part, index }: { part: PartOf<'boxes'>; index: number }) {
  const b = part.boxes[index]!
  if (b.before) return <MathText text={b.before} />
  if (part.layout === 'inline' && part.boxes.some((x) => x.before || x.after)) return null
  return (
    <span aria-hidden className="text-base font-semibold">
      {b.label}
      {/^\w$/.test(b.label) ? ' =' : ''}
    </span>
  )
}

// ---------------------------------------------------------------------------
// A fraction of powers
// ---------------------------------------------------------------------------

export function PowerFraction({ symbol, view, fraction }: { symbol: string; view: FractionView; fraction: boolean }) {
  const side = (list: FractionView['top']) => (list.length === 0 ? '1' : list.map((s, i) => (
    <span key={i} className="whitespace-nowrap">
      {s.text}
      {s.power && <sup>{s.power}</sup>}
      {i < list.length - 1 ? ' ' : ''}
    </span>
  )))
  const empty = view.top.length === 0 && view.bottom.length === 0
  return (
    <div className="flex flex-wrap items-center gap-2 text-lg text-navy" data-parts-fraction="">
      <span>
        <MathText text={symbol} /> =
      </span>
      <span className="sr-only">{fraction || empty ? fractionWords(view) : `k times ${fractionWords(view)}`}</span>
      <span aria-hidden className="inline-flex flex-col items-center text-center">
        {empty ? (
          <span className="text-navy/50">…</span>
        ) : fraction && view.bottom.length > 0 ? (
          <>
            <span className="px-2 pb-0.5">{side(view.top)}</span>
            <span className="border-t-2 border-navy px-2 pt-0.5">{side(view.bottom)}</span>
          </>
        ) : (
          <span>
            {!fraction && 'k '}
            {side(view.top)}
          </span>
        )}
      </span>
    </div>
  )
}

function FractionInput({ part, entries, onChange, invalid, badBox }: Common & { part: PartOf<'fraction'> }) {
  const id = `part-${part.id}`
  const places: { place: Place; label: string }[] = part.topOnly
    ? [{ place: 't', label: 'In it' }, { place: 'o', label: 'Not in it' }]
    : [{ place: 't', label: 'Top' }, { place: 'b', label: 'Bottom' }, { place: 'o', label: 'Not in it' }]
  return (
    <div role="group" aria-label={part.label} aria-describedby={`${id}-hint`} className="space-y-3">
      <div className="overflow-x-auto rounded-lg bg-navy-50 px-3 py-2">
        <PowerFraction symbol={part.symbol} view={fractionView(part, entries)} fraction={!part.topOnly} />
      </div>
      {part.species.map((s, i) => {
        const key = boxKey(part.id, s.id)
        const now = readPlaced(entries[key])
        const name = mathWords(s.text)
        return (
          <fieldset key={s.id} className="flex flex-wrap items-center gap-2" aria-invalid={invalid && now.place === null ? true : undefined}>
            <legend className="mb-1 font-semibold text-navy">{s.text}</legend>
            {places.map(({ place, label }, k) => (
              <label key={place} className={`flex min-h-11 min-w-11 cursor-pointer items-center gap-2 rounded-xl border-2 px-3 text-navy ${RING} ${now.place === place ? PICK : UNPICKED}`}>
                <input
                  type="radio"
                  name={`${id}-${s.id}`}
                  checked={now.place === place}
                  onChange={() => onChange({ [key]: writePlaced({ place, power: now.power }) })}
                  aria-label={`${name}: ${label}`}
                  data-part-first={i === 0 && k === 0 ? '' : undefined}
                  data-part-empty={k === 0 && now.place === null ? '' : undefined}
                  data-part-box={k === 0 && now.place === null ? s.id : undefined}
                  className="h-4 w-4 accent-navy"
                />
                <span>{label}</span>
              </label>
            ))}
            {(now.place === 't' || now.place === 'b') && (
              <span className="inline-flex items-center gap-1.5 text-sm text-navy">
                <span aria-hidden>exponent</span>
                <MathTextInput
                  type="text"
                  value={now.power}
                  keypad={{}}
                  inputMode="numeric"
                  placeholder="1"
                  onChange={(e) => onChange({ [key]: writePlaced({ place: now.place, power: e.target.value }) })}
                  aria-label={`${name}: exponent`}
                  aria-invalid={invalid && s.id === badBox ? true : undefined}
                  data-part-box={s.id}
                  className={`${BOX} w-16 px-1 py-2 text-center`}
                  {...NO_AUTO}
                />
              </span>
            )}
          </fieldset>
        )
      })}
      <Hint id={`${id}-hint`} text={part.hint} />
    </div>
  )
}
