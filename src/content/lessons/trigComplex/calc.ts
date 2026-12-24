/**
 * Calculator steps for complex numbers (TI-84 Plus CE and TI-Nspire CX II): the angle mode, a + bi mode, then abs( and
 * angle(. The panel stays behind its button until she asks for it or finishes, because these steps give the answers away.
 */
import type { CalcPanels, CalcStep } from '@/shared/types'
import { nspireMode, tiMode } from '@/content/modules/trig/calc'
import { angleText, sizeOf, type Surd, type Unit } from './write'

const about = (v: number): string => Number(v.toFixed(4)).toString().replace(/^-/, '−')

const TI_I = '2nd . (i)'
const TI_COMPLEX: CalcStep = {
  title: 'Switch to a + bi',
  keys: 'MODE → ▼ to the REAL a+bi row → ► to a+bi → ENTER → 2nd MODE (QUIT)',
  why: 'In this mode the calculator also shows answers that are not real.',
}
const NS_COMPLEX: CalcStep = {
  title: 'Switch to a + bi',
  keys: 'doc → 7:Settings → 2:Document Settings → tab to Real or Complex → Rectangular → enter',
  why: 'In this mode the calculator also shows answers that are not real. The i is behind the π key.',
}

const panels = (unit: Unit, ti: CalcStep[], ns: CalcStep[]): CalcPanels => ({ ti84: [tiMode(unit), TI_COMPLEX, ...ti], nspire: [nspireMode(unit), NS_COMPLEX, ...ns] })

/** n√r without its sign, on each calculator. */
const tiSize = ([n, r]: Surd): string => {
  const size = Math.abs(n)
  if (r === 1) return `${size}`
  return `${size === 1 ? '' : `${size} × `}2nd x² (√) ${r} )`
}
const nsSize = ([n, r]: Surd): string => {
  const size = Math.abs(n)
  if (r === 1) return `${size}`
  return `${size === 1 ? '' : `${size}·`}√(${r})`
}

/** a + bi as it is keyed. */
function ti(a: Surd, b: Surd): string {
  const im = b[1] === 1 && Math.abs(b[0]) === 1 ? TI_I : `${tiSize(b)}${b[1] === 1 ? ' ' : ' × '}${TI_I}`
  if (b[0] === 0) return `${a[0] < 0 ? '(−) ' : ''}${tiSize(a)}`
  if (a[0] === 0) return `${b[0] < 0 ? '(−) ' : ''}${im}`
  return `${a[0] < 0 ? '(−) ' : ''}${tiSize(a)} ${b[0] < 0 ? '−' : '+'} ${im}`
}
function ns(a: Surd, b: Surd): string {
  const im = b[1] === 1 && Math.abs(b[0]) === 1 ? 'i' : `${nsSize(b)}·i`
  if (b[0] === 0) return `${a[0] < 0 ? '−' : ''}${nsSize(a)}`
  if (a[0] === 0) return `${b[0] < 0 ? '−' : ''}${im}`
  return `${a[0] < 0 ? '−' : ''}${nsSize(a)}${b[0] < 0 ? '−' : '+'}${im}`
}

const tiAngle = (deg: number, unit: Unit): string => (unit === 'deg' ? `${deg}` : angleText(deg, 'rad').replace('π', ' 2nd ^ (π)').replace('/', ' ÷ ').trim())
const tiForm = (r: Surd, deg: number, unit: Unit): string => `${tiSize(r)} ( COS ${tiAngle(deg, unit)} ) + ${TI_I} SIN ${tiAngle(deg, unit)} ) )`
const nsForm = (r: Surd, deg: number, unit: Unit): string => {
  const angle = angleText(deg, unit).replace('/', '÷')
  return `${nsSize(r)}·(cos(${angle})+i·sin(${angle}))`
}

/** abs( and angle( of what stands in the brackets, whose modulus and argument these are. */
function sizeAndAngle(tiInside: string, nsInside: string, size: number, deg: number, unit: Unit): [CalcStep[], CalcStep[]] {
  // The calculator gives directions from half a turn clockwise to half a turn counterclockwise.
  const shown = deg > 180 ? deg - 360 : deg
  const value = unit === 'deg' ? shown : (shown * Math.PI) / 180
  const whole = unit === 'deg' ? '360°' : '2π'
  const why = `It shows about ${about(value)}.${shown < 0 ? ` Add ${whole} to a negative angle.` : ''}`
  const caution = `The calculator gives angles from ${unit === 'deg' ? '−180° to 180°' : '−π to π'}.${unit === 'rad' ? ' It shows a decimal; the exact answer is a multiple of π.' : ''}`
  const modulus = { title: 'The modulus', why: `It shows about ${about(size)}.` }
  const angle = { title: 'The argument', why, caution }
  return [
    [
      { ...modulus, keys: `MATH → ► ► to CMPLX → 5:abs( ${tiInside} ) → ENTER` },
      { ...angle, keys: `MATH → ► ► to CMPLX → 4:angle( ${tiInside} ) → ENTER` },
    ],
    [
      { ...modulus, keys: `abs(${nsInside}) → ctrl enter` },
      { ...angle, keys: `angle(${nsInside}) → ctrl enter` },
    ],
  ]
}

const LAST_TI = '2nd (−) (ANS)'

/** a + bi is given. */
export function toTrigCalc(a: Surd, b: Surd, deg: number, unit: Unit): CalcPanels {
  const [t, n] = sizeAndAngle(ti(a, b), ns(a, b), Math.hypot(sizeOf(a), sizeOf(b)), deg, unit)
  return panels(unit, t, n)
}

const DECIMALS = 'It shows decimals. Compare them with the decimal values of your exact answer.'

/** A modulus and an argument are given. */
export function fromTrigCalc(r: Surd, deg: number, unit: Unit): CalcPanels {
  const title = 'The number in a + bi form'
  return panels(unit, [{ title, keys: `${tiForm(r, deg, unit)} → ENTER`, why: DECIMALS }], [{ title, keys: `${nsForm(r, deg, unit)} → ctrl enter`, why: DECIMALS }])
}

export interface Factor {
  r: number
  deg: number
}

export function productCalc(z: Factor, w: Factor, times: boolean, size: number, deg: number, unit: Unit): CalcPanels {
  const title = times ? 'The product' : 'The quotient'
  const [t, n] = sizeAndAngle(LAST_TI, 'ans', size, deg, unit)
  const form = (f: Factor, make: typeof tiForm): string => make([f.r, 1], f.deg, unit)
  // Without brackets around the bottom, only its modulus would divide.
  return panels(
    unit,
    [{ title, keys: `${form(z, tiForm)} ${times ? '×' : '÷'} ( ${form(w, tiForm)} ) → ENTER`, why: DECIMALS }, ...t],
    [{ title, keys: `${form(z, nsForm)}${times ? '·' : '/'}(${form(w, nsForm)}) → ctrl enter`, why: DECIMALS }, ...n],
  )
}

export function powerCalc(a: Surd, b: Surd, n: number, r: Surd, deg: number, unit: Unit): CalcPanels {
  const [t, s] = sizeAndAngle(ti(a, b), ns(a, b), sizeOf(r), deg, unit)
  const named = (steps: CalcStep[]): CalcStep[] => steps.map((x) => ({ ...x, title: `${x.title} of z` }))
  const title = 'The power itself'
  return panels(unit, [...named(t), { title, keys: `( ${ti(a, b)} ) ^ ${n} → ENTER`, why: DECIMALS }], [...named(s), { title, keys: `(${ns(a, b)})^${n} → ctrl enter`, why: DECIMALS }])
}

/** One root of w, its modulus and its argument. `w` is a + bi when that is how it is given. */
export function rootsCalc(n: number, size: number, deg: number, w: readonly [Surd, Surd] | null): CalcPanels {
  const root = size ** (1 / n)
  // The calculator takes the argument of w between half a turn clockwise and half a turn counterclockwise.
  const at = (deg > 180 ? deg - 360 : deg) / n
  const [t, s] = sizeAndAngle(LAST_TI, 'ans', root, at < 0 ? at + 360 : at, 'deg')
  const form: Surd = [size, 1]
  const why = 'This is one of the roots. The others have the same modulus.'
  const caution = 'The calculator shows one root only, and not always the one with the smallest argument.'
  const title = 'One root'
  return panels(
    'deg',
    [{ title, keys: `( ${w ? ti(...w) : tiForm(form, deg, 'deg')} ) ^ ( 1 ÷ ${n} ) → ENTER`, why, caution }, ...t],
    [{ title, keys: `(${w ? ns(...w) : nsForm(form, deg, 'deg')})^(1/${n}) → ctrl enter`, why, caution }, ...s],
  )
}

