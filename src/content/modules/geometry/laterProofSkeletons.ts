/**
 * The seventeen later proofs, written out. A name in braces is a point name in the letters of this file ({AB}, {ABE});
 * `laterProof.ts` puts the seed's letters in. M is a midpoint or the center of a parallelogram and keeps its name.
 */
import type { ErrorPatternId } from '@/shared/types'
import type { Rng } from '@/content/rng'
import type { ReasonId } from './reasons'
import { LATER_RULE_IDS } from './laterProofRules'

export type Pt = { x: number; y: number }
export type Places = Record<string, Pt>

export interface OfferedStatement {
  say: string
  /** False of the figure, or true of it and not what this row's reason gives. */
  is: 'false' | 'true'
  trap?: ErrorPatternId
  witness?: string
}

export interface RowSpec {
  say: string
  why: ReasonId
  /** Another reason a class may use for this row. */
  also?: ReasonId
  /** Why the row follows, for the worked answer. */
  because: string
  /** Only on the row that may ask for its statement. `note` describes the reason without its name, and its question does not say what kind of statement to look for. */
  ask?: { note: string; offers: [OfferedStatement, OfferedStatement, OfferedStatement] }
  /** HL is a wrong pick here, and "these triangles have no right angle" would be untrue. */
  rightAngle?: true
}

export interface Skeleton {
  id: string
  /** Every point the figure names, in the order they are listed. */
  names: string
  given: string[]
  /** What the figure adds to the Given list, in words. */
  setup?: string
  prove: string
  rows: RowSpec[]
  /** The card for the rows that come from the Given list. */
  plan: string
  place: (rng: Rng) => Places
  segments: string[]
  /** Segments with a tick, by number of ticks. */
  ticks?: [string, 1 | 2][]
  arcs?: [string, 1 | 2][]
  rights?: string[]
  parallel?: [string, string]
  /** The figure for someone who cannot see it. */
  words: string
  /** The triangles the proof works in: each has to be easy to read, and none may look right-angled by accident. */
  triangles: string[]
  /** Triangles that do have a right angle. */
  rightTriangles?: string[]
  /** What a one-letter angle name means. */
  corners?: Record<string, string>
}

const GIVEN = 'This comes straight from the Given list.'

const u = (rng: Rng, lo: number, hi: number) => lo + rng.next() * (hi - lo)
/** A fraction of a segment that does not look like its midpoint. */
const cut = (rng: Rng, lo: number, hi: number) => {
  for (;;) {
    const t = u(rng, lo, hi)
    if (Math.abs(t - 0.5) > 0.07) return t
  }
}
const at = (x: number, y: number): Pt => ({ x, y })
const mix = (p: Pt, q: Pt, t: number): Pt => ({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t })
const polar = (r: number, deg: number): Pt => ({ x: r * Math.cos((deg * Math.PI) / 180), y: r * Math.sin((deg * Math.PI) / 180) })
const plus = (p: Pt, q: Pt): Pt => ({ x: p.x + q.x, y: p.y + q.y })
const times = (p: Pt, k: number): Pt => ({ x: p.x * k, y: p.y * k })

function parallelogram(rng: Rng): { A: Pt; B: Pt; C: Pt; D: Pt; M: Pt } {
  const A = at(0, 0)
  const B = at(u(rng, 5, 6.6), 0)
  const D = polar(u(rng, 2.8, 3.8), u(rng, 56, 74))
  const C = plus(B, D)
  return { A, B, C, D, M: mix(A, C, 0.5) }
}

function pick(places: Places, names: string): Places {
  return Object.fromEntries([...names].map((name) => [name, places[name]!]))
}

const ORDER = 'geo_vertices_out_of_order' as const

export const TRIANGLE_SKELETONS: readonly Skeleton[] = [
  {
    id: 'overlap-sas',
    names: 'ABCDE',
    plan: LATER_RULE_IDS.overlap,
    given: ['{AB} ≅ {AC}', '{AD} ≅ {AE}'],
    setup: 'In the figure, {D} is on {AB} and {E} is on {AC}.',
    prove: '∠{ABE} ≅ ∠{ACD}',
    rows: [
      { say: '{AB} ≅ {AC}', why: 'given', because: GIVEN },
      { say: '{AD} ≅ {AE}', why: 'given', because: GIVEN },
      { say: '∠{A} ≅ ∠{A}', why: 'cong-refl', because: 'Angle {A} is a corner of both triangles, so it is congruent to itself.' },
      {
        say: '△{ABE} ≅ △{ACD}',
        why: 'post-sas',
        because: 'Rows 1 and 2 give two pairs of sides, and angle {A} from row 3 sits between them in each triangle.',
        ask: {
          note: 'You now have two pairs of sides and the angle between them. Which statement do those facts give you?',
          offers: [
            { say: '△{ABE} ≅ △{ADC}', is: 'false', trap: ORDER, witness: 'That order matches {B} with {D} and {E} with {C}. Look at which sides rows 1 and 2 pair up, and at the corners where those sides end.' },
            { say: '∠{ABE} ≅ ∠{ACD}', is: 'true' },
            { say: '{BE} ≅ {BC}', is: 'false' },
          ],
        },
      },
      { say: '∠{ABE} ≅ ∠{ACD}', why: 'thm-cpctc', because: 'Row 4 matches {B} with {C}, so the angles at those two corners match.' },
    ],
    place: (rng) => {
      const A = at(0, u(rng, 4.2, 5.4))
      const w = u(rng, 2, 2.9)
      const B = at(-w, 0)
      const C = at(w, 0)
      const t = cut(rng, 0.36, 0.68)
      return { A, B, C, D: mix(A, B, t), E: mix(A, C, t) }
    },
    segments: ['AB', 'AC', 'BE', 'CD'],
    ticks: [['AD', 1], ['AE', 1]],
    words: 'Segments {AB} and {AC} meet at {A}. Point {D} is on {AB} and point {E} is on {AC}. Segments {BE} and {CD} are drawn, and they cross. {AD} and {AE} have one tick each.',
    triangles: ['ABE', 'ACD'],
    corners: { A: 'BAC' },
  },
  {
    id: 'shared-base',
    names: 'ABCD',
    plan: LATER_RULE_IDS.overlap,
    given: ['∠{ABC} ≅ ∠{DCB}', '{AB} ≅ {DC}'],
    prove: '{AC} ≅ {DB}',
    rows: [
      { say: '∠{ABC} ≅ ∠{DCB}', why: 'given', because: GIVEN },
      { say: '{AB} ≅ {DC}', why: 'given', because: GIVEN },
      { say: '{BC} ≅ {BC}', why: 'cong-refl', because: 'Both triangles have {BC} as a side, so it is congruent to itself.' },
      {
        say: '△{ABC} ≅ △{DCB}',
        why: 'post-sas',
        because: 'Rows 2 and 3 give two pairs of sides, and the angles in row 1 sit between them.',
        ask: {
          note: 'You now have two pairs of sides and the angle between them. Which statement do those facts give you?',
          offers: [
            { say: '△{ABC} ≅ △{DBC}', is: 'false', trap: ORDER, witness: 'That order matches {B} with itself and {C} with itself. Look at which corner of each triangle holds the angle from row 1.' },
            { say: '{AC} ≅ {DB}', is: 'true' },
            { say: '{AB} ≅ {AC}', is: 'false' },
          ],
        },
      },
      { say: '{AC} ≅ {DB}', why: 'thm-cpctc', because: 'Row 4 matches {A} with {D} and {C} with {B}, so the sides joining those corners match.' },
    ],
    place: (rng) => {
      const b = u(rng, 4.6, 6)
      const A = polar(u(rng, 2.6, 3.6), u(rng, 58, 78))
      return { A, B: at(0, 0), C: at(b, 0), D: at(b - A.x, A.y) }
    },
    segments: ['AB', 'BC', 'CD', 'AC', 'BD'],
    ticks: [['AB', 1], ['CD', 1]],
    arcs: [['ABC', 1], ['DCB', 1]],
    words: 'Triangles {ABC} and {DCB} overlap on the side {BC}, and segments {AC} and {BD} cross. {AB} and {DC} have one tick each. Angles {ABC} and {DCB} have one arc each.',
    triangles: ['ABC', 'DCB'],
  },
  {
    id: 'two-pairs',
    names: 'ABCDE',
    plan: LATER_RULE_IDS.twoPairs,
    given: ['{AB} ≅ {AC}', '{BD} ≅ {CD}'],
    setup: 'In the figure, {E} is on {AD}.',
    prove: '{BE} ≅ {CE}',
    rows: [
      { say: '{AB} ≅ {AC}', why: 'given', because: GIVEN },
      { say: '{BD} ≅ {CD}', why: 'given', because: GIVEN },
      { say: '{AD} ≅ {AD}', why: 'cong-refl', because: 'The two large triangles share side {AD}, so it is congruent to itself.' },
      { say: '△{ABD} ≅ △{ACD}', why: 'post-sss', because: 'Rows 1, 2 and 3 give three pairs of sides.' },
      {
        say: '∠{BAE} ≅ ∠{CAE}',
        why: 'thm-cpctc',
        because: 'These are the angles at {A} in the two large triangles, and row 4 matches {A} with itself.',
        ask: {
          note: 'Row 4 says the two large triangles are congruent. Which statement follows from that in one step?',
          offers: [
            { say: '∠{BAE} ≅ ∠{ACD}', is: 'false', trap: ORDER, witness: 'That pairs the angle at {A} with the angle at {C}. The order of the letters in row 4 does not match those two corners.' },
            { say: '{BE} ≅ {CE}', is: 'true' },
            { say: '{AE} ≅ {ED}', is: 'false' },
          ],
        },
      },
      { say: '{AE} ≅ {AE}', why: 'cong-refl', because: 'The two small triangles share side {AE}, so it is congruent to itself.' },
      { say: '△{ABE} ≅ △{ACE}', why: 'post-sas', because: 'Rows 1 and 6 give two pairs of sides, and the angles in row 5 sit between them.' },
      { say: '{BE} ≅ {CE}', why: 'thm-cpctc', because: 'Row 7 matches {B} with {C} and {E} with itself, so these two sides match.' },
    ],
    place: (rng) => {
      const w = u(rng, 2, 2.8)
      const x = u(rng, 1.8, 2.8)
      const d = u(rng, 6, 7.6)
      return { A: at(0, 0), B: at(x, w), C: at(x, -w), D: at(d, 0), E: at(d * cut(rng, 0.3, 0.72), 0) }
    },
    segments: ['AB', 'AC', 'BD', 'CD', 'AD', 'BE', 'CE'],
    ticks: [['AB', 1], ['AC', 1], ['BD', 2], ['CD', 2]],
    words: 'Triangles {ABD} and {ACD} lie on opposite sides of {AD}. Point {E} is on {AD}, and segments {BE} and {CE} are drawn. {AB} and {AC} have one tick each. {BD} and {CD} have two ticks each.',
    triangles: ['ABD', 'ACD', 'ABE', 'ACE'],
  },
  {
    id: 'perp-bisector',
    names: 'ABC',
    plan: LATER_RULE_IDS.perp,
    given: ['M is the midpoint of {BC}', '{AM} ⊥ {BC}'],
    prove: '{AB} ≅ {AC}',
    rows: [
      { say: 'M is the midpoint of {BC}', why: 'given', because: GIVEN },
      { say: '{AM} ⊥ {BC}', why: 'given', because: GIVEN },
      { say: '{BM} ≅ {CM}', why: 'def-midpoint', because: 'Row 1 says that M cuts {BC} into two congruent halves.' },
      {
        say: '∠{AMB} ≅ ∠{AMC}',
        why: 'thm-perp-adj',
        also: 'thm-right-cong',
        because: 'The lines in row 2 make right angles at M, and these are the two on either side of {AM}.',
        ask: {
          note: 'Row 2 says that two lines are perpendicular. Which statement follows from that row alone?',
          offers: [
            { say: '∠{ABM} ≅ ∠{AMC}', is: 'false' },
            { say: '{AB} ≅ {AC}', is: 'true' },
            { say: '{AM} ≅ {BM}', is: 'false' },
          ],
        },
      },
      { say: '{AM} ≅ {AM}', why: 'cong-refl', because: 'Both triangles have {AM} as a side, so it is congruent to itself.' },
      { say: '△{AMB} ≅ △{AMC}', why: 'post-sas', rightAngle: true, because: 'Rows 3 and 5 give two pairs of sides, and the angles in row 4 sit between them.' },
      { say: '{AB} ≅ {AC}', why: 'thm-cpctc', because: 'Row 6 matches {A} with itself and {B} with {C}, so these two sides match.' },
    ],
    place: (rng) => {
      const w = u(rng, 2.2, 3.2)
      return { A: at(0, u(rng, 3.6, 5.2)), B: at(-w, 0), C: at(w, 0), M: at(0, 0) }
    },
    segments: ['AB', 'AC', 'BC', 'AM'],
    rights: ['AMB'],
    words: 'Triangle {ABC} with M on {BC}. Segment {AM} is drawn, and there is a right-angle square at M.',
    triangles: ['AMB', 'AMC', 'ABC'],
    rightTriangles: ['AMB', 'AMC'],
  },
  {
    id: 'cong-to-parallel',
    names: 'ABCDE',
    plan: LATER_RULE_IDS.converse,
    given: ['{AE} ≅ {CE}', '{BE} ≅ {DE}'],
    setup: 'In the figure, {AC} and {BD} meet at {E}.',
    prove: '{AB} ∥ {CD}',
    rows: [
      { say: '{AE} ≅ {CE}', why: 'given', because: GIVEN },
      { say: '{BE} ≅ {DE}', why: 'given', because: GIVEN },
      { say: '∠{AEB} ≅ ∠{CED}', why: 'thm-vertical', because: '{AC} and {BD} cross at {E}, and these two angles are across from each other.' },
      { say: '△{AEB} ≅ △{CED}', why: 'post-sas', because: 'Rows 1 and 2 give two pairs of sides, and the angles in row 3 sit between them.' },
      {
        say: '∠{BAE} ≅ ∠{DCE}',
        why: 'thm-cpctc',
        because: 'Row 4 matches {A} with {C}, so the angles at those two corners match.',
        ask: {
          note: 'Row 4 says the two triangles are congruent. Which statement follows from that in one step?',
          offers: [
            { say: '∠{BAE} ≅ ∠{CDE}', is: 'false', trap: ORDER, witness: 'That pairs the angle at {A} with the angle at {D}. The order of the letters in row 4 does not match those two corners.' },
            { say: '{AB} ∥ {CD}', is: 'true' },
            { say: '{AE} ≅ {BE}', is: 'false' },
          ],
        },
      },
      { say: '{AB} ∥ {CD}', why: 'thm-alt-int-conv', because: 'The angles in row 5 are on opposite sides of {AC} and between the two lines. They are congruent, so the lines are parallel.' },
    ],
    place: (rng) => {
      const A = polar(u(rng, 2.9, 3.8), u(rng, 8, 24))
      const B = polar(u(rng, 1.8, 2.5), u(rng, 98, 128))
      return { A, B, C: times(A, -1), D: times(B, -1), E: at(0, 0) }
    },
    segments: ['AC', 'BD', 'AB', 'CD'],
    ticks: [['AE', 1], ['CE', 1], ['BE', 2], ['DE', 2]],
    words: 'Segments {AC} and {BD} cross at {E}, and segments {AB} and {CD} are drawn. {AE} and {CE} have one tick each. {BE} and {DE} have two ticks each.',
    triangles: ['AEB', 'CED'],
  },
  {
    id: 'isosceles-asa',
    names: 'ABCDE',
    plan: LATER_RULE_IDS.base,
    given: ['{AB} ≅ {AC}', '∠{BAD} ≅ ∠{CAE}'],
    setup: 'In the figure, {B}, {D}, {E} and {C} lie on a line in that order.',
    prove: '{AD} ≅ {AE}',
    rows: [
      { say: '{AB} ≅ {AC}', why: 'given', because: GIVEN },
      { say: '∠{BAD} ≅ ∠{CAE}', why: 'given', because: GIVEN },
      {
        say: '∠{B} ≅ ∠{C}',
        why: 'thm-isos',
        because: 'Row 1 gives two congruent sides of the large triangle, and these are the angles across from them.',
        ask: {
          note: 'Row 1 says that two sides of the large triangle are congruent. Which statement follows from that in one step?',
          offers: [
            { say: '∠{B} ≅ ∠{BAC}', is: 'false', trap: 'geo_base_angles_wrong_vertex', witness: 'Angle {BAC} is the one between the two congruent sides. The angles that match are the ones across from those sides.' },
            { say: '{AD} ≅ {AE}', is: 'true' },
            { say: '{BD} ≅ {DE}', is: 'false' },
          ],
        },
      },
      { say: '△{ABD} ≅ △{ACE}', why: 'post-asa', because: 'Rows 2 and 3 give two pairs of angles, and the sides in row 1 sit between them.' },
      { say: '{AD} ≅ {AE}', why: 'thm-cpctc', because: 'Row 4 matches {A} with itself and {D} with {E}, so these two sides match.' },
    ],
    place: (rng) => {
      const w = u(rng, 3, 3.9)
      const x = w * u(rng, 0.2, 0.55)
      return { A: at(0, u(rng, 3.8, 4.9)), B: at(-w, 0), C: at(w, 0), D: at(-x, 0), E: at(x, 0) }
    },
    segments: ['AB', 'AC', 'BC', 'AD', 'AE'],
    ticks: [['AB', 1], ['AC', 1]],
    arcs: [['BAD', 1], ['CAE', 1]],
    words: 'Triangle {ABC}. Points {D} and {E} are on {BC}, with {D} nearer {B}. Segments {AD} and {AE} are drawn. {AB} and {AC} have one tick each. Angles {BAD} and {CAE} have one arc each.',
    triangles: ['ABD', 'ACE', 'ABC'],
    corners: { B: 'ABC', C: 'ACB' },
  },
]

export const QUAD_SKELETONS: readonly Skeleton[] = [
  {
    id: 'pgram-corners',
    names: 'ABCDEF',
    plan: LATER_RULE_IDS.factsTests,
    given: ['{ABCD} is a parallelogram', '{AE} ≅ {CF}'],
    setup: 'In the figure, {E} is on {AB} and {F} is on {CD}.',
    prove: '{DE} ≅ {BF}',
    rows: [
      { say: '{ABCD} is a parallelogram', why: 'given', because: GIVEN },
      { say: '{AE} ≅ {CF}', why: 'given', because: GIVEN },
      { say: '{AD} ≅ {CB}', why: 'thm-pgm-sides', because: 'These sides are across from each other in the parallelogram of row 1.' },
      {
        say: '∠{A} ≅ ∠{C}',
        why: 'thm-pgm-angles',
        because: 'These corners are across from each other in the parallelogram of row 1.',
        ask: {
          note: 'Row 1 says that {ABCD} is a parallelogram. Which statement follows from that in one step?',
          offers: [
            { say: '∠{A} ≅ ∠{ABC}', is: 'false', trap: 'geo_consecutive_angles_equal', witness: 'Those two angles are at the two ends of side {AB}, so they are next to each other in the parallelogram.' },
            { say: '△{ADE} ≅ △{CBF}', is: 'true' },
            { say: '{AD} ≅ {AB}', is: 'false' },
          ],
        },
      },
      { say: '△{ADE} ≅ △{CBF}', why: 'post-sas', because: 'Rows 2 and 3 give two pairs of sides, and the angles in row 4 sit between them.' },
      { say: '{DE} ≅ {BF}', why: 'thm-cpctc', because: 'Row 5 matches {D} with {B} and {E} with {F}, so these two sides match.' },
    ],
    place: (rng) => {
      const q = parallelogram(rng)
      const t = cut(rng, 0.28, 0.66)
      return { ...pick(q, 'ABCD'), E: mix(q.A, q.B, t), F: mix(q.C, q.D, t) }
    },
    segments: ['AB', 'BC', 'CD', 'DA', 'DE', 'BF'],
    ticks: [['AE', 1], ['CF', 1]],
    words: 'Quadrilateral {ABCD}. Point {E} is on {AB} and point {F} is on {CD}. Segments {DE} and {BF} are drawn. {AE} and {CF} have one tick each.',
    triangles: ['ADE', 'CBF'],
    corners: { A: 'DAB', C: 'BCD' },
  },
  {
    id: 'pgram-center',
    names: 'ABCDEF',
    plan: LATER_RULE_IDS.factsTests,
    given: ['{ABCD} is a parallelogram'],
    setup: 'In the figure, the diagonals meet at M, and a line through M meets {AB} at {E} and {CD} at {F}.',
    prove: '{ME} ≅ {MF}',
    rows: [
      { say: '{ABCD} is a parallelogram', why: 'given', because: GIVEN },
      { say: '{AB} ∥ {CD}', why: 'def-pgm', because: 'A parallelogram has two pairs of parallel sides, and this is one of the pairs.' },
      { say: '∠{EAM} ≅ ∠{FCM}', why: 'thm-alt-int', because: 'The lines in row 2 are parallel, and {AC} crosses both. These angles are between the lines, on opposite sides of {AC}.' },
      {
        say: '{AM} ≅ {CM}',
        why: 'thm-pgm-diag',
        because: 'M is where the diagonals of the parallelogram cross, so it cuts {AC} in half.',
        ask: {
          note: 'Row 1 says that {ABCD} is a parallelogram. Which statement follows from that in one step?',
          offers: [
            { say: '{AM} ≅ {BM}', is: 'false', trap: 'geo_diagonals_assumed_congruent', witness: '{AM} is half of one diagonal and {BM} is half of the other. The two diagonals of a parallelogram do not have to be the same length.' },
            { say: '{ME} ≅ {MF}', is: 'true' },
            { say: '{AE} ≅ {BE}', is: 'false' },
          ],
        },
      },
      { say: '∠{AME} ≅ ∠{CMF}', why: 'thm-vertical', because: '{AC} and {EF} cross at M, and these two angles are across from each other.' },
      { say: '△{AME} ≅ △{CMF}', why: 'post-asa', because: 'Rows 3 and 5 give two pairs of angles, and the sides in row 4 sit between them.' },
      { say: '{ME} ≅ {MF}', why: 'thm-cpctc', because: 'Row 6 matches M with itself and {E} with {F}, so these two sides match.' },
    ],
    place: (rng) => {
      // Three lines cross at M. With {BD} this steep there is room for its letter beside them.
      const A = at(0, 0)
      const B = at(u(rng, 3.8, 4.7), 0)
      const h = u(rng, 3.8, 4.7)
      const D = at(B.x - h * Math.tan((u(rng, 9, 16) * Math.PI) / 180), h)
      const C = plus(B, D)
      const q = { A, B, C, D, M: mix(A, C, 0.5) }
      const E = mix(q.A, q.B, cut(rng, 0.25, 0.8))
      return { ...q, E, F: plus(q.M, plus(q.M, times(E, -1))) }
    },
    segments: ['AB', 'BC', 'CD', 'DA', 'AC', 'BD', 'EF'],
    words: 'Quadrilateral {ABCD} with its diagonals, which cross at M. Segment {EF} passes through M, with {E} on {AB} and {F} on {CD}. Nothing is marked.',
    triangles: ['AME', 'CMF'],
  },
  {
    id: 'test-one-pair',
    names: 'ABCD',
    plan: LATER_RULE_IDS.factsTests,
    given: ['∠{BAC} ≅ ∠{DCA}', '{AB} ≅ {CD}'],
    prove: '{ABCD} is a parallelogram',
    rows: [
      { say: '∠{BAC} ≅ ∠{DCA}', why: 'given', because: GIVEN },
      { say: '{AB} ≅ {CD}', why: 'given', because: GIVEN },
      {
        say: '{AB} ∥ {CD}',
        why: 'thm-alt-int-conv',
        because: 'The angles in row 1 are on opposite sides of {AC}, between these two lines. They are congruent, so the lines are parallel.',
        ask: {
          note: 'Look at the two congruent angles in row 1 and the lines that make them. Which statement do they give you?',
          offers: [
            { say: '{AD} ∥ {BC}', is: 'true' },
            { say: '{ABCD} is a parallelogram', is: 'true' },
            { say: '{AD} ≅ {AC}', is: 'false' },
          ],
        },
      },
      { say: '{ABCD} is a parallelogram', why: 'thm-test-pair', because: 'Row 2 says {AB} and {CD} are congruent, and row 3 says they are parallel. One pair of sides with both is enough.' },
    ],
    place: (rng) => pick(parallelogram(rng), 'ABCD'),
    segments: ['AB', 'BC', 'CD', 'DA', 'AC'],
    ticks: [['AB', 1], ['CD', 1]],
    arcs: [['BAC', 1], ['DCA', 1]],
    words: 'Quadrilateral {ABCD} with diagonal {AC}. {AB} and {CD} have one tick each. Angles {BAC} and {DCA} have one arc each.',
    triangles: ['ABC', 'CDA'],
  },
  {
    id: 'test-diagonals',
    names: 'ABCD',
    plan: LATER_RULE_IDS.factsTests,
    given: ['△{ABM} ≅ △{CDM}'],
    setup: 'In the figure, {AC} and {BD} meet at M.',
    prove: '{ABCD} is a parallelogram',
    rows: [
      { say: '△{ABM} ≅ △{CDM}', why: 'given', because: GIVEN },
      { say: '{AM} ≅ {CM}', why: 'thm-cpctc', because: 'Row 1 matches {A} with {C} and M with itself, so these two sides match.' },
      {
        say: '{BM} ≅ {DM}',
        why: 'thm-cpctc',
        because: 'Row 1 matches {B} with {D} and M with itself, so these two sides match.',
        ask: {
          note: 'Row 1 says that two triangles are congruent. Which statement follows from that in one step?',
          offers: [
            { say: '{BM} ≅ {CM}', is: 'false', trap: ORDER, witness: 'That pairs {BM} with {CM}. The order of the letters in row 1 does not match those two sides.' },
            { say: '{ABCD} is a parallelogram', is: 'true' },
            { say: '{AM} ≅ {BM}', is: 'false' },
          ],
        },
      },
      { say: '{ABCD} is a parallelogram', why: 'thm-test-diag', because: 'Rows 2 and 3 say that M cuts {AC} in half and cuts {BD} in half.' },
    ],
    place: (rng) => parallelogram(rng),
    segments: ['AB', 'BC', 'CD', 'DA', 'AC', 'BD'],
    words: 'Quadrilateral {ABCD}. Segments {AC} and {BD} cross at M. Nothing is marked.',
    triangles: ['ABM', 'CDM'],
  },
  {
    id: 'rect-diagonals',
    names: 'ABCD',
    plan: LATER_RULE_IDS.special,
    given: ['{ABCD} is a rectangle'],
    prove: '{AC} ≅ {DB}',
    rows: [
      { say: '{ABCD} is a rectangle', why: 'given', because: GIVEN },
      { say: '{AB} ≅ {DC}', why: 'thm-pgm-sides', because: 'A rectangle is a parallelogram, and these two sides are across from each other.' },
      { say: '∠{ABC} is a right angle', why: 'def-rect', because: 'A rectangle has four right angles, and this is the one at {B}.' },
      { say: '∠{DCB} is a right angle', why: 'def-rect', because: 'A rectangle has four right angles, and this is the one at {C}.' },
      { say: '∠{ABC} ≅ ∠{DCB}', why: 'thm-right-cong', because: 'Rows 3 and 4 say that each one is a right angle, so they have the same measure.' },
      { say: '{BC} ≅ {BC}', why: 'cong-refl', because: 'Both triangles have {BC} as a side, so it is congruent to itself.' },
      {
        say: '△{ABC} ≅ △{DCB}',
        why: 'post-sas',
        rightAngle: true,
        because: 'Rows 2 and 6 give two pairs of sides, and the angles in row 5 sit between them.',
        ask: {
          note: 'You now have two pairs of sides and the angle between them. Which statement do those facts give you?',
          offers: [
            { say: '△{ABC} ≅ △{DBC}', is: 'false', trap: ORDER, witness: 'That order matches {B} with itself and {C} with itself. Look at which corner of each triangle holds its right angle.' },
            { say: '{AC} ≅ {DB}', is: 'true' },
            { say: '{AB} ≅ {BC}', is: 'false' },
          ],
        },
      },
      { say: '{AC} ≅ {DB}', why: 'thm-cpctc', because: 'Row 7 matches {A} with {D} and {C} with {B}, so the sides joining those corners match.' },
    ],
    place: (rng) => {
      const w = u(rng, 5, 6.4)
      const h = u(rng, 2.8, 4)
      const tall = rng.chance(0.5)
      const [x, y] = tall ? [h, w] : [w, h]
      return { A: at(0, 0), B: at(x, 0), C: at(x, y), D: at(0, y) }
    },
    segments: ['AB', 'BC', 'CD', 'DA', 'AC', 'BD'],
    rights: ['DAB', 'ABC', 'BCD', 'CDA'],
    words: 'Quadrilateral {ABCD} with a right-angle square at each corner. Segments {AC} and {BD} are drawn, and they cross.',
    triangles: ['ABC', 'DCB'],
    rightTriangles: ['ABC', 'DCB'],
  },
  {
    id: 'rhombus-diagonals',
    names: 'ABCD',
    plan: LATER_RULE_IDS.special,
    given: ['{ABCD} is a rhombus'],
    setup: 'In the figure, the diagonals meet at M.',
    prove: '{AC} ⊥ {BD}',
    rows: [
      { say: '{ABCD} is a rhombus', why: 'given', because: GIVEN },
      { say: '{AB} ≅ {AD}', why: 'def-rhombus', because: 'All four sides of a rhombus are congruent, and these are two of them.' },
      {
        say: '{BM} ≅ {DM}',
        why: 'thm-pgm-diag',
        because: 'A rhombus is a parallelogram, so M cuts each diagonal in half. These are the halves of {BD}.',
        ask: {
          note: 'Row 1 gives you a rhombus, and every rhombus is a parallelogram. Which statement follows from that in one step?',
          offers: [
            { say: '{AM} ≅ {BM}', is: 'false', trap: 'geo_diagonals_assumed_congruent', witness: '{AM} is half of one diagonal and {BM} is half of the other. The two diagonals of a rhombus do not have to be the same length.' },
            { say: '△{ABM} ≅ △{ADM}', is: 'true' },
            { say: '{AC} ≅ {BD}', is: 'false', trap: 'geo_diagonals_assumed_congruent', witness: 'Those are the two whole diagonals. Nothing about a rhombus makes one as long as the other.' },
          ],
        },
      },
      { say: '{AM} ≅ {AM}', why: 'cong-refl', because: 'Both triangles have {AM} as a side, so it is congruent to itself.' },
      { say: '△{ABM} ≅ △{ADM}', why: 'post-sss', rightAngle: true, because: 'Rows 2, 3 and 4 give three pairs of sides.' },
      { say: '∠{AMB} ≅ ∠{AMD}', why: 'thm-cpctc', because: 'Row 5 matches M with itself, so the angles at M in the two triangles match.' },
      { say: '{AC} ⊥ {BD}', why: 'thm-adj-perp', because: 'The angles in row 6 are next to each other and make a straight angle. They are congruent, so each one is a right angle.' },
    ],
    place: (rng) => {
      const a = u(rng, 3, 3.9)
      const b = u(rng, 1.8, 2.5)
      const [x, y] = rng.chance(0.5) ? [a, b] : [b, a]
      return { A: at(-x, 0), B: at(0, y), C: at(x, 0), D: at(0, -y), M: at(0, 0) }
    },
    segments: ['AB', 'BC', 'CD', 'DA', 'AC', 'BD'],
    words: 'Quadrilateral {ABCD} with its diagonals, which cross at M. Nothing is marked.',
    triangles: ['ABM', 'ADM'],
    rightTriangles: ['ABM', 'ADM'],
  },
]

export const SIMILAR_SKELETONS: readonly Skeleton[] = [
  {
    id: 'sim-parallel',
    names: 'ABCDE',
    plan: LATER_RULE_IDS.similar,
    given: ['{DE} ∥ {BC}'],
    setup: 'In the figure, {D} is on {AB} and {E} is on {AC}.',
    prove: '{AD}/{AB} = {AE}/{AC}',
    rows: [
      { say: '{DE} ∥ {BC}', why: 'given', because: GIVEN },
      { say: '∠{ADE} ≅ ∠{ABC}', why: 'post-corr', because: '{AB} crosses the two parallel lines, and these angles sit in the same position at the two crossings.' },
      { say: '∠{A} ≅ ∠{A}', why: 'cong-refl', because: 'Angle {A} is a corner of both triangles, so it is congruent to itself.' },
      {
        say: '△{ADE} ~ △{ABC}',
        why: 'post-aa',
        because: 'Rows 2 and 3 give two pairs of congruent angles: {D} goes with {B}, and {A} goes with itself.',
        ask: {
          note: 'You now have two pairs of congruent angles. Which statement follows from them in one step?',
          offers: [
            { say: '△{ADE} ~ △{ACB}', is: 'false', trap: ORDER, witness: 'That order matches {D} with {C} and {E} with {B}. Look at which corners the angles in row 2 sit at.' },
            { say: '{AD}/{AB} = {AE}/{AC}', is: 'true' },
            { say: '{AD}/{DB} = {DE}/{BC}', is: 'false', trap: 'geo_part_over_whole', witness: '{AD}/{DB} compares the two pieces of one side. {DE}/{BC} compares a side of the small triangle with a side of the large one. Those are two different kinds of ratio.' },
          ],
        },
      },
      { say: '{AD}/{AB} = {AE}/{AC}', why: 'sim-sides', because: 'Row 4 matches {AD} with {AB} and {AE} with {AC}, so those two ratios are equal.' },
    ],
    place: (rng) => {
      const A = at(u(rng, 1, 2.4), u(rng, 3.8, 4.8))
      const B = at(0, 0)
      const C = at(u(rng, 5, 6.4), 0)
      const t = cut(rng, 0.36, 0.66)
      return { A, B, C, D: mix(A, B, t), E: mix(A, C, t) }
    },
    segments: ['AB', 'AC'],
    parallel: ['DE', 'BC'],
    words: 'Triangle {ABC}. Point {D} is on {AB} and point {E} is on {AC}. Lines {DE} and {BC} have one arrow each.',
    triangles: ['ADE', 'ABC'],
    corners: { A: 'BAC' },
  },
  {
    id: 'sim-bowtie',
    names: 'ABCDE',
    plan: LATER_RULE_IDS.similar,
    given: ['{AB} ∥ {CD}'],
    setup: 'In the figure, {AD} and {BC} meet at {E}.',
    prove: '{AE} · {CE} = {BE} · {DE}',
    rows: [
      { say: '{AB} ∥ {CD}', why: 'given', because: GIVEN },
      // Three letters: the parallel lines run on past {A} and {D}, so one letter would name two angles.
      { say: '∠{BAE} ≅ ∠{CDE}', why: 'thm-alt-int', because: '{AD} crosses the two parallel lines. These angles are between the lines, on opposite sides of {AD}.' },
      { say: '∠{AEB} ≅ ∠{DEC}', why: 'thm-vertical', because: '{AD} and {BC} cross at {E}, and these two angles are across from each other.' },
      { say: '△{AEB} ~ △{DEC}', why: 'post-aa', because: 'Rows 2 and 3 give two pairs of congruent angles: {A} goes with {D}, and {E} goes with itself.' },
      {
        say: '{AE}/{DE} = {BE}/{CE}',
        why: 'sim-sides',
        because: 'Row 4 matches {AE} with {DE} and {BE} with {CE}, so those two ratios are equal.',
        ask: {
          note: 'Row 4 says the two triangles are similar. Which statement follows from that in one step?',
          offers: [
            { say: '{AE}/{CE} = {BE}/{DE}', is: 'false', trap: ORDER, witness: 'That puts {AE} over {CE}. The order of the letters in row 4 does not match those two sides.' },
            { say: '{AE} · {CE} = {BE} · {DE}', is: 'true' },
            { say: '{AE}/{DE} = {CE}/{BE}', is: 'false', trap: 'geo_one_ratio_inverted', witness: 'The first ratio starts with a side of the triangle that has corner {A}. The second ratio starts with a side of the other triangle.' },
          ],
        },
      },
      { say: '{AE} · {CE} = {BE} · {DE}', why: 'prop-cross', also: 'eq-mul', because: 'Multiply across in row 5: {AE} times {CE}, and {DE} times {BE}.' },
    ],
    place: (rng) => {
      const A = polar(u(rng, 2.8, 3.5), u(rng, 122, 144))
      const B = polar(u(rng, 2.2, 3), u(rng, 48, 66))
      const k = rng.chance(0.5) ? u(rng, 0.55, 0.78) : u(rng, 1.28, 1.7)
      // AB has to be parallel to CD whatever the two lengths are, so both arms use the same factor.
      return { A, B, C: times(B, -k), D: times(A, -k), E: at(0, 0) }
    },
    segments: ['AD', 'BC'],
    parallel: ['AB', 'CD'],
    words: 'Segments {AD} and {BC} cross at {E}. Lines {AB} and {CD} have one arrow each.',
    triangles: ['AEB', 'DEC'],
  },
  {
    id: 'sim-altitude',
    names: 'ABCD',
    plan: LATER_RULE_IDS.similar,
    given: ['∠{ACB} is a right angle', '{CD} ⊥ {AB}'],
    setup: 'In the figure, {D} is on {AB}.',
    prove: '{AC} · {AC} = {AB} · {AD}',
    rows: [
      { say: '∠{ACB} is a right angle', why: 'given', because: GIVEN },
      { say: '{CD} ⊥ {AB}', why: 'given', because: GIVEN },
      { say: '∠{ADC} is a right angle', why: 'def-perp', because: 'Perpendicular lines meet at right angles, and the lines in row 2 meet at {D}.' },
      { say: '∠{ACB} ≅ ∠{ADC}', why: 'thm-right-cong', because: 'Rows 1 and 3 say that each one is a right angle, so they have the same measure.' },
      { say: '∠{A} ≅ ∠{A}', why: 'cong-refl', because: 'Angle {A} is a corner of both triangles, so it is congruent to itself.' },
      {
        say: '△{ACB} ~ △{ADC}',
        why: 'post-aa',
        because: 'Rows 4 and 5 give two pairs of congruent angles: {C} goes with {D}, and {A} goes with itself.',
        ask: {
          note: 'You now have two pairs of congruent angles. Which statement follows from them in one step?',
          offers: [
            { say: '△{ACB} ~ △{ACD}', is: 'false', trap: ORDER, witness: 'That order matches {C} with itself and {B} with {D}. Look at which corner of each triangle holds its right angle.' },
            { say: '{AC}/{AD} = {AB}/{AC}', is: 'true' },
            { say: '△{ACB} ≅ △{ADC}', is: 'false', trap: 'geo_pf_congruent_for_similar', witness: 'Two pairs of congruent angles give two triangles the same shape. Nothing here says that they are the same size.' },
          ],
        },
      },
      { say: '{AC}/{AD} = {AB}/{AC}', why: 'sim-sides', because: 'Row 6 matches {AC} with {AD} and {AB} with {AC}, so those two ratios are equal.' },
      { say: '{AC} · {AC} = {AB} · {AD}', why: 'prop-cross', also: 'eq-mul', because: 'Multiply across in row 7: {AC} times {AC}, and {AD} times {AB}.' },
    ],
    place: (rng) => {
      const small = u(rng, 1.7, 2.4)
      const large = u(rng, 3.4, 4.6)
      const [p, q] = rng.chance(0.5) ? [small, large] : [large, small]
      return { A: at(-p, 0), B: at(q, 0), C: at(0, Math.sqrt(p * q)), D: at(0, 0) }
    },
    segments: ['AB', 'BC', 'CA', 'CD'],
    rights: ['ACB', 'ADC'],
    words: 'Triangle {ABC} with {D} on {AB}. Segment {CD} is drawn. There is a right-angle square at {C}, in angle {ACB}, and another at {D}.',
    triangles: ['ACB', 'ADC'],
    rightTriangles: ['ACB', 'ADC'],
    corners: { A: 'BAC' },
  },
  {
    id: 'sim-sas',
    names: 'ABCDE',
    plan: LATER_RULE_IDS.similar,
    given: ['{CA}/{CD} = {CB}/{CE}'],
    setup: 'In the figure, {AD} and {BE} meet at {C}.',
    prove: '{AB} ∥ {DE}',
    rows: [
      { say: '{CA}/{CD} = {CB}/{CE}', why: 'given', because: GIVEN },
      { say: '∠{ACB} ≅ ∠{DCE}', why: 'thm-vertical', because: '{AD} and {BE} cross at {C}, and these two angles are across from each other.' },
      { say: '△{ACB} ~ △{DCE}', why: 'thm-sas-sim', because: 'Row 1 gives two pairs of sides in proportion, and the angles in row 2 sit between them.' },
      {
        say: '∠{A} ≅ ∠{D}',
        why: 'sim-angles',
        because: 'Row 3 matches {A} with {D}, so the angles at those two corners match.',
        ask: {
          note: 'Row 3 says the two triangles are similar. Which statement follows from that in one step?',
          offers: [
            { say: '∠{A} ≅ ∠{E}', is: 'false', trap: ORDER, witness: 'That pairs the angle at {A} with the angle at {E}. The order of the letters in row 3 does not match those two corners.' },
            { say: '{AB} ∥ {DE}', is: 'true' },
            { say: '{AB} ≅ {DE}', is: 'false', trap: 'geo_pf_congruent_for_similar', witness: 'Row 3 gives the two triangles the same shape. Nothing here says that they are the same size, so matching sides do not have to be congruent.' },
          ],
        },
      },
      { say: '{AB} ∥ {DE}', why: 'thm-alt-int-conv', because: 'The angles in row 4 are on opposite sides of {AD}, between these two lines. They are congruent, so the lines are parallel.' },
    ],
    place: (rng) => {
      const A = polar(u(rng, 2.8, 3.6), u(rng, 126, 152))
      const B = polar(u(rng, 2.1, 2.9), u(rng, 52, 78))
      const k = rng.chance(0.5) ? u(rng, 0.55, 0.78) : u(rng, 1.28, 1.7)
      return { A, B, C: at(0, 0), D: times(A, -k), E: times(B, -k) }
    },
    segments: ['AD', 'BE', 'AB', 'DE'],
    words: 'Segments {AD} and {BE} cross at {C}, and segments {AB} and {DE} are drawn. Nothing is marked.',
    triangles: ['ACB', 'DCE'],
    corners: { A: 'BAD', D: 'ADE', E: 'BED' },
  },
  {
    id: 'sim-reverse',
    names: 'ABCDE',
    plan: LATER_RULE_IDS.similar,
    given: ['∠{ADE} ≅ ∠{ACB}'],
    setup: 'In the figure, {D} is on {AB} and {E} is on {AC}.',
    prove: '{AD} · {AB} = {AE} · {AC}',
    rows: [
      { say: '∠{ADE} ≅ ∠{ACB}', why: 'given', because: GIVEN },
      { say: '∠{A} ≅ ∠{A}', why: 'cong-refl', because: 'Angle {A} is a corner of both triangles, so it is congruent to itself.' },
      {
        say: '△{ADE} ~ △{ACB}',
        why: 'post-aa',
        because: 'Rows 1 and 2 give two pairs of congruent angles: {D} goes with {C}, and {A} goes with itself.',
        ask: {
          note: 'You now have two pairs of congruent angles. Which statement follows from them in one step?',
          offers: [
            { say: '△{ADE} ~ △{ABC}', is: 'false', trap: ORDER, witness: 'That order matches {D} with {B} and {E} with {C}. Look at which corners the angles in row 1 sit at.' },
            { say: '{AD}/{AC} = {AE}/{AB}', is: 'true' },
            { say: '{DE} ∥ {BC}', is: 'false' },
          ],
        },
      },
      { say: '{AD}/{AC} = {AE}/{AB}', why: 'sim-sides', because: 'Row 3 matches {AD} with {AC} and {AE} with {AB}, so those two ratios are equal.' },
      { say: '{AD} · {AB} = {AE} · {AC}', why: 'prop-cross', also: 'eq-mul', because: 'Multiply across in row 4: {AD} times {AB}, and {AC} times {AE}.' },
    ],
    place: (rng) => {
      const long = u(rng, 5, 5.8)
      const short = long * u(rng, 0.68, 0.84)
      const [ab, ac] = rng.chance(0.5) ? [long, short] : [short, long]
      const k = u(rng, 0.46, 0.64)
      const turn = u(rng, 48, 72)
      return { A: at(0, 0), B: at(ab, 0), C: polar(ac, turn), D: at(ac * k, 0), E: polar(ab * k, turn) }
    },
    segments: ['AB', 'AC', 'BC', 'DE'],
    arcs: [['ADE', 1], ['ACB', 1]],
    words: 'Triangle {ABC}. Point {D} is on {AB} and point {E} is on {AC}, and segment {DE} is drawn. Angles {ADE} and {ACB} have one arc each.',
    triangles: ['ADE', 'ACB'],
    corners: { A: 'BAC' },
  },
]
