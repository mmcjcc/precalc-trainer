/**
 * Calculator steps for parametric equations (TI-84 Plus CE and TI-Nspire CX II). The panel stays behind its button until
 * she asks for it or finishes, because these steps give the answers away.
 */
import type { CalcPanels, CalcStep } from '@/shared/types'
import { nspireMode, tiMode } from '@/content/modules/trig/calc'

const about = (v: number): string => Number(v.toFixed(4)).toString().replace(/^-/, '−')

const TI_PARAMETRIC: CalcStep = {
  title: 'Switch to parametric graphs',
  keys: 'MODE → ▼ to the FUNCTION PARAMETRIC POLAR SEQ row → ► to PARAMETRIC → ENTER → 2nd MODE (QUIT)',
  why: 'Y= then has pairs of lines, one for X and one for Y. The X,T,θ,n key types T.',
}

const NS_PARAMETRIC = 'On a Graphs page: menu → Graph Entry/Edit → Parametric'

/** One line of Y=, for the TI-84 and for the Nspire. */
export type Line = readonly [ti: string, nspire: string]

export interface GraphKeys {
  x: Line
  y: Line
  /** The parameter's window, as she types it. */
  from: string
  to: string
  /** The curve is made of cos t and sin t: radians, and a square window. */
  round?: boolean
  why: string
}

/** The curve itself, traced with the parameter. */
export function graphCalc({ x, y, from, to, round = false, why }: GraphKeys): CalcPanels {
  const zoom = round ? 'ZOOM → 5:ZSquare' : 'ZOOM → 0:ZoomFit'
  return {
    ti84: [
      ...(round ? [tiMode('rad')] : []),
      TI_PARAMETRIC,
      { title: 'Type both equations', keys: `Y= → X1T = ${x[0]} → Y1T = ${y[0]}` },
      { title: 'Set the parameter', keys: `WINDOW → Tmin = ${from} → Tmax = ${to} → Tstep = 0.05`, why: 'Tmin and Tmax are the ends of the parameter. The graph stops where they stop.' },
      { title: 'Graph and trace', keys: `${zoom} → TRACE → ► and ◄`, why },
    ],
    nspire: [
      ...(round ? [nspireMode('rad')] : []),
      { title: 'Type both equations', keys: `${NS_PARAMETRIC} → x1(t) = ${x[1]} → y1(t) = ${y[1]} → ${from.replace('(−)', '−')} ≤ t ≤ ${to.replace('2nd ^ (π)', 'π').replace('(−)', '−')} → enter`, why: 'The two ends of the parameter are typed on the same screen.' },
      { title: 'Graph and trace', keys: `menu → Window/Zoom → ${round ? 'Zoom - Square' : 'Zoom - Fit'}, then menu → Trace → Graph Trace`, why },
    ],
  }
}

/** The four numbers of a throw, then its path. */
export function motionCalc(v: number, deg: number, h: number, at: number, across: number, height: number, landing: number, range: number): CalcPanels {
  const last = 'Keep all its digits, and round only at the very end.'
  const why = (n: number): string => `It shows about ${about(n)}. ${last}`
  const [c, s] = [`${v} × COS( ${deg} )`, `${v} × SIN( ${deg} )`]
  const [nc, ns] = [`${v}·cos(${deg})`, `${v}·sin(${deg})`]
  const caution = 'Keep the whole top in parentheses, or only its last piece is divided.'
  return {
    ti84: [
      tiMode('deg'),
      { title: 'The speed across', keys: `${c} → ENTER`, why: why(across) },
      { title: 'The height', keys: `${h} + ${s} × ${at} − 16 × ${at} x² → ENTER`, why: why(height) },
      { title: 'The landing time', keys: `( ${s} + 2nd x² (√) ( ${s} ) x² + 64 × ${h} ) ) ÷ 32 → ENTER`, why: why(landing), caution },
      { title: 'The distance', keys: `2nd (−) (ANS) × ${c} → ENTER`, why: `ANS is the unrounded time. ${why(range)}` },
      TI_PARAMETRIC,
      { title: 'See the path', keys: `Y= → X1T = ${c} T → Y1T = ${h} + ${s} T − 16 T x² → WINDOW → Tmin = 0 → Tmax = ${Math.ceil(landing)} → Tstep = 0.05 → ZOOM → 0:ZoomFit`, why: 'TRACE shows the time, the distance across and the height together.' },
    ],
    nspire: [
      nspireMode('deg'),
      { title: 'The speed across', keys: `${nc} → ctrl enter`, why: why(across) },
      { title: 'The height', keys: `${h}+${ns}·${at}−16·${at}² → ctrl enter`, why: why(height) },
      { title: 'The landing time', keys: `(${ns}+√((${ns})²+64·${h}))/32 → ctrl enter`, why: why(landing), caution },
      { title: 'The distance', keys: `ans·${nc} → ctrl enter`, why: `Here ans is the unrounded time. ${why(range)}` },
      { title: 'See the path', keys: `${NS_PARAMETRIC} → x1(t) = ${nc}·t → y1(t) = ${h}+${ns}·t−16·t² → 0 ≤ t ≤ ${Math.ceil(landing)} → enter`, why: 'Graph Trace shows the time, the distance across and the height together.' },
    ],
  }
}
