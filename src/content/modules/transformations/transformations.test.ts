import { describe, expect, it } from 'vitest'
import { generateProblem, MODULES } from '@/content'
import type { ProblemInstance } from '@/content/types'
import {
  describeAsInputs,
  equationMistakes,
  explicitFormula,
  gradeDescription,
  gradeEquation,
  gradeMappedPoint,
  hasUnfactoredForm,
  makeTransform,
  mappedPointMistakes,
  PARENTS,
  TRANSFORM_MISTAKE_KINDS,
  unfactoredConstant,
  ERROR_PATTERNS,
  type StepInput,
  type TransformMistakeKind,
  type TransformSpec,
} from '@/engine'
import { ratToString, type Rational } from '@/notation'
import type { RatLike } from '@/engine'
import { TR_PATTERN } from './patterns'

const SEEDS = 300

const DESCRIBE_KINDS: TransformMistakeKind[] = [
  'h_shift_reversed',
  'v_shift_reversed',
  'h_factor_inverted',
  'v_factor_inverted',
  'reflection_wrong_axis',
  'unfactored_shift',
  'missing_reflection',
  'missing_step',
  'extra_step',
  'shift_wrong_axis',
]
const POINT_KINDS: TransformMistakeKind[] = [
  'h_shift_reversed',
  'v_shift_reversed',
  'h_factor_inverted',
  'v_factor_inverted',
  'reflection_wrong_axis',
  'unfactored_shift',
  'missing_reflection',
  'h_order',
  'v_order',
  'factors_swapped',
]
const EQUATION_KINDS: TransformMistakeKind[] = [
  'h_shift_reversed',
  'v_shift_reversed',
  'h_factor_inverted',
  'v_factor_inverted',
  'reflection_wrong_axis',
  'unfactored_shift',
  'missing_reflection',
  'v_factor_inside',
  'v_shift_inside',
  'h_factor_outside',
]

function problems(template: string): ProblemInstance[] {
  return Array.from({ length: SEEDS }, (_, i) => generateProblem('transformations', template, i + 1))
}

function ans(p: ProblemInstance) {
  if (p.answer.type !== 'transformations') throw new Error(`${p.id} answer type ${p.answer.type}`)
  return p.answer
}

function specOf(p: ProblemInstance): TransformSpec {
  const a = ans(p)
  return makeTransform(a.parent, { a: a.a, b: a.b, h: a.h, k: a.k })
}

function flip(direction: 'left' | 'right' | 'up' | 'down'): 'left' | 'right' | 'up' | 'down' {
  if (direction === 'left') return 'right'
  if (direction === 'right') return 'left'
  if (direction === 'up') return 'down'
  return 'up'
}

/** The same number on the other axis: right 3 read as up 3, down 2 read as left 2. */
function turn(direction: 'left' | 'right' | 'up' | 'down'): 'left' | 'right' | 'up' | 'down' {
  if (direction === 'left') return 'down'
  if (direction === 'right') return 'up'
  if (direction === 'up') return 'right'
  return 'left'
}

function ratText(v: RatLike): string {
  if (typeof v === 'string') return v
  if (typeof v === 'number') return String(v)
  return ratToString(v as Rational)
}

function absText(spec: TransformSpec): string {
  const c = unfactoredConstant(spec)
  return ratToString(c.n < 0 ? { n: -c.n, d: c.d } : c)
}

describe('transformations registration', () => {
  it('sits under precalculus, right after Operations with functions', () => {
    const ids = MODULES.filter((m) => !m.subject).map((m) => m.id)
    expect(ids.indexOf('transformations')).toBe(ids.indexOf('functionOps') + 1)
    const mod = MODULES.find((m) => m.id === 'transformations')!
    expect(mod.title).toBe('Transformations')
    expect(mod.subject).toBeUndefined()
    expect(mod.templates.map((t) => t.id)).toEqual(['tr.describe', 'tr.formula', 'tr.point', 'tr.equation', 'tr.steps'])
    expect(mod.ruleCards.map((c) => c.title)).toEqual([
      'f(x − h) moves right h',
      'f(bx) squeezes toward the y-axis',
      'a·f(x) stretches vertically by a',
      'Where the minus sign sits',
      'Factor the inside first',
      'Map a point backwards, then forwards',
    ])
  })

  it('registers every transformation mistake as a tr_, pw_, or rate_ catalog entry', () => {
    for (const kind of TRANSFORM_MISTAKE_KINDS) {
      const id = TR_PATTERN[kind]
      if (kind.startsWith('piecewise_')) expect(id).toBe(`pw_${kind}`)
      else if (kind.startsWith('rate_')) expect(id).toBe(kind)
      else expect(id).toBe(`tr_${kind}`)
      const info = ERROR_PATTERNS[id]
      expect(info.title.length).toBeGreaterThan(0)
      expect(info.lesson.length).toBeGreaterThan(0)
      expect(info.example).toMatch(/→/)
    }
  })
})

describe.each(['tr.describe', 'tr.formula', 'tr.point', 'tr.equation', 'tr.steps'])('%s over 300 seeds', (template) => {
  const list = problems(template)

  it('is deterministic, core-supported, and the canonical answer grades correct', () => {
    for (const p of list) {
      expect(JSON.stringify(generateProblem('transformations', template, p.seed))).toBe(JSON.stringify(p))
      const a = ans(p)
      const spec = specOf(p)
      expect(p.kind).toBe('transformations')
      expect(p.start).toBeNull()
      expect(p.canonical).toEqual([])
      expect(p.calc.ti84).toEqual([])
      expect(p.calc.nspire).toEqual([])
      expect(p.graph.kind).toBe('function')
      expect(p.graph.f).toBe(a.parentFormula)
      expect(p.graph.fColor).toBe('gray')
      expect(p.graph.extra?.[0]).toMatchObject({ label: 'g', color: 'coral', style: 'solid', expr: a.formula })
      expect(gradeDescription(spec, describeAsInputs(spec), { form: a.form }).verdict).toBe('correct')
      expect(gradeDescription(spec, describeAsInputs(spec), { form: a.form, sameGraph: true }).verdict).toBe('correct')
      const factored = explicitFormula(spec, 'factored')
      const shown = explicitFormula(spec, a.form)
      expect(gradeEquation(spec, factored, { form: a.form }).verdict, factored).toBe('correct')
      if (shown !== factored) expect(gradeEquation(spec, shown, { form: a.form }).verdict, shown).toBe('correct')
      if (a.question === 'point') {
        expect(a.sourcePoint).toBeTruthy()
        expect(a.imagePoint).toBeTruthy()
        expect(gradeMappedPoint(spec, { x: String(p.params.px), y: String(p.params.py) }, a.imagePoint!, { form: a.form }).verdict).toBe('correct')
        const ms = mappedPointMistakes(spec, { x: String(p.params.px), y: String(p.params.py) }, { form: a.form })
        expect(ms, a.sourcePoint).not.toBeNull()
        expect(ms!.every((c) => c.shadows.length === 0), `${p.seed} ${a.trap}`).toBe(true)
      }
      if (spec.parent === 'reciprocal') {
        expect(p.graph.fBreaks).toEqual([0])
        expect(p.graph.extra?.[0]?.breaks).toEqual([spec.h.n / spec.h.d])
      } else {
        expect(p.graph.fBreaks).toBeUndefined()
        expect(p.graph.extra?.[0]?.breaks).toBeUndefined()
      }
      const even = PARENTS[spec.parent].symmetry === 'even'
      const odd = PARENTS[spec.parent].symmetry === 'odd'
      if (even) expect(spec.b.n > 0, `${a.parent} should not reflect over the y-axis`).toBe(true)
      if (odd) expect(spec.a.n < 0 && spec.b.n < 0, `${a.parent} should not reflect over both axes`).toBe(false)
    }
  }, 180_000)
})

describe('tr.describe traps', () => {
  const list = problems('tr.describe')

  it('includes each reading trap in the first 300 seeds', () => {
    const traps = new Set(list.map((p) => ans(p).trap))
    for (const trap of ['shift-right', 'shift-left', 'unfactored', 'h-compress', 'h-stretch', 'reflect-x', 'reflect-y', 'v-stretch', 'v-compress']) {
      expect(traps.has(trap), trap).toBe(true)
    }
    const by = (trap: string) => list.filter((p) => ans(p).trap === trap).map(ans)
    expect(by('shift-right').every((a) => Number(a.h) > 0)).toBe(true)
    expect(by('shift-left').every((a) => Number(a.h) < 0)).toBe(true)
    expect(by('unfactored').every((a) => a.form === 'unfactored' && hasUnfactoredForm(makeTransform(a.parent, { a: a.a, b: a.b, h: a.h, k: a.k })))).toBe(true)
    expect(by('unfactored').some((a) => a.notation === 'f(2x - 6)' || /f\([23]x - /.test(a.notation))).toBe(true)
    expect(by('h-compress').some((a) => a.notation === 'f(2x)')).toBe(true)
    expect(by('h-compress').every((a) => a.b === '2' || a.b === '3')).toBe(true)
    expect(by('h-stretch').some((a) => a.notation === 'f((1/2)x)')).toBe(true)
    expect(by('h-stretch').every((a) => a.b === '1/2' || a.b === '1/3')).toBe(true)
    expect(by('reflect-x').every((a) => a.sentences.some((s) => s === 'reflect over the x-axis'))).toBe(true)
    expect(by('reflect-y').every((a) => a.parent !== 'square' && a.parent !== 'abs')).toBe(true)
    expect(by('reflect-y').every((a) => a.sentences.some((s) => s === 'reflect over the y-axis'))).toBe(true)
    expect(by('v-stretch').every((a) => a.sentences.some((s) => s.startsWith('stretch vertically')))).toBe(true)
    expect(by('v-compress').every((a) => a.sentences.some((s) => s.startsWith('compress vertically')))).toBe(true)
  })

  it('every description mistake is reachable from a realistic wrong list', () => {
    const seen = new Set<TransformMistakeKind>()
    for (const p of list) {
      const a = ans(p)
      const spec = specOf(p)
      const steps = describeAsInputs(spec)
      const trials: StepInput[][] = [[...steps, { kind: 'shift', direction: 'up', amount: '5' }]]
      steps.forEach((step, i) => {
        trials.push(steps.filter((_, j) => j !== i))
        if (step.kind === 'shift') {
          trials.push(steps.map((s, j) => (j === i ? { ...step, direction: flip(step.direction) } : s)))
          trials.push(steps.map((s, j) => (j === i ? { ...step, direction: turn(step.direction) } : s)))
          if (a.form === 'unfactored' && (step.direction === 'left' || step.direction === 'right')) {
            trials.push(steps.map((s, j) => (j === i ? { kind: 'shift', direction: step.direction, amount: absText(spec) } : s)))
          }
        }
        if (step.kind === 'scale') {
          trials.push(
            steps.map((s, j) =>
              j === i ? { kind: 'scale', axis: step.axis, word: step.word === 'stretch' ? 'compress' : 'stretch', factor: ratText(step.factor) } : s,
            ),
          )
        }
        if (step.kind === 'reflect') {
          trials.push(steps.map((s, j) => (j === i ? { kind: 'reflect', axis: step.axis === 'x' ? 'y' : 'x' } : s)))
        }
      })
      for (const chosen of trials) {
        const g = gradeDescription(spec, chosen, { form: a.form })
        if (g.verdict !== 'mistake') continue
        seen.add(g.mistake)
        for (const check of g.checks) if (check.mistake) seen.add(check.mistake)
      }
    }
    for (const kind of DESCRIBE_KINDS) expect(seen.has(kind), kind).toBe(true)
  }, 60_000)
})

describe('tr.point traps', () => {
  const list = problems('tr.point')

  it('includes a shift each way, the factor-out trap, both reflections, both scales, and a negative a whose vertical order matters', () => {
    const traps = new Set(list.map((p) => ans(p).trap))
    for (const trap of ['shift-right', 'shift-left', 'unfactored', 'h-compress', 'h-stretch', 'reflect-x', 'reflect-y', 'v-stretch', 'v-compress', 'v-order']) {
      expect(traps.has(trap), trap).toBe(true)
    }
    const order = list.filter((p) => ans(p).trap === 'v-order').map(ans)
    expect(order.length).toBeGreaterThan(0)
    expect(order.every((a) => a.a.startsWith('-') && a.k !== '0')).toBe(true)
    const unfactored = list.filter((p) => ans(p).trap === 'unfactored').map(ans)
    expect(unfactored.every((a) => a.form === 'unfactored' && Math.abs(Number(a.b)) !== 1)).toBe(true)
  })

  it('every point mistake is what a realistic wrong point grades as', () => {
    const seen = new Set<TransformMistakeKind>()
    for (const p of list) {
      const a = ans(p)
      const spec = specOf(p)
      const point = { x: String(p.params.px), y: String(p.params.py) }
      for (const c of mappedPointMistakes(spec, point, { form: a.form }) ?? []) {
        const g = gradeMappedPoint(spec, point, c.text, { form: a.form })
        expect(g.verdict, `${p.seed} ${c.kind} ${c.text}`).toBe('mistake')
        if (g.verdict === 'mistake') {
          expect(g.mistake).toBe(c.kind)
          expect(g.witness.length).toBeGreaterThan(0)
          seen.add(c.kind)
        }
      }
    }
    for (const kind of POINT_KINDS) expect(seen.has(kind), kind).toBe(true)
  }, 60_000)
})

describe('tr.equation', () => {
  const list = problems('tr.equation')

  it('gives the steps in words and keeps the factor-out, both shifts, both scales, and both reflections', () => {
    const traps = new Set(list.map((p) => ans(p).trap))
    for (const trap of ['shift-right', 'shift-left', 'unfactored', 'h-compress', 'h-stretch', 'reflect-x', 'reflect-y', 'v-stretch', 'v-compress']) {
      expect(traps.has(trap), trap).toBe(true)
    }
    for (const p of list) {
      const a = ans(p)
      expect(a.notation).toBe('')
      expect(a.sentences.length).toBeGreaterThan(0)
      expect(a.form).toBe('factored')
      expect(p.statementText).toContain(a.sentences[0]!)
      expect(p.statementText).not.toContain(a.formula)
    }
    const reflect = list.filter((p) => ans(p).trap === 'reflect-x' || ans(p).trap === 'reflect-y')
    expect(reflect.every((p) => ans(p).parent === 'sqrt')).toBe(true)
  })

  it('every equation mistake is what a realistic wrong formula grades as', () => {
    const seen = new Set<TransformMistakeKind>()
    const need = new Set(EQUATION_KINDS)
    for (const p of list) {
      if (need.size === 0) break
      const a = ans(p)
      const spec = specOf(p)
      for (const c of equationMistakes(spec, { form: a.form }) ?? []) {
        if (!need.has(c.kind)) continue
        const g = gradeEquation(spec, c.text, { form: a.form })
        expect(g.verdict, `${p.seed} ${c.kind} ${c.text}`).toBe('mistake')
        if (g.verdict === 'mistake') {
          expect(g.mistake).toBe(c.kind)
          expect(g.witness.length).toBeGreaterThan(0)
          seen.add(c.kind)
          need.delete(c.kind)
        }
      }
    }
    for (const kind of EQUATION_KINDS) expect(seen.has(kind), kind).toBe(true)
  }, 180_000)
})

describe('the worksheet templates', () => {
  const SHAPES = ['f-up', 'f-flip', 'f-shift', 'f-inside', 'f-stretch-side', 'f-three', 'f-flip-four', 'f-four']
  const COUNT: Record<string, number[]> = { 'f-up': [2], 'f-flip': [2], 'f-shift': [1], 'f-inside': [1], 'f-stretch-side': [2], 'f-three': [3, 4], 'f-flip-four': [4], 'f-four': [4] }
  const formula = problems('tr.formula')
  const steps = problems('tr.steps')

  it('tr.formula shows g as its formula, never in f-notation', () => {
    for (const p of formula) {
      const a = ans(p)
      expect(a.question).toBe('describe')
      expect(a.shown).toBe('formula')
      expect(a.notation).toBe('')
      expect(a.form).toBe('factored')
      expect(p.statementText).toBe(`Let f(x) = ${a.parentFormula}. g(x) = ${a.formula}. Describe the transformations that take the graph of f to the graph of g.`)
      expect(a.formula).not.toContain('f(')
      expect(a.reveal[0]!.startsWith('In f-notation, g(x) = '), a.reveal[0]).toBe(true)
      expect(a.reveal.length).toBe(a.sentences.length + 1)
      expect(['square', 'cube', 'sqrt', 'cbrt', 'abs']).toContain(a.parent)
      expect(a.ruleCards).not.toContain('tr-point')
      expect(a.ruleCards[0]).toBe(a.ruleCard)
    }
  })

  it('both templates give every shape an eighth of the seeds, with the right number of steps', () => {
    for (const list of [formula, steps]) {
      for (const p of list) {
        const a = ans(p)
        expect(a.trap).toBe(SHAPES[p.seed % 8])
        expect(COUNT[a.trap], `${p.seed} ${a.trap}`).toContain(a.sentences.length)
        const spec = specOf(p)
        expect(spec.b.n > 0).toBe(true)
        if (a.trap === 'f-flip' || a.trap === 'f-flip-four') expect(spec.a.n === -1 && spec.a.d === 1).toBe(true)
        if (a.trap === 'f-four' || a.trap === 'f-up' || a.trap === 'f-stretch-side') expect(spec.a.n > 0).toBe(true)
      }
      const of = (trap: string) => list.filter((p) => ans(p).trap === trap).map(ans)
      // One shift: joined to x inside the parent, or added after it. Both appear.
      expect(of('f-shift').some((a) => a.h !== '0')).toBe(true)
      expect(of('f-shift').some((a) => a.k !== '0')).toBe(true)
      expect(of('f-shift').some((a) => Number(a.h) > 0) && of('f-shift').some((a) => Number(a.h) < 0)).toBe(true)
      // A number on x: bigger than one (a compression) and a fraction (a stretch).
      expect(of('f-inside').some((a) => a.sentences[0]!.startsWith('compress horizontally'))).toBe(true)
      expect(of('f-inside').some((a) => a.sentences[0]!.startsWith('stretch horizontally'))).toBe(true)
      expect(of('f-three').some((a) => a.sentences.length === 4)).toBe(true)
      expect(of('f-three').some((a) => a.sentences.length === 3)).toBe(true)
      for (const trap of SHAPES) expect(new Set(of(trap).map((a) => a.parent)).size, trap).toBeGreaterThanOrEqual(4)
      expect(new Set(list.map((p) => ans(p).formula)).size).toBeGreaterThan(200)
    }
  })

  it('tr.steps gives the steps in words, with all six parents, and takes any equivalent formula', () => {
    expect(new Set(steps.map((p) => ans(p).parent)).size).toBe(6)
    for (const p of steps) {
      const a = ans(p)
      expect(a.question).toBe('equation')
      expect(a.shown).toBeUndefined()
      expect(a.notation).toBe('')
      for (const s of a.sentences) expect(p.statementText).toContain(s)
      expect(p.statementText).not.toContain(a.formula)
      expect(gradeEquation(specOf(p), `g(x) = ${a.formula}`).verdict).toBe('correct')
    }
    // The horizontal factor in front of f is named on some problem of each shape that has one.
    for (const trap of ['f-inside', 'f-flip-four', 'f-four']) {
      const hit = steps.some((p) => ans(p).trap === trap && (equationMistakes(specOf(p)) ?? []).some((c) => c.kind === 'h_factor_outside'))
      expect(hit, trap).toBe(true)
    }
  })

  it('a list that draws the same graph is correct on tr.formula', () => {
    let alternates = 0
    for (const p of formula) {
      const a = ans(p)
      const spec = specOf(p)
      // |b(x − h)| is |b|·|x − h|: the horizontal factor of an absolute value can be told as a vertical one.
      if (a.parent !== 'abs' || a.b === '1') continue
      const b = spec.b
      const A = { n: Math.abs(spec.a.n) * b.n, d: spec.a.d * b.d }
      const chosen: StepInput[] = describeAsInputs(spec).filter((s) => s.kind !== 'scale')
      chosen.push({ kind: 'scale', axis: 'vertical', word: A.n > A.d ? 'stretch' : 'compress', factor: `${A.n}/${A.d}` })
      expect(gradeDescription(spec, chosen, { sameGraph: true }).verdict, `${p.seed} ${a.formula}`).toBe('correct')
      expect(gradeDescription(spec, chosen).verdict, `${p.seed} ${a.formula}`).toBe('mistake')
      alternates++
    }
    expect(alternates).toBeGreaterThan(5)
  })

  it('page one of a class worksheet, graded as a student wrote it', () => {
    const sh = (direction: 'left' | 'right' | 'up' | 'down', amount: string): StepInput => ({ kind: 'shift', direction, amount })
    const sc = (axis: 'horizontal' | 'vertical', word: 'stretch' | 'compress', factor: string): StepInput => ({ kind: 'scale', axis, word, factor })
    const rf = (axis: 'x' | 'y'): StepInput => ({ kind: 'reflect', axis })
    const grade = (spec: TransformSpec, chosen: StepInput[]) => {
      const g = gradeDescription(spec, chosen, { sameGraph: true })
      return g.verdict === 'mistake' ? g.checks.filter((c) => c.mistake).map((c) => c.mistake) : g.verdict
    }
    // 1. 2x^2 + 3. 2. −x^3 − 4, either axis.
    expect(grade(makeTransform('square', { a: 2, k: 3 }), [sc('vertical', 'stretch', '2'), sh('up', '3')])).toBe('correct')
    expect(grade(makeTransform('cube', { a: -1, k: -4 }), [rf('x'), sh('down', '4')])).toBe('correct')
    expect(grade(makeTransform('cube', { a: -1, k: -4 }), [rf('y'), sh('down', '4')])).toBe('correct')
    // 3. sqrt(x − 3), "shifted down 3": right 3.
    expect(grade(makeTransform('sqrt', { h: 3 }), [sh('down', '3')])).toEqual(['shift_wrong_axis'])
    expect(grade(makeTransform('sqrt', { h: 3 }), [sh('right', '3')])).toBe('correct')
    // 4. |2x|, "stretch horizontally by 1/2": a compression by 1/2, or a vertical stretch by 2.
    expect(grade(makeTransform('abs', { b: 2 }), [sc('horizontal', 'stretch', '1/2')])).toEqual(['h_factor_inverted'])
    expect(grade(makeTransform('abs', { b: 2 }), [sc('horizontal', 'compress', '1/2')])).toBe('correct')
    expect(grade(makeTransform('abs', { b: 2 }), [sc('vertical', 'stretch', '2')])).toBe('correct')
    // 5. 3·cbrt(x + 2), "compress vertically by 3, shifted up 2": stretch by 3, left 2.
    expect(grade(makeTransform('cbrt', { a: 3, h: -2 }), [sc('vertical', 'compress', '3'), sh('up', '2')])).toEqual(['shift_wrong_axis', 'v_factor_inverted'])
    expect(grade(makeTransform('cbrt', { a: 3, h: -2 }), [sc('vertical', 'stretch', '3'), sh('left', '2')])).toBe('correct')
    // 6. (1/2)(x − 2)^3 − 3: a compression by 1/2, not a stretch.
    const six = makeTransform('cube', { a: '1/2', h: 2, k: -3 })
    expect(grade(six, [sc('vertical', 'stretch', '1/2'), sh('right', '2'), sh('down', '3')])).toEqual(['v_factor_inverted'])
    expect(grade(six, [sc('vertical', 'compress', '1/2'), sh('right', '2'), sh('down', '3')])).toBe('correct')
    // 7. −|(1/2)(x − 4)| + 2, "compress horizontally by 1/2": a stretch by 2.
    const seven = makeTransform('abs', { a: -1, b: '1/2', h: 4, k: 2 })
    expect(grade(seven, [sc('horizontal', 'compress', '1/2'), rf('x'), sh('right', '4'), sh('up', '2')])).toEqual(['h_factor_inverted'])
    expect(grade(seven, [sc('horizontal', 'stretch', '2'), rf('x'), sh('right', '4'), sh('up', '2')])).toBe('correct')
    // 8. (1/4)sqrt(2(x + 4)) + 2 with only the vertical compression: three steps are missing.
    const eight = makeTransform('sqrt', { a: '1/4', b: 2, h: -4, k: 2 })
    expect(grade(eight, [sc('vertical', 'compress', '1/4')])).toEqual(['missing_step', 'missing_step', 'missing_step'])
    expect(grade(eight, [sc('vertical', 'compress', '1/4'), sc('horizontal', 'compress', '1/2'), sh('left', '4'), sh('up', '2')])).toBe('correct')
  })

  it('page two of the worksheet: the formulas, and the slips a student made', () => {
    const grade = (spec: TransformSpec, text: string) => {
      const g = gradeEquation(spec, text)
      return g.verdict === 'mistake' ? g.mistake : g.verdict
    }
    expect(grade(makeTransform('cbrt', { a: 3, h: -2 }), '3cbrt(x + 2)')).toBe('correct')
    const twelve = makeTransform('cube', { a: '1/2', h: 2, k: -3 })
    expect(grade(twelve, '(1/2)(x - 2)^3 - 3')).toBe('correct')
    expect(grade(twelve, '-(1/2)(x - 2) - 3')).toBe('wrong')
    const thirteen = makeTransform('sqrt', { b: 3, h: -1 })
    expect(grade(thirteen, 'sqrt(3(x + 1))')).toBe('correct')
    expect(grade(thirteen, '3sqrt(x + 1)')).toBe('h_factor_outside')
    expect(grade(thirteen, 'sqrt(3x + 1)')).toBe('unfactored_shift')
    const fourteen = makeTransform('abs', { a: -1, b: '1/2', h: 4, k: 2 })
    expect(grade(fourteen, '-abs((1/2)(x - 4)) + 2')).toBe('correct')
    expect(grade(fourteen, '-(1/2)abs(x - 4) + 2')).toBe('correct')
    const fifteen = makeTransform('reciprocal', { a: 3, b: 2, h: -3, k: -1 })
    expect(grade(fifteen, '3/(2(x + 3)) - 1')).toBe('correct')
    expect(grade(fifteen, '1/(2x)')).toBe('wrong')
    expect(grade(makeTransform('cbrt', { a: '-1/3', h: 2, k: -3 }), '-(1/3)cbrt(x - 2) - 3')).toBe('correct')
  })
})
