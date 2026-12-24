import { PartsFigureView } from '@/components/figures/PartsFigureView'
import { Katex } from '@/components/Katex'
import type { SatStimulus } from '@/content/sat/types'
import { RichText } from './RichText'

/** What a question is about: a passage, notes, given equations, or a picture. A wide one scrolls in its own box. */
export function Stimulus({ stimulus }: { stimulus: readonly SatStimulus[] }) {
  return (
    <div className="space-y-4" data-sat-stimulus="">
      {stimulus.map((s, i) => {
        switch (s.kind) {
          case 'text':
            return (
              <section key={i} aria-label={s.label} className="space-y-1.5 leading-relaxed text-ink">
                {s.label && <h3 className="font-semibold text-navy">{s.label}</h3>}
                {s.lead && (
                  <p className="text-navy/80">
                    <RichText rich={s.lead} />
                  </p>
                )}
                {s.text.split(/\n+/).map((line, k) => (
                  <p key={k}>
                    <RichText rich={line} />
                  </p>
                ))}
              </section>
            )
          case 'notes':
            return (
              <section key={i} className="space-y-1.5 leading-relaxed text-ink">
                <p>
                  <RichText rich={s.intro} />
                </p>
                <ul className="list-disc space-y-1 pl-5">
                  {s.bullets.map((b, k) => (
                    <li key={k}>
                      <RichText rich={b} />
                    </li>
                  ))}
                </ul>
              </section>
            )
          case 'equation':
            return (
              <div key={i} className="text-center text-lg text-ink">
                {s.tex.map((tex, k) => (
                  <Katex key={k} tex={tex} display />
                ))}
              </div>
            )
          case 'figure':
            return (
              <figure key={i} className="overflow-x-auto">
                <PartsFigureView figures={s.figure} />
                {s.toScale === false && <figcaption className="mt-1 text-sm text-navy/70">Figure not drawn to scale</figcaption>}
              </figure>
            )
        }
      })}
    </div>
  )
}
