/**
 * Authored reading items: a bank file (`items/rw/bank/<skill id>.<batch>.json`, a list of rows as in items/README.md) to
 * SatBankItem. Every problem names its row and its field. Only rows that passed their review become items, unless
 * `drafts` asks for all of them (the tests, and the screens while they are being built).
 */
import type { AxisSpec, ChartSpec } from '@/shared/plot'
import type { PartsFigure } from '../parts/types'
import { bankRowPassed } from './bankShip'
import type { Rich, SatBankItem, SatLevel, SatRwSkillId, SatStimulus, SatWrong } from './types'

/** Each skill's code in an id (rw-wic-0001) and its domain. */
export const BANK_SKILLS: Readonly<Record<SatRwSkillId, { code: string; domain: string }>> = {
  'rw.wic': { code: 'wic', domain: 'craft' },
  'rw.tsp': { code: 'tsp', domain: 'craft' },
  'rw.ctc': { code: 'ctc', domain: 'craft' },
  'rw.cid': { code: 'cid', domain: 'info' },
  'rw.coe-text': { code: 'coet', domain: 'info' },
  'rw.coe-data': { code: 'coeq', domain: 'info' },
  'rw.inf': { code: 'inf', domain: 'info' },
  'rw.boundaries': { code: 'bnd', domain: 'conventions' },
  'rw.form': { code: 'fss', domain: 'conventions' },
  'rw.rs': { code: 'rs', domain: 'expression' },
  'rw.trans': { code: 'tr', domain: 'expression' },
}

export interface BankChart {
  title: string
  xLabel: string
  yLabel: string
  categories: string[]
  series: { name: string; values: number[] }[]
  /** The value axis, when the numbers do not suit an axis from 0. */
  y?: { min: number; max: number; step: number }
}

export type BankStimulus =
  | { kind: 'text'; text: string; lead?: string; underline?: string }
  | { kind: 'pair'; texts: { label: string; text: string }[] }
  | { kind: 'notes'; lead: string; notes: string[] }
  | { kind: 'table'; table: { title: string; columns: string[]; rows: (string | number)[][] }; text: string }
  | { kind: 'bar' | 'line'; chart: BankChart; text: string }

export interface BankChoice {
  text: string
  right?: true
  slip?: string
  why?: string
}

/** One row of a bank file as it is written. */
export interface BankRow {
  id: string
  v: number
  section: 'rw'
  domain: string
  skill: SatRwSkillId
  difficulty: SatLevel
  format: 'mc'
  pool: 'test' | 'practice'
  topic: 'literature' | 'history' | 'humanities' | 'science'
  topicKey: string
  truth: 'fact' | 'fiction' | 'invented-study'
  stimulus: BankStimulus
  question: string
  choices: BankChoice[]
  solution: string[]
  facts: { claim: string; source: string; status: string }[]
  review?: { status: string; v: number; [more: string]: unknown }
}

/** Writer's text to Rich: six underscores are the gap, *stars* are italics, a dollar sign is money. */
export function bankText(text: string): Rich {
  return text
    .replace(/[{}]/g, '')
    .replace(/\$/g, '{$}')
    .replace(/_{6}/g, '{blank}')
    .replace(/\*([^*]+)\*/g, '{i}$1{/i}')
}

/** An axis that holds the values, from 0 when none is negative, with four to ten steps of 1, 2 or 5 times a power of ten. */
function valueAxis(label: string, values: readonly number[]): AxisSpec {
  const top = Math.max(0, ...values)
  const low = Math.min(0, ...values)
  const raw = (top - low || 1) / 5
  const power = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 5, 10].map((k) => k * power).find((s) => s >= raw * 0.999) ?? 10 * power
  const tidy = (v: number) => Number(v.toFixed(10))
  return { label, min: tidy(Math.floor(low / step) * step), max: tidy(Math.ceil(top / step) * step), step: tidy(step) }
}

function chartFigure(kind: 'bar' | 'line', chart: BankChart): PartsFigure {
  const values = chart.series.flatMap((s) => s.values)
  const y: AxisSpec = chart.y ? { label: chart.yLabel, ...chart.y } : valueAxis(chart.yLabel, values)
  const said = chart.series
    .map((s) => `${chart.series.length > 1 ? `${s.name}: ` : ''}${s.values.map((v, i) => `${chart.categories[i]}, ${v}`).join('; ')}`)
    .join('. ')
  const x = chart.categories.map(Number)
  const numbers = x.every(Number.isFinite)
  const drawn = kind === 'line' && numbers ? 'Line graph' : 'Bar graph'
  const base = { title: chart.title, ariaLabel: `${drawn}: ${chart.title}. Across: ${chart.xLabel}. Up: ${chart.yLabel}. ${said}.` }
  let spec: ChartSpec
  if (kind === 'line' && numbers) {
    const gaps = x.slice(1).map((v, i) => v - x[i]!)
    const step = Math.min(...gaps)
    spec = {
      ...base,
      kind: 'line',
      x: { label: chart.xLabel, min: x[0]!, max: x[x.length - 1]!, step: step > 0 ? step : 1 },
      y,
      series: chart.series.map((s) => ({ label: s.name, points: s.values.map((v, i) => [x[i]!, v] as const) })),
    }
  } else {
    spec = {
      ...base,
      kind: 'bar',
      y,
      bars: chart.categories.map((label, i) => ({ label, values: chart.series.map((s) => s.values[i]!) })),
      ...(chart.series.length > 1 ? { series: chart.series.map((s) => s.name) } : {}),
    }
  }
  return { kind: 'chart', spec }
}

/** The stimulus a screen shows, in reading order (a table or graph comes before the text about it). */
function stimulusOf(s: BankStimulus, fail: (text: string) => void): SatStimulus[] {
  switch (s.kind) {
    case 'text': {
      let text = s.text
      if (s.underline !== undefined) {
        const found = text.split(s.underline).length - 1
        if (found !== 1) fail(`stimulus.underline "${s.underline}" is in the text ${found} times: give a piece that is there exactly once`)
        // Private-use marks, so the braces of the markup are added after the writer's text is read.
        else text = text.replace(s.underline, () => `\uE000${s.underline}\uE001`)
      }
      const rich = bankText(text).replace('\uE000', '{u}').replace('\uE001', '{/u}')
      return [{ kind: 'text', text: rich, ...(s.lead ? { lead: bankText(s.lead) } : {}) }]
    }
    case 'pair':
      if (s.texts.length !== 2) fail(`stimulus.texts has ${s.texts.length} texts: a pair has two`)
      return s.texts.map((t) => ({ kind: 'text', label: t.label, text: bankText(t.text) }))
    case 'notes':
      return [{ kind: 'notes', intro: bankText(s.lead), bullets: s.notes.map(bankText) }]
    case 'table': {
      const { title, columns, rows } = s.table
      rows.forEach((r, i) => {
        if (r.length !== columns.length) fail(`stimulus.table.rows[${i}] has ${r.length} cells and there are ${columns.length} columns`)
      })
      const spec = { caption: title, head: columns, rows: rows.map((r) => r.map(String)), rowHeads: true }
      return [{ kind: 'figure', figure: { kind: 'table', spec } }, { kind: 'text', text: bankText(s.text) }]
    }
    case 'bar':
    case 'line': {
      const { categories, series } = s.chart
      for (const one of series) {
        if (one.values.length !== categories.length) fail(`stimulus.chart series "${one.name}" has ${one.values.length} values and there are ${categories.length} categories`)
      }
      return [{ kind: 'figure', figure: chartFigure(s.kind, s.chart) }, { kind: 'text', text: bankText(s.text) }]
    }
    default:
      fail(`stimulus.kind "${String((s as { kind: unknown }).kind)}": use text, pair, notes, table, bar or line`)
      return []
  }
}

const isText = (v: unknown): v is string => typeof v === 'string' && v.trim() !== ''

/** The fields every row needs, told one by one. */
function shapeProblems(row: Partial<BankRow>): string[] {
  const out: string[] = []
  if (!Number.isInteger(row.v) || row.v! < 1) out.push('v: a whole number from 1; raise it when a visible word changes')
  if (![1, 2, 3].includes(row.difficulty as number)) out.push('difficulty: 1, 2 or 3')
  if (row.pool !== 'test' && row.pool !== 'practice') out.push('pool: "test" or "practice"')
  if (!isText(row.topicKey)) out.push('topicKey: a short name of the subject')
  if (!isText(row.question)) out.push('question: missing')
  if (typeof row.stimulus !== 'object' || row.stimulus === null) out.push('stimulus: missing')
  if (!Array.isArray(row.choices)) out.push('choices: missing')
  if (!Array.isArray(row.solution) || !row.solution.every(isText)) out.push('solution: a list of sentences')
  return out
}

export interface BankRead {
  skill: SatRwSkillId | null
  items: SatBankItem[]
  /** Rows left out because nobody has passed them in this version. */
  waiting: string[]
  /** What is wrong, each with its row's id. A row with a problem becomes no item. */
  problems: string[]
}

export function readBank(raw: unknown, opts: { drafts?: boolean } = {}): BankRead {
  const read: BankRead = { skill: null, items: [], waiting: [], problems: [] }
  if (!Array.isArray(raw)) {
    read.problems.push('a bank file is a list of rows: [ { "id": ... }, ... ]')
    return read
  }
  raw.forEach((value: unknown, index) => {
    const row = (typeof value === 'object' && value !== null ? value : {}) as Partial<BankRow>
    const id = isText(row.id) ? row.id : `row ${index + 1} (no id)`
    if (!opts.drafts && !bankRowPassed(row as Record<string, unknown>)) {
      read.waiting.push(id)
      if (row.skill && row.skill in BANK_SKILLS) read.skill ??= row.skill
      return
    }
    const problems: string[] = []
    const fail = (text: string) => void problems.push(`${id}: ${text}`)
    if (!isText(row.id)) fail('id: missing')
    if (!row.skill || !(row.skill in BANK_SKILLS)) fail(`skill "${String(row.skill)}": use one of ${Object.keys(BANK_SKILLS).join(', ')}`)
    else if (read.skill && row.skill !== read.skill) fail(`skill ${row.skill}: this file holds ${read.skill}, and a file holds one skill`)
    else read.skill = row.skill
    shapeProblems(row).forEach(fail)
    if (problems.length === 0) {
      try {
        const item = itemOf(row as BankRow, fail)
        if (item && problems.length === 0) read.items.push(item)
      } catch (e) {
        fail(`could not be read (${e instanceof Error ? e.message : String(e)}): compare its stimulus with the example in items/README.md`)
      }
    }
    read.problems.push(...problems)
  })
  return read
}

function itemOf(row: BankRow, fail: (text: string) => void): SatBankItem | null {
  const right = row.choices.filter((c) => c.right === true)
  const wrong = row.choices.filter((c) => c.right !== true)
  if (right.length !== 1 || wrong.length !== 3) {
    fail(`choices: ${right.length} right and ${wrong.length} wrong; there must be 1 and 3`)
    return null
  }
  const wrongs: SatWrong[] = wrong.map((c) => {
    if (!isText(c.slip)) fail(`choice "${short(c.text)}": no slip (name the mistake behind it)`)
    if (!isText(c.why)) fail(`choice "${short(c.text)}": no why`)
    return { text: bankText(c.text), slip: c.slip ?? '', why: bankText(c.why ?? '') }
  })
  return {
    id: row.id,
    version: row.v,
    level: row.difficulty,
    pool: row.pool,
    format: 'mc',
    family: row.topicKey,
    stimulus: stimulusOf(row.stimulus, fail),
    question: bankText(row.question),
    // The right choice needs no why of its own in the file: the last step of the solution says it.
    right: { text: bankText(right[0]!.text), why: bankText(right[0]!.why ?? row.solution[row.solution.length - 1]!) },
    wrong: wrongs as [SatWrong, SatWrong, SatWrong],
    solution: row.solution.map(bankText),
  }
}

export const short = (text: string, max = 48) => (text.length > max ? `${text.slice(0, max)}...` : text)
