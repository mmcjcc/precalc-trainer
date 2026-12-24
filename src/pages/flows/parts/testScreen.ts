/** Working the parts screen the way she does, for tests: find a control by its name, fill in a part, press Check. */
import { fireEvent, screen } from '@testing-library/react'
import type { Part, PartEntries } from '@/content/parts/types'
import { splitMeasured } from './entries'
import { choiceName } from './PartInput'

export const box = (name: string) => screen.getByRole('textbox', { name }) as HTMLInputElement
export const radio = (name: string) => screen.getByRole('radio', { name: (n) => n === name }) as HTMLInputElement
export const type = (el: HTMLElement, value: string) => fireEvent.change(el, { target: { value } })
export const check = (label: string) => fireEvent.click(screen.getByRole('button', { name: `Check ${label}` }))

/** Puts entries into the open part through its own controls. */
export function enter(part: Part, entries: PartEntries) {
  const value = entries[part.id] ?? ''
  switch (part.kind) {
    case 'choice': {
      const choice = part.choices.find((c) => c.id === value)
      if (choice) fireEvent.click(radio(choiceName(choice)))
      return
    }
    case 'multi':
      for (const c of part.choices) {
        const el = screen.getByRole('checkbox', { name: c.text }) as HTMLInputElement
        if (el.checked !== value.split(',').includes(c.id)) fireEvent.click(el)
      }
      return
    case 'order':
      for (const el of screen.queryAllByRole('button', { pressed: true })) if (/, number \d/.test(el.getAttribute('aria-label') ?? '')) fireEvent.click(el)
      for (const id of value.split(',')) fireEvent.click(screen.getByRole('button', { name: `${part.items.find((c) => c.id === id)!.text}, not placed` }))
      return
    case 'measured': {
      const { coefficient, power } = splitMeasured(value)
      type(box(part.label), coefficient)
      type(box('Power of ten'), power)
      return
    }
    case 'boxes':
      for (const b of part.boxes) type(box(`${part.label}: ${b.label}`), entries[`${part.id}.${b.id}`] ?? '')
      return
    case 'fraction':
      for (const s of part.species) {
        const typed = entries[`${part.id}.${s.id}`]
        if (!typed) continue
        fireEvent.click(radio(`${s.text}: ${{ t: part.topOnly ? 'In it' : 'Top', b: 'Bottom', o: 'Not in it' }[typed[0]!]}`))
        if (typed[0] !== 'o') type(box(`${s.text}: exponent`), typed.slice(1))
      }
      return
    default:
      type(box(part.label), value)
  }
}
