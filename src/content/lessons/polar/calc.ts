/**
 * Calculator steps for polar coordinates (TI-84 Plus CE and TI-Nspire CX II), in RADIAN mode throughout. The panel stays
 * behind its button until she asks for it or finishes, because these steps give the answers away.
 */
import type { CalcPanels, CalcStep } from '@/shared/types'
import { nspireMode, tiMode } from '@/content/modules/trig/calc'
import { angleText, type Surd } from './write'

const about = (v: number): string => Number(v.toFixed(4)).toString().replace(/^-/, '−')

const TI_PI = '2nd ^ (π)'
/** 5π/6 on each calculator. */
function angleKeys(deg: number): [ti: string, nspire: string] {
  const [, top = '', bottom] = /^(\d*)π(?:\/(\d+))?$/.exec(angleText(deg))!
  return [`${top ? `${top} ` : ''}${TI_PI}${bottom ? ` ÷ ${bottom}` : ''}`, `${top}π${bottom ? `/${bottom}` : ''}`]
}

/** n√r with its sign, on each calculator. */
function surdKeys([n, r]: Surd): [ti: string, nspire: string] {
  const size = Math.abs(n)
  const front = r !== 1 && size === 1 ? '' : `${size}`
  return [`${n < 0 ? '(−) ' : ''}${front}${r === 1 ? '' : `${front ? ' × ' : ''}2nd x² (√) ${r} )`}`, `${n < 0 ? '−' : ''}${front}${r === 1 ? '' : `${front ? '·' : ''}√(${r})`}`]
}

const DECIMALS = 'It shows a decimal. Compare it with the decimal value of your exact answer.'

/** The coordinates of the point (r, θ). */
export function toRectangularCalc(r: Surd, deg: number, x: number, y: number): CalcPanels {
  const [tiR, nsR] = surdKeys(r)
  const [tiA, nsA] = angleKeys(deg)
  const step = (name: 'x' | 'y', value: number, nspire: boolean): CalcStep => ({
    title: `The ${name}-coordinate`,
    keys: nspire ? `catalog → P▸R${name}(${nsR}, ${nsA}) → ctrl enter` : `2nd APPS (ANGLE) → ${name === 'x' ? '7:P▸Rx(' : '8:P▸Ry('} ${tiR} , ${tiA} ) → ENTER`,
    why: `It shows about ${about(value)}. ${DECIMALS.replace(/^It shows a decimal\. /, '')}`,
  })
  return { ti84: [tiMode('rad'), step('x', x, false), step('y', y, false)], nspire: [nspireMode('rad'), step('x', x, true), step('y', y, true)] }
}

/** The distance and the angle of the point (a, b). */
export function toPolarCalc(a: Surd, b: Surd, size: number, deg: number): CalcPanels {
  const [ta, na] = surdKeys(a)
  const [tb, nb] = surdKeys(b)
  // The calculator gives directions from half a turn clockwise to half a turn counterclockwise.
  const shown = ((deg > 180 ? deg - 360 : deg) * Math.PI) / 180
  const why = `It shows about ${about(shown)}.${shown < 0 ? ' Add 2π to a negative angle.' : ''}`
  const caution = 'The calculator gives angles from −π to π, as decimals. The exact answer is a multiple of π.'
  return {
    ti84: [
      tiMode('rad'),
      { title: 'The distance r', keys: `2nd APPS (ANGLE) → 5:R▸Pr( ${ta} , ${tb} ) → ENTER`, why: `It shows about ${about(size)}.` },
      { title: 'The angle', keys: `2nd APPS (ANGLE) → 6:R▸Pθ( ${ta} , ${tb} ) → ENTER`, why, caution },
    ],
    nspire: [
      nspireMode('rad'),
      { title: 'The distance r', keys: `catalog → R▸Pr(${na}, ${nb}) → ctrl enter`, why: `It shows about ${about(size)}.` },
      { title: 'The angle', keys: `catalog → R▸Pθ(${na}, ${nb}) → ctrl enter`, why, caution },
    ],
  }
}

/** Two names of one point have the same x and the same y. */
export function sameNameCalc(r: Surd, deg: number, other: Surd, otherDeg: number, x: number, y: number): CalcPanels {
  const names = [[r, deg], [other, otherDeg]] as const
  const line = (i: 0 | 1, nspire: boolean): CalcStep => {
    const [size, angle] = names[i]
    const [a, b] = [surdKeys(size)[nspire ? 1 : 0], angleKeys(angle)[nspire ? 1 : 0]]
    return {
      title: i === 0 ? 'The first name' : 'The second name',
      keys: nspire ? `catalog → P▸Rx(${a}, ${b}) → ctrl enter, then P▸Ry(${a}, ${b})` : `2nd APPS (ANGLE) → 7:P▸Rx( ${a} , ${b} ) → ENTER, then 8:P▸Ry( ${a} , ${b} )`,
      why: `They show about ${about(x)} and ${about(y)}.${i === 1 ? ' The same numbers mean the same point.' : ''}`,
    }
  }
  return { ti84: [tiMode('rad'), line(0, false), line(1, false)], nspire: [nspireMode('rad'), line(0, true), line(1, true)] }
}

const TI_POLAR: CalcStep = {
  title: 'Switch to polar graphs',
  keys: 'MODE → ▼ to the FUNCTION PARAMETRIC POLAR SEQ row → ► to POLAR → ENTER → 2nd MODE (QUIT)',
  why: 'Y= then has r1, r2 and so on. The X,T,θ,n key types θ.',
}

/** The polar curve on the screen. `formula` is typed after r1 =, once for each calculator. */
export function polarGraphCalc(formula: readonly [ti: string, nspire: string], why: string): CalcPanels {
  return {
    ti84: [
      tiMode('rad'),
      TI_POLAR,
      { title: 'Type the equation', keys: `Y= → r1 = ${formula[0]}` },
      { title: 'Go around once', keys: `WINDOW → θmin = 0 → θmax = 2 ${TI_PI} → θstep = ${TI_PI} ÷ 48 → ZOOM → 5:ZSquare`, why: 'ZSquare makes a circle look round.', caution: 'With a large θstep the curve comes out with corners.' },
      { title: 'Trace it', keys: 'TRACE → ► and ◄', why },
    ],
    nspire: [
      nspireMode('rad'),
      { title: 'Type the equation', keys: `On a Graphs page: menu → Graph Entry/Edit → Polar → r1(θ) = ${formula[1]} → 0 ≤ θ ≤ 2π → enter`, why: 'θ is behind the π key.' },
      { title: 'Look at it', keys: 'menu → Window/Zoom → Zoom - Square, then menu → Trace → Graph Trace', why },
    ],
  }
}
