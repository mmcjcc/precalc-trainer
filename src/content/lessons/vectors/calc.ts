/**
 * Calculator steps for vectors (TI-84 Plus CE and TI-Nspire CX II): DEGREE mode first wherever an angle comes in. The panel
 * stays behind its button until she asks for it or finishes, because these steps give the answers away.
 */
import type { CalcPanels, CalcStep } from '@/shared/types'
import { nspireMode, tiMode } from '@/content/modules/trig/calc'

const about = (v: number): string => Number(v.toFixed(4)).toString().replace(/^-/, '−')
const LAST = 'Keep all its digits, and round only at the very end.'

/** A number for the TI-84: the (−) key makes a negative, and a negative being squared needs its brackets. */
const ti = (n: number): string => (n < 0 ? `(−)${about(-n)}` : about(n))
const tiSquared = (n: number): string => (n < 0 ? `(${ti(n)}) x²` : `${ti(n)} x²`)
const ns = (n: number): string => (n < 0 ? `(${about(n)})` : about(n))

function panels(tiSteps: CalcStep[], nsSteps: CalcStep[], angles = true): CalcPanels {
  return { ti84: angles ? [tiMode('deg'), ...tiSteps] : tiSteps, nspire: angles ? [nspireMode('deg'), ...nsSteps] : nsSteps }
}

/** A component as it is typed: a root (6√3) is its own keys, not a rounded decimal. */
type Shown = readonly [string, string]
const tiText = (t: string): string => {
  const [front = '', root] = t.replace(/^-/, '').split('√')
  const size = root === undefined ? front : `${front ? `${front} × ` : ''}2nd x² (√) ${root} )`
  return t.startsWith('-') ? `(−)${size}` : size
}
const nsText = (t: string): string => {
  const plain = t.replace('-', '−').replace(/√(\d+)/, '√($1)')
  return /[-√]/.test(t) ? `(${plain})` : plain
}

function size(a: number, b: number, shown?: Shown): [CalcStep, CalcStep] {
  // A root is squared as a whole, so it needs its brackets as a negative number does.
  const [x, y] = shown ? shown.map((t) => (/[-√]/.test(t) ? `(${tiText(t)}) x²` : `${t} x²`)) : [tiSquared(a), tiSquared(b)]
  const [p, q] = shown ? shown.map(nsText) : [ns(a), ns(b)]
  const why = `It shows about ${about(Math.hypot(a, b))}. ${LAST}`
  const caution = a < 0 || b < 0 ? 'Without the parentheses, a negative number is squared first and made negative afterwards.' : undefined
  return [
    { title: 'The magnitude', keys: `2nd x² (√) ${x} + ${y} ) → ENTER`, why, ...(caution ? { caution } : {}) },
    { title: 'The magnitude', keys: `√(${p}²+${q}²) → ctrl enter`, why, ...(caution ? { caution } : {}) },
  ]
}

/** The magnitude alone: no angle, so no mode. */
export function sizeCalc(a: number, b: number): CalcPanels {
  const [t, n] = size(a, b)
  return panels([t], [n], false)
}

/** The angle of ⟨a, b⟩ from the first component's axis, and what to do with it on the left or below. */
function angle(a: number, b: number, shown?: Shown): [CalcStep, CalcStep] {
  // A root on the bottom is bracketed, or the calculator divides by its first factor only.
  const [x, y] = shown ? [shown[0].includes('√') ? `( ${tiText(shown[0])} )` : tiText(shown[0]), tiText(shown[1])] : [ti(a), ti(b)]
  const [p, q] = shown ? shown.map(nsText) : [ns(a), ns(b)]
  const raw = (Math.atan(b / a) * 180) / Math.PI
  const fix = a < 0 ? ' The first component is negative, so add 180°.' : b < 0 ? ' The vector points down and to the right, so add 360°.' : ''
  const why = `It shows about ${about(raw)}.${fix}`
  const caution = 'TAN⁻¹ knows only directions to the right. Sketch the vector before you trust it.'
  return [
    { title: 'The angle', keys: `2nd TAN (TAN⁻¹) ${y} ÷ ${x} ) → ENTER`, why, caution },
    { title: 'The angle', keys: `tan⁻¹(${q}/${p}) → ctrl enter`, why, caution },
  ]
}

export function directionCalc(a: number, b: number, shown: Shown): CalcPanels {
  const [s, sn] = size(a, b, shown)
  const [t, tn] = angle(a, b, shown)
  const pair = shown.map(tiText).join(' , ')
  const both: CalcStep = {
    title: 'Both at once',
    keys: `2nd APPS (ANGLE) → 5:R▸Pr( ${pair} ) → ENTER, then 2nd APPS → 6:R▸Pθ( ${pair} ) → ENTER`,
    why: 'The first is the magnitude, the second is the angle.',
    caution: 'R▸Pθ gives angles from −180° to 180°. Add 360° to a negative one.',
  }
  return panels([s, t, both], [sn, tn])
}

/** A size and an angle to components. */
export function componentsCalc(r: number, theta: number): CalcPanels {
  const [x, y] = [r * Math.cos((theta * Math.PI) / 180), r * Math.sin((theta * Math.PI) / 180)]
  const step = (name: string, key: string, v: number, nspire: boolean): CalcStep => ({
    title: `The ${name} component`,
    keys: nspire ? `${r}·${key.toLowerCase()}(${theta}) → ctrl enter` : `${r} × ${key}( ${theta} ) → ENTER`,
    why: `It shows about ${about(v)}.`,
  })
  return panels([step('first', 'COS', x, false), step('second', 'SIN', y, false)], [step('first', 'COS', x, true), step('second', 'SIN', y, true)])
}

export interface Term {
  size: number
  /** Degrees counterclockwise from the first axis, or a compass bearing. */
  angle: number
}

/** Two sizes and directions added up. `bearing` swaps sine and cosine: east is s sin β and north is s cos β. */
export function sumCalc(terms: readonly Term[], extra: readonly [number, number], total: readonly [number, number], bearing: boolean): CalcPanels {
  const names = bearing ? (['east', 'north'] as const) : (['first', 'second'] as const)
  const keys = bearing ? (['SIN', 'COS'] as const) : (['COS', 'SIN'] as const)
  const line = (i: 0 | 1, nspire: boolean): string => {
    const parts = terms.map((t) => (nspire ? `${t.size}·${keys[i].toLowerCase()}(${t.angle})` : `${t.size} × ${keys[i]}( ${t.angle} )`))
    const more = extra[i] === 0 ? '' : ` ${extra[i] < 0 ? '−' : '+'} ${Math.abs(extra[i])}`
    return `${parts.join(' + ')}${more} → ${nspire ? 'ctrl enter' : 'ENTER'}`
  }
  const step = (i: 0 | 1, nspire: boolean): CalcStep => ({ title: `The total ${names[i]} component`, keys: line(i, nspire), why: `It shows about ${about(total[i])}. ${LAST}` })
  const [s, sn] = size(total[0], total[1])
  // A bearing is measured from north, so north goes on the bottom.
  const [t, tn] = bearing ? angle(total[1], total[0]) : angle(total[0], total[1])
  const named = (x: CalcStep): CalcStep => (bearing ? { ...x, title: 'The bearing', why: x.why!.replace('The first component is negative', 'The north component is negative').replace('The vector points down and to the right', 'The east component is negative'), caution: 'Put east on top and north on the bottom. TAN⁻¹ knows only bearings toward the north.' } : x)
  return panels([step(0, false), step(1, false), s, named(t)], [step(0, true), step(1, true), sn, named(tn)])
}

/** A boat crossing a river: speed, drift angle and drift. */
export function boatCalc(s: number, c: number, w: number): CalcPanels {
  const [z, zn] = size(s, c)
  const deg = (Math.atan(c / s) * 180) / Math.PI
  const why = `It shows about ${about(deg)}. ${LAST}`
  const drift = `Crossing takes ${w} ÷ ${s} hours, and the current carries the boat the whole time.`
  return panels(
    [z, { title: 'The angle', keys: `2nd TAN (TAN⁻¹) ${c} ÷ ${s} ) → ENTER`, why }, { title: 'The drift', keys: `${w} ÷ ${s} × ${c} → ENTER`, why: drift }],
    [zn, { title: 'The angle', keys: `tan⁻¹(${c}/${s}) → ctrl enter`, why }, { title: 'The drift', keys: `${w}/${s}·${c} → ctrl enter`, why: drift }],
  )
}

/** The angle between two vectors from their dot product. */
export function betweenCalc(product: number, uu: number, vv: number, value: number): CalcPanels {
  const why = `It shows about ${about(value)}, the angle in degrees. ${LAST}`
  const caution = 'Put the whole bottom in parentheses, or the calculator divides by the first root and multiplies by the second.'
  return panels(
    [{ title: 'The angle', keys: `2nd COS (COS⁻¹) ${ti(product)} ÷ ( 2nd x² (√) ${uu} ) × 2nd x² (√) ${vv} ) ) ) → ENTER`, why, caution }],
    [{ title: 'The angle', keys: `cos⁻¹(${ns(product)}/(√(${uu})·√(${vv}))) → ctrl enter`, why, caution }],
  )
}

export function workCalc(force: number, distance: number, theta: number, value: number): CalcPanels {
  const why = `It shows about ${about(value)}. ${LAST}`
  return panels([{ title: 'The work', keys: `${force} × ${distance} × COS( ${theta} ) → ENTER`, why }], [{ title: 'The work', keys: `${force}·${distance}·cos(${theta}) → ctrl enter`, why }])
}
