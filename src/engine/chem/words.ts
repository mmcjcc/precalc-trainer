/** Small words for chemistry sentences. */
import { superscriptNumber } from '../econfig/model'

/** "0", "0 and 1", "0, 1 and 2"; with 'or': "0, 1 or 2". */
export function listed(items: readonly (string | number)[], last: 'and' | 'or' = 'and'): string {
  if (items.length < 2) return String(items[0] ?? '')
  return `${items.slice(0, -1).join(', ')} ${last} ${items[items.length - 1]}`
}

/** Subshells as they are typed, "3s2 3p4", the way a sentence shows them: "3s² 3p⁴". */
export function raisedCounts(config: string): string {
  return config.replace(/(?<=[spdf])\d+/g, (count) => superscriptNumber(Number(count)))
}

/** "1 electron", "3 electrons". */
export function counted(n: number, noun: string): string {
  return `${n} ${noun}${n === 1 ? '' : 's'}`
}
