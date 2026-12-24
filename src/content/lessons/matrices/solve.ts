/** mx.solve: two equations with Cramer's rule, and three equations as an augmented matrix that the calculator reduces. */
import { makePart, planOf } from '@/content/parts/build'
import { frac, gcd, sum, tex } from '@/content/parts/format'
import type { Part, PartChoice, PartsDraft, PartsTemplate, PartTrap } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { matrixCalc, oneLine, tiMath } from './calc'
import { det2, det2Slips, det2Tex, type Whole2 } from './det'
import { mxDet, mxOf, mxRref } from './mx'
import { augmentedTex, barsTex, boxesText, entry, grid } from './write'

const LETTERS = ['x', 'y', 'z'] as const
export type Letter = (typeof LETTERS)[number]

const show = (text: string): string => `$${tex(text).trim()}$`
const listed = (values: readonly (number | string)[]): string => `(${values.join(', ')})`

// --- Cramer's rule ----------------------------------------------------------------------------------------------

/** ax + by = p. */
export type Line = readonly [number, number, number]

export function cramerDraft(first: Line, second: Line): PartsDraft {
  const [[a, b, p], [c, d, s]] = [first, second]
  const whole: Whole2 = [[a, b], [c, d]]
  const forX: Whole2 = [[p, b], [s, d]]
  const forY: Whole2 = [[a, p], [c, s]]
  const [D, Dx, Dy] = [det2(whole), det2(forX), det2(forY)]
  const [x, y] = [Dx / D, Dy / D]
  const swapped = 'You put the constants into the other column, so the results for x and for y have changed places.'
  return {
    title: 'Cramer’s rule',
    prompt: 'Solve this system with Cramer’s rule.',
    display: [first, second].map((e) => show(`${sum([[e[0], 'x'], [e[1], 'y']])} = ${e[2]}`)),
    parts: [
      makePart(
        {
          id: 'a',
          label: 'D',
          ask: 'Find $D$, the determinant of the numbers in front of $x$ and $y$.',
          kind: 'exact',
          answer: `${D}`,
          hint: 'A determinant is one number. It can be negative.',
          nudge: 'Write the four numbers in front of the letters as a square, one row for each equation.',
          ruleCard: 'mx-det2',
          reveal: [`$D = ${barsTex(whole)} = ${det2Tex(whole)} = ${D}$`],
          wrongNote: 'Check that every number has kept its sign. Then work out the two diagonal products on their own before you combine them.',
        },
        det2Slips(whole),
      ),
      makePart(
        {
          id: 'b',
          label: 'The other two determinants',
          ask: 'Now find $D_x$ and $D_y$.',
          kind: 'boxes',
          layout: 'row',
          boxes: [
            { id: 'x', label: 'Dx', before: '$D_x =$' },
            { id: 'y', label: 'Dy', before: '$D_y =$' },
          ],
          answer: `${Dx}; ${Dy}`,
          hint: 'Fill in both boxes with whole numbers. They can be negative.',
          nudge: 'The constants on the right take the place of one column. The small letter tells you which one.',
          ruleCard: 'mx-cramer',
          reveal: [`$D_x = ${barsTex(forX)} = ${det2Tex(forX)} = ${Dx}$`, `$D_y = ${barsTex(forY)} = ${det2Tex(forY)} = ${Dy}$`],
          wrongNote: 'Write each new determinant out before you work it. Only one column changes, and the other stays as it was.',
        },
        [{ id: 'mx_cramer_column', answer: `${Dy}; ${Dx}`, witness: swapped }],
      ),
      makePart(
        {
          id: 'c',
          label: 'Solution',
          ask: 'Write the solution as $(x, y)$.',
          kind: 'point',
          as: 'point',
          answer: [`${x}`, `${y}`],
          nudge: 'You have three determinants. Which one do the other two get divided by?',
          ruleCard: 'mx-cramer',
          reveal: [`$x = \\dfrac{D_x}{D} = \\dfrac{${Dx}}{${D}} = ${x}$ and $y = \\dfrac{D_y}{D} = \\dfrac{${Dy}}{${D}} = ${y}$`],
          wrongNote: 'Put your two numbers back into both equations. If one of them fails, check the two divisions and their signs.',
        },
        [
          { id: 'mx_cramer_column', answer: listed([y, x]), witness: 'You gave the two numbers in the wrong order, with y in the place of x.' },
          { id: 'mx_cramer_upside', answer: listed([frac(D, Dx), frac(D, Dy)]), witness: 'You divided D by the other two determinants, so both fractions are upside down.' },
        ],
      ),
    ],
    countAfter: 'b',
    calc: matrixCalc({
      store: [
        { slot: 'A', rows: whole, why: 'The numbers in front of x and y. Type each entry, then ENTER, and use the (−) key for a negative number.' },
        { slot: 'B', rows: forX, why: 'The same matrix with the constants in the x-column.' },
        { slot: 'C', rows: forY, why: 'The same matrix with the constants in the y-column.' },
      ],
      run: [
        { title: 'Find x', ti: `${tiMath('1:det(')} → [B] ) ÷ det( [A] )`, ns: `det(${oneLine(forX)})/det(${oneLine(whole)})`, why: 'This is the first number of the solution.' },
        { title: 'Find y', ti: 'det( [C] ) ÷ det( [A] )', ns: `det(${oneLine(forY)})/det(${oneLine(whole)})`, why: 'This is the second number of the solution.' },
      ],
    }),
    params: { x, y, D, variant: 'Cramer' },
  }
}

// --- an augmented matrix ------------------------------------------------------------------------------------------

/** ax + by + cz = d. */
export type Row = readonly [number, number, number, number]

/** The equation as it is printed, with these letters moved to the right side. */
function equationText(row: Row, moved: readonly Letter[]): string {
  const left = sum(LETTERS.flatMap((v, i) => (moved.includes(v) ? [] : [[row[i]!, v] as const])))
  const across = LETTERS.flatMap((v, i) => (moved.includes(v) ? [[-row[i]!, v] as const] : []))
  const constant = [row[3], ''] as const
  // "3 + z", but "2z - 5": never a minus sign in front when it can be avoided.
  return `${left} = ${sum(row[3] < 0 && (across[0]?.[0] ?? 0) > 0 ? [...across, constant] : [constant, ...across])}`
}

const ORDINAL = ['first', 'second', 'third'] as const

const OUTCOMES: readonly PartChoice[] = [
  { id: 'one', text: 'Exactly one solution' },
  { id: 'none', text: 'No solution' },
  { id: 'many', text: 'Infinitely many solutions' },
]

/** A slip in one row, whatever stands in the others. */
const inRow = (row: number, entries: readonly (number | '*')[]): string => [0, 1, 2].map((i) => (i === row ? entries : ['*', '*', '*', '*']).join('; ')).join('; ')

function matrixSlips(rows: readonly Row[], moved: readonly (readonly Letter[])[]): PartTrap[] {
  const gaps = rows.flatMap((row, i): PartTrap[] => {
    const at = LETTERS.findIndex((_, j) => row[j] === 0)
    // With z missing, nothing slides: the gap is already at the end.
    if (at < 0 || at === 2) return []
    const slid = [row[0], row[1], row[2]].filter((_, j) => j !== at)
    return [{ id: 'mx_missing_zero', answer: inRow(i, [...slid, 0, row[3]]), witness: `In the ${ORDINAL[i]!} equation ${LETTERS[at]!} is missing, and you let the next number slide into its column.` }]
  })
  const signs = rows.flatMap((row, i) =>
    moved[i]!.map((v): PartTrap => {
      // The rest of the row has to be right: with all four signs turned, she moved everything the other way instead.
      const entries = LETTERS.map((w, j) => (w === v ? -row[j]! : row[j]!))
      return { id: 'term_across_sign', answer: inRow(i, [...entries, row[3]]), witness: `In the ${ORDINAL[i]!} equation, you copied the ${v}-term from the right side with the sign it has there.` }
    }),
  )
  return [...gaps, ...signs]
}

export function systemDraft(rows: readonly [Row, Row, Row], moved: readonly [readonly Letter[], readonly Letter[], readonly Letter[]]): PartsDraft {
  const M = mxOf(rows)
  const R = mxRref(M)
  const last = R[2]!
  const outcome = last[2]!.n !== 0 ? 'one' : last[3]!.n !== 0 ? 'none' : 'many'
  const tidy = rows.flatMap((row, i) => (moved[i]!.length > 0 ? [`the ${ORDINAL[i]!} equation becomes ${show(equationText(row, []))}`] : []))
  const solution = R.map((r) => entry(r[3]!))

  /** x or y in terms of z, read from its row; `s` is the sign the z-term gets on the other side. */
  const inZ = (i: 0 | 1, s: 1 | -1): string => sum([[[R[i]![3]!.n, R[i]![3]!.d], ''], [[-s * R[i]![2]!.n, R[i]![2]!.d], 'z']])
  const freePart = (id: string, i: 0 | 1): Part =>
    makePart(
      {
        id,
        label: `${LETTERS[i]} in terms of z`,
        ask: `Write $${LETTERS[i]}$ in terms of $z$.`,
        kind: 'expression',
        answer: inZ(i, 1),
        vars: ['z'],
        hint: 'Type a formula with z in it, like 43 − 47z.',
        nudge: `Turn the ${ORDINAL[i]!} row of the reduced matrix back into an equation. Which letters are in it?`,
        ruleCard: 'mx-free',
        reveal: [`The ${ORDINAL[i]!} row of the reduced matrix says ${show(`${sum([[1, LETTERS[i]!], [[R[i]![2]!.n, R[i]![2]!.d], 'z']])} = ${entry(R[i]![3]!)}`)}, so ${show(`${LETTERS[i]!} = ${inZ(i, 1)}`)}.`],
        wrongNote: `Write the row out as an equation in ${LETTERS[i]} and z first. Then solve it for ${LETTERS[i]}.`,
      },
      [{ id: 'mx_free_sign', answer: inZ(i, -1), witness: 'You moved the z-term to the other side and kept its sign.' }],
    )

  return {
    title: 'Three equations as a matrix',
    prompt: 'Solve this system with an augmented matrix.',
    display: rows.map((row, i) => show(equationText(row, moved[i]!))),
    parts: [
      makePart(
        {
          id: 'a',
          label: 'Augmented matrix',
          ask: 'Bring every letter to the left side and every plain number to the right. Then write the augmented matrix: one row for each equation, in the order given, with the columns $x$, $y$, $z$ and the constants.',
          ...grid(M),
          hint: 'Fill in every box.',
          nudge: 'Write the three equations under each other so that equal letters stand in one column. Are there any gaps?',
          ruleCard: 'mx-augmented',
          reveal: [
            `${tidy.length > 0 ? `With the letters on the left, ${tidy.join(', and ')}. ` : ''}Write zero for a missing letter, and one for a letter with no number in front.`,
            `$${augmentedTex(M)}$`,
          ],
          wrongNote: 'Take the equations in the order they are printed, one row for each, and say the letters in order: x, y, z. Write down the number in front of each letter, without multiplying a whole equation by anything or turning all of its signs around.',
        },
        matrixSlips(rows, moved),
      ),
      makePart(
        {
          id: 'b',
          label: 'Number of solutions',
          ask: `The calculator’s rref command turns the matrix into $${augmentedTex(R)}$. How many solutions does the system have?`,
          kind: 'choice',
          answer: outcome,
          choices: [...OUTCOMES],
          nudge: 'Read the last row as an equation. What does it say?',
          ruleCard: 'mx-rref',
          reveal: [
            outcome === 'one'
              ? 'Every row gives the value of one letter, so there is exactly one solution.'
              : outcome === 'none'
                ? `The last row says $0 = ${entry(last[3]!)}$. That is never true, so there is no solution.`
                : 'The last row says $0 = 0$. That is always true and tells you nothing about $z$, so there are infinitely many solutions.',
          ],
          wrongNote: 'Write the last row as an equation, with x, y and z. Is it true always, never, or for one value?',
        },
        [
          outcome === 'none' && { id: 'sy_none_as_infinite', answer: 'many', witness: 'You took the last row for a statement that is always true.' },
          outcome === 'many' && { id: 'sy_infinite_as_none', answer: 'none', witness: 'You took the last row for a statement that is never true.' },
        ],
      ),
      ...(outcome === 'one'
        ? [
            makePart({
              id: 'c',
              label: 'Solution',
              ask: 'Write the solution as $(x, y, z)$.',
              kind: 'point',
              as: 'point',
              answer: solution,
              hint: 'Type the three numbers in order with commas between them, like (43, −47, 43/2).',
              nudge: 'Turn each row of the reduced matrix back into an equation.',
              ruleCard: 'mx-rref',
              reveal: [`The three rows say $x = ${tex(solution[0]!)}$, $y = ${tex(solution[1]!)}$ and $z = ${tex(solution[2]!)}$.`],
              wrongNote: 'The value of each letter stands behind the bar, in the row where that letter has a one.',
            }),
          ]
        : outcome === 'many'
          ? [freePart('c', 0), freePart('d', 1)]
          : []),
    ],
    // How many parts follow would say how many solutions there are.
    countAfter: 'b',
    calc: matrixCalc({
      store: [{ slot: 'A', rows, why: 'One row for each equation, then its constant. A missing letter counts as 0. Use the (−) key for a negative number.' }],
      run: [{ title: 'Reduce it', ti: `${tiMath('B:rref(')} → [A] )`, ns: `rref(${oneLine(rows)})`, why: 'Read each row of the result as an equation, the last one first.' }],
    }),
    params: { outcome, matrix: boxesText(M), variant: 'row reduction' },
  }
}

// --- the draw -------------------------------------------------------------------------------------------------

function drawCramer(rng: Rng): PartsDraft | null {
  const coefficient = (): number => rng.intExcept(-6, 6, [0])
  const [x, y] = [rng.intExcept(-9, 9, [0]), rng.intExcept(-9, 9, [0])]
  if (x === y || (Math.abs(x) === 1 && Math.abs(y) === 1)) return null
  const line = (front: number): Line => {
    const [a, b] = [front, coefficient()]
    return [a, b, a * x + b * y]
  }
  const lines = [line(rng.int(1, 6)), line(rng.chance(0.3) ? -rng.int(1, 6) : rng.int(1, 6))] as const
  const D = det2([[lines[0][0], lines[0][1]], [lines[1][0], lines[1][1]]])
  if (Math.abs(D) < 2 || Math.abs(D) > 40 || Math.max(Math.abs(D * x), Math.abs(D * y)) > 200) return null
  // A minus sign all along an equation, or a common factor, is not how a book prints it.
  if (lines.some(([a, b, p]) => gcd(gcd(a, b), p) > 1 || (a < 0 && b < 0))) return null
  return cramerDraft(...lines)
}

type Three = [Row, Row, Row]

/** Three equations with one solution. One or two of them lack a letter, and at least one gap comes before z. */
function rowsWithOne(rng: Rng): Three | null {
  const point = [rng.int(-6, 6), rng.int(-6, 6), rng.int(-6, 6)]
  const early = rng.pick([0, 1])
  const gaps = rng.shuffle([early, rng.chance(0.4) ? rng.pick([0, 1, 2]) : null, null])
  const rows = gaps.map((gap) => {
    const c = [0, 1, 2].map((j) => (j === gap ? 0 : rng.intExcept(-4, 4, [0])))
    return [...c, c.reduce((t, v, j) => t + v * point[j]!, 0)] as unknown as Row
  }) as Three
  const D = mxDet(mxOf(rows.map((r) => r.slice(0, 3)))).n
  return D === 0 || point.filter((v) => v === 0).length > 1 ? null : rows
}

/** Three equations that hang together: x + pz = q and y + rz = s, and combinations of the two. With `off`, one of them contradicts. */
function rowsThatDepend(rng: Rng, contradict: boolean): Three | null {
  const [p, r] = [rng.intExcept(-4, 4, [0]), rng.intExcept(-4, 4, [0])]
  const [s, t] = [rng.intExcept(-8, 8, [0]), rng.intExcept(-8, 8, [0])]
  const small = (): number => rng.intExcept(-3, 3, [0])
  const mixes = [rng.chance(0.5) ? [1, 0] : [0, 1], [small(), small()], [small(), small()]] as const
  const [, m1, m2] = mixes
  if (m1[0]! * m2[1]! === m1[1]! * m2[0]!) return null
  const rows = mixes.map(([a, b]) => [a!, b!, a! * p + b! * r, a! * s + b! * t] as Row)
  if (contradict) {
    const i = rng.int(1, 2)
    const [a, b, c, d] = rows[i]!
    rows[i] = [a, b, c, d + rng.intExcept(-6, 6, [0])]
  }
  return rng.shuffle(rows) as Three
}

function drawSystem(rng: Rng, outcome: 'one' | 'none' | 'many'): PartsDraft | null {
  const rows = outcome === 'one' ? rowsWithOne(rng) : rowsThatDepend(rng, outcome === 'none')
  if (!rows) return null
  const full = rows.flatMap((r, i) => (r.slice(0, 3).every((v) => v !== 0) ? [i] : []))
  if (full.length === 0) return null
  // The letters that stand on the right side: never in an equation that has a gap, so that no equation gives a letter away, and
  // never x, or she may as well turn the whole equation around.
  const across = rng.shuffle(full).slice(0, rng.chance(0.35) ? 2 : 1)
  const moved = rows.map((_, i): Letter[] => (across.includes(i) ? [rng.pick(['z', 'z', 'y'] as const)] : [])) as [Letter[], Letter[], Letter[]]
  // The first term on the left is positive, mostly.
  const turned = rows.map((row, i): Row => {
    const front = row.find((v, j) => j < 3 && v !== 0 && !moved[i]!.includes(LETTERS[j]!))!
    const sign = front < 0 && !rng.chance(0.15) ? -1 : 1
    return row.map((v) => (v === 0 ? 0 : sign * v)) as unknown as Row
  }) as Three
  const large = turned.some((r) => r.slice(0, 3).some((v) => Math.abs(v) > 7) || Math.abs(r[3]) > 25)
  const gloomy = turned.some((r) => r.slice(0, 3).every((v) => v <= 0))
  return large || gloomy || turned.some((r) => r.reduce(gcd) > 1) ? null : systemDraft(turned, moved)
}

function draw(rng: Rng, seed: number): PartsDraft | null {
  const plan = planOf(seed, { cramer: 50, one: 25, none: 10, many: 15 })
  return plan === 'cramer' ? drawCramer(rng) : drawSystem(rng, plan)
}

export const SOLVE: PartsTemplate = {
  id: 'mx.solve',
  title: 'Solve with a matrix',
  description: 'Solve two equations with Cramer’s rule, or write three equations as an augmented matrix and read the reduced one.',
  draw,
}
