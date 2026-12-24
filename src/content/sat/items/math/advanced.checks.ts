/**
 * For the tests of the three Advanced Math files: solve a question again from what is printed, never from the template's
 * parameters, and count where the right answer stands.
 */
import { templateItem } from '../../build'
import { richToPlain } from '../../rich'
import type { SatItemsDef, SatMcItem, SatTemplate } from '../../types'

export const plain = (rich: string): string => richToPlain(rich)

/** "−3x² + 7" as a number: x and the other letters from `env`. It reads the plain text of a formula and works it out in order. */
export function valueOf(formula: string, env: Readonly<Record<string, number>> = {}): number {
  let js = formula
    .replace(/(?<=\d),(?=\d{3})/g, '')
    .replace(/−/g, '-')
    .replace(/·/g, '*')
    .replace(/²/g, '^(2)')
    .replace(/ᵗ/g, '^(t)')
    .replace(/√(\d+)/g, 'R($1)')
    .replace(/√\(/g, 'R(')
    .replace(/\|([^|]*)\|/g, 'B($1)')
  // Factors side by side.
  js = js.replace(/(\d) ?(?=[a-zA-Z(])/g, '$1*').replace(/([a-z)]) ?(?=\()/g, '$1*').replace(/\) ?(?=[a-zA-Z])/g, ')*')
  let at = 0
  const eat = (ch: string) => {
    while (js[at] === ' ') at += 1
    if (js[at] !== ch) return false
    at += 1
    return true
  }
  const atom = (): number => {
    if (eat('(')) return closed()
    if (eat('R')) return Math.sqrt((eat('('), closed()))
    if (eat('B')) return Math.abs((eat('('), closed()))
    const hit = /^ *(\d+(?:\.\d+)?|[a-zA-Z])/.exec(js.slice(at))
    if (!hit) throw new Error(`cannot read "${formula}" at "${js.slice(at)}"`)
    at += hit[0].length
    const known = /\d/.test(hit[1]!) ? Number(hit[1]) : env[hit[1]!]
    if (known === undefined) throw new Error(`no value for ${hit[1]} in "${formula}"`)
    return known
  }
  const closed = (): number => {
    const v = total()
    if (!eat(')')) throw new Error(`no ) in "${formula}"`)
    return v
  }
  const power = (): number => {
    const v = atom()
    return eat('^') ? v ** atom() : v
  }
  const signed = (): number => (eat('-') ? -signed() : power())
  const product = (): number => {
    let v = signed()
    for (;;) {
      if (eat('*')) v *= signed()
      else if (eat('/')) v /= signed()
      else return v
    }
  }
  const total = (): number => {
    let v = product()
    for (;;) {
      if (eat('+')) v += product()
      else if (eat('-')) v -= product()
      else return v
    }
  }
  const v = total()
  if (js.slice(at).trim()) throw new Error(`"${js.slice(at)}" is left over in "${formula}"`)
  return v
}

export const near = (a: number, b: number): boolean => Math.abs(a - b) < 1e-9 * Math.max(1, Math.abs(a), Math.abs(b))

/** The parts of the question between brackets of the pattern, in plain text. */
export function read(item: SatMcItem, pattern: RegExp): string[] {
  const hit = pattern.exec(plain(item.question))
  if (!hit) throw new Error(`${item.ref}: "${plain(item.question)}" does not match ${String(pattern)}`)
  return hit.slice(1).map((s) => s ?? '')
}

export const templateOf = (def: SatItemsDef, id: string): SatTemplate => def.templates!.find((t) => t.id === id)!

export function mcItems(def: SatItemsDef, id: string, seeds: number): SatMcItem[] {
  const t = templateOf(def, id)
  return Array.from({ length: seeds }, (_, k) => {
    const item = templateItem(def.skill, t, (Math.imul(k + 1, 0x9e3779b1) >>> 0) || 1, t.levels[0]!, 'mc', 'practice')
    if (item.format !== 'mc') throw new Error('asked for mc')
    return item
  })
}

/** Every item where `holds` is not true of exactly the right choice. Empty when the key is right. */
export function disagreements(def: SatItemsDef, id: string, holds: (choice: string, item: SatMcItem) => boolean, seeds = 200): string[] {
  return mcItems(def, id, seeds)
    .filter((item) => item.choices.some((c) => holds(plain(c.text), item) !== c.right))
    .map((item) => `${item.ref}: ${plain(item.question)} ${item.choices.map((c) => `${plain(c.text)}${c.right ? ' (key)' : ''}`).join(' | ')}`)
}

/** How often the right answer is the smallest, second, third and largest, in percent. */
export function places(def: SatItemsDef, id: string, seeds = 500): number[] {
  const count = [0, 0, 0, 0]
  for (const item of mcItems(def, id, seeds)) count[item.choices.findIndex((c) => c.right)]! += 1
  const percent = count.map((n) => (100 * n) / seeds)
  if (process.env.SAT_SHOW) console.log(`${id}: place of the right answer, ${percent.join(' / ')} %`)
  return percent
}
