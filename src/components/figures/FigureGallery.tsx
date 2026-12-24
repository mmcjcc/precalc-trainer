/** Development page #/dev/figures: every kind of figure the lessons can draw, at full size and as a small choice. */
import { useState } from 'react'
import { layoutIssues } from '@/engine/plot'
import { GALLERY } from './gallery'
import { PartsFigureView } from './PartsFigureView'

export default function FigureGallery() {
  const [small, setSmall] = useState(false)
  return (
    <div>
      <h1 className="text-2xl font-bold text-navy">Figures</h1>
      <label className="mt-2 flex min-h-11 items-center gap-2 text-navy">
        <input type="checkbox" className="size-5" checked={small} onChange={(e) => setSmall(e.target.checked)} />
        Small, as in a choice
      </label>
      <ul className="mt-2 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {GALLERY.map(({ name, figure }) => {
          const issues = figure.kind === 'plot' || figure.kind === 'chart' ? layoutIssues(figure.spec, { small }) : []
          return (
            <li key={name} className="min-w-0 rounded-2xl border border-navy-100 p-3">
              <h2 className="mb-2 text-sm font-semibold text-navy/80">{name}</h2>
              <div className={small ? 'mx-auto w-40' : ''}>
                <PartsFigureView figure={figure} small={small} />
              </div>
              {issues.length > 0 && (
                <ul className="mt-2 list-disc pl-5 text-sm text-bad">
                  {issues.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
