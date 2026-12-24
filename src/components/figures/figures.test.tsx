// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import type { PartsFigure } from '@/content/parts/types'
import { drawingIssues, layoutChart, layoutIssues, layoutPlot } from '@/engine/plot'
import type { ChartSpec, TableSpec } from '@/shared/plot'
import { chartNumbers } from './chartNumbers'
import { DataChart } from './DataChart'
import { DataTable } from './DataTable'
import FigureGallery from './FigureGallery'
import { GALLERY } from './gallery'
import { PartsFigureView } from './PartsFigureView'

afterEach(cleanup)

const drawn = GALLERY.flatMap(({ name, figure }) => (figure.kind === 'plot' || figure.kind === 'chart' ? [{ name, figure }] : []))
const chartNamed = (name: string): ChartSpec => {
  const f = GALLERY.find((g) => g.name === name)?.figure
  if (f?.kind !== 'chart') throw new Error(`no chart ${name}`)
  return f.spec
}

describe('the gallery', () => {
  it('shows at least forty figures of every kind, each with its own name', () => {
    expect(GALLERY.length).toBeGreaterThanOrEqual(40)
    expect(new Set(GALLERY.map((g) => g.name)).size).toBe(GALLERY.length)
    const kinds = new Set(GALLERY.map(({ figure: f }) => (f.kind === 'chart' ? f.spec.kind : f.kind)))
    for (const k of ['plot', 'table', 'scatter', 'line', 'bar', 'histogram', 'dot', 'box']) expect(kinds).toContain(k)
  })

  it.each(drawn)('has nothing in the way at full size or small: $name', ({ figure }) => {
    expect(layoutIssues(figure.spec)).toEqual([])
    expect(layoutIssues(figure.spec, { small: true })).toEqual([])
  })

  it('draws every label it was given', () => {
    for (const { name, figure } of drawn) {
      const wanted =
        figure.kind === 'plot'
          ? figure.spec.items.flatMap((i) => ('text' in i ? [i.text] : 'label' in i && i.label ? [i.label] : []))
          : figure.spec.kind === 'line'
            ? [...figure.spec.series.flatMap((s) => (s.label ? [s.label] : [])), ...(figure.spec.marks ?? []).map((m) => m.label)]
            : []
      const d = figure.kind === 'plot' ? layoutPlot(figure.spec) : layoutChart(figure.spec)
      expect(d.labels.filter((l) => l.role === 'label').map((l) => l.text), name).toEqual(expect.arrayContaining(wanted))
      expect(drawingIssues(d)).toEqual([])
    }
  })

  it('renders the development page with no complaint', () => {
    render(<FigureGallery />)
    expect(screen.getAllByRole('img')).toHaveLength(drawn.length)
    expect(document.querySelectorAll('.text-bad')).toHaveLength(0)
    // NaNO₃ is a salt, not a broken number.
    expect(document.body.innerHTML).not.toMatch(/NaN(?!O)|undefined|\[object/)
  })
})

describe('PartsFigureView', () => {
  it('names each picture with the words of its spec', () => {
    for (const { figure } of drawn) {
      render(<PartsFigureView figure={figure} />)
      expect(screen.getByRole('img', { name: figure.spec.ariaLabel })).toBeTruthy()
      cleanup()
    }
  })

  it('takes one figure, a list, or none', () => {
    const [a, b] = drawn.map((d) => d.figure)
    const { container, rerender } = render(<PartsFigureView figure={[a!, b!]} />)
    expect(screen.getAllByRole('img')).toHaveLength(2)
    rerender(<PartsFigureView figure={[a!]} />)
    expect(screen.getAllByRole('img')).toHaveLength(1)
    rerender(<PartsFigureView figure={[]} />)
    expect(container.innerHTML).toBe('')
  })

  it('draws a geometry figure with the geometry component', () => {
    const figure: PartsFigure = {
      kind: 'geo',
      spec: {
        points: [
          { id: 'A', x: 0, y: 0 },
          { id: 'B', x: 4, y: 0 },
          { id: 'C', x: 0, y: 3 },
        ],
        segments: [
          { from: 'A', to: 'B' },
          { from: 'B', to: 'C' },
          { from: 'C', to: 'A' },
        ],
        ariaLabel: 'A right triangle ABC.',
      },
    }
    render(<PartsFigureView figure={figure} />)
    expect(screen.getByRole('img', { name: 'A right triangle ABC.' })).toBeTruthy()
  })
})

describe('DataChart', () => {
  it('offers its numbers to a screen reader, hidden with their wrapper', () => {
    render(<DataChart spec={chartNamed('Grouped bars')} />)
    const table = screen.getByRole('table')
    expect(table.parentElement!.className).toBe('sr-only')
    expect(within(table).getAllByRole('columnheader').map((h) => h.textContent)).toEqual(['', 'Grade 9', 'Grade 10', 'Grade 11'])
    expect(within(table).getAllByRole('row')[2]!.textContent).toBe('School bus504530')
  })

  it('keeps the table out of a choice button, whose name it would fill', () => {
    render(<DataChart spec={chartNamed('Histogram')} small />)
    expect(screen.queryByRole('table')).toBeNull()
    expect(screen.getByRole('img').getAttribute('aria-label')).toContain('Commute times')
  })

  it('reads a smooth curve only as finely as the graph shows it', () => {
    const [p] = chartNumbers(chartNamed('Vapor pressure curves'))
    expect(p!.caption).toBe('P')
    expect(p!.rows.find((r) => r[0] === '60')).toEqual(['60', 'about 101'])
    const titration = chartNumbers(chartNamed('Titration curve'))
    expect(titration[1]).toMatchObject({ caption: 'Marked points', rows: [['M', 'about 12.5', 'about 4.8'], ['N', 'about 25', 'about 8.8']] })
  })

  it('gives the data itself where the graph shows data', () => {
    expect(chartNumbers(chartNamed('Dot plot'))[0]!.rows).toEqual([['0', '1'], ['1', '2'], ['2', '4'], ['3', '3'], ['4', '2'], ['7', '1']])
    expect(chartNumbers(chartNamed('Two box plots'))[0]!.rows[0]).toEqual(['Morning', '15', '22', '30', '38', '55'])
    expect(chartNumbers(chartNamed('Heating curve'))[0]!.rows).toContainEqual(['28', '100'])
    // An axis without numbers has none to give away.
    expect(chartNumbers(chartNamed('Energy diagram, unnumbered axis'))).toEqual([])
  })
})

describe('DataTable', () => {
  const spec: TableSpec = { caption: 'Trials', head: ['', 'Rate', 'Note'], rows: [['1', '3.0 × 10⁻⁴', 'fast'], ['2', '−1.2 × 10⁻³', '—'], ['3', '—', '5']], rowHeads: true }

  it('is a real table with its headings', () => {
    render(<DataTable spec={spec} />)
    const table = screen.getByRole('table', { name: 'Trials' })
    expect(within(table).getAllByRole('columnheader').map((h) => h.textContent)).toEqual(['Rate', 'Note'])
    expect(within(table).getAllByRole('rowheader').map((h) => h.textContent)).toEqual(['1', '2', '3'])
  })

  it('lines numbers up on the right and leaves words on the left', () => {
    render(<DataTable spec={spec} />)
    expect(screen.getByText('−1.2 × 10⁻³').className).toContain('text-right')
    expect(screen.getByText('fast').className).toContain('text-left')
  })

  it('fills a short row and leaves out a heading row that says nothing', () => {
    const { container } = render(<DataTable spec={{ head: [], rows: [['a', 'b'], ['c']] }} />)
    expect(container.querySelector('thead')).toBeNull()
    expect(container.querySelectorAll('tbody tr:last-child td')).toHaveLength(2)
  })
})
