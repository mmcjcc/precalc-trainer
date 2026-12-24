/**
 * A table of data as a real table: column headings, row headings where the first column names the rows, and a caption.
 * Columns of numbers line up on the right. A wide table scrolls sideways inside its own box on a phone.
 */
import type { TableSpec } from '@/shared/plot'

/** Numbers, with their sign, separators, power of ten, percent or dollar sign; a dash or a blank keeps a column numeric. */
const NUMERIC = /^[−+\-±]?\$?[−-]?[\d,]*\.?\d+(\s?[×x]\s?10[⁰¹²³⁴-⁹⁻]+)?\s?%?$/
const BLANK = /^[—–\-?]?$/

export function DataTable({ spec }: { spec: TableSpec }) {
  const { caption, head, rows, rowHeads = false } = spec
  const columns = Math.max(head.length, ...rows.map((r) => r.length))
  const numeric = Array.from({ length: columns }, (_, c) => {
    const cells = rows.map((r) => (r[c] ?? '').trim())
    return !(rowHeads && c === 0) && cells.some((t) => NUMERIC.test(t)) && cells.every((t) => NUMERIC.test(t) || BLANK.test(t))
  })
  const side = (c: number) => `${numeric[c] ? 'text-right' : 'text-left'} ${c === 0 ? 'pl-3' : ''}`
  return (
    <div className={`mx-auto w-full ${columns <= 2 ? 'max-w-[280px]' : 'max-w-[560px]'} overflow-x-auto rounded-xl border border-navy-100 bg-white`} tabIndex={columns > 4 ? 0 : undefined} role={columns > 4 ? 'group' : undefined} aria-label={columns > 4 ? (caption ?? 'Table') : undefined}>
      {/* A column is at least one word wide: the page breaks long words anywhere, which made "Trial" two lines. */}
      <table data-table-figure="" className="w-full border-collapse text-navy [overflow-wrap:normal]">
        {caption && <caption className="px-3 pt-2 pb-1 text-left text-sm font-semibold text-navy/80">{caption}</caption>}
        {head.some((h) => h.trim()) && (
          <thead>
            <tr className="border-b-2 border-navy-100">
              {Array.from({ length: columns }, (_, c) => {
                const text = head[c] ?? ''
                const className = `py-2 pr-3 align-bottom text-sm font-semibold ${side(c)}`
                // An empty corner is not a heading of anything.
                return text.trim() ? (
                  <th key={c} scope="col" className={className}>
                    {text}
                  </th>
                ) : (
                  <td key={c} className={className} />
                )
              })}
            </tr>
          </thead>
        )}
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b border-navy-100/70 last:border-b-0">
              {Array.from({ length: columns }, (_, c) => {
                const text = r[c] ?? ''
                if (rowHeads && c === 0) {
                  return (
                    <th key={c} scope="row" className={`py-2 pr-3 text-sm font-semibold ${side(c)}`}>
                      {text}
                    </th>
                  )
                }
                return (
                  <td key={c} className={`py-2 pr-3 ${side(c)} ${numeric[c] ? 'whitespace-nowrap tabular-nums' : ''}`}>
                    {text}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
