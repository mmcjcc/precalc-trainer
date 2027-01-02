import { useId, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { isSolid, pathStops, setStart, unitPath } from '@/components/path/pathModel'
import type { CourseDef, UnitDef } from '@/content'
import { skillRings, useEvents, useStore } from '@/store'
import { Chevron, ClassBadge } from './icons'

/**
 * The phone's Home: the unit she is on, in a few lines (how much of it is solid, and the type her next set starts
 * with), and the way to the Practice page, where the unit's path and its topics are. Home itself has neither: it was
 * five screens long with them.
 */
export function UnitCard({ course, unit }: { course: CourseDef; unit: UnitDef }) {
  const events = useEvents()
  const rewards = useStore((s) => s.rewards)
  const titleId = useId()
  const rings = useMemo(() => skillRings(events), [events])
  const stops = useMemo(() => pathStops(unitPath(course, unit, rings)), [course, unit, rings])
  // The same question the path asks (pathModel.ts), so the two never disagree.
  const start = useMemo(() => setStart(course, events, rewards, Date.now(), unit.id), [course, events, rewards, unit.id])
  const next = useMemo(() => {
    if (!start) return null
    if (start.unitId === unit.id) return { title: stops.find((s) => s.templateId === start.templateId)?.title ?? null, unit: null }
    const other = course.units.find((u) => u.id === start.unitId)
    if (!other) return null
    return { title: pathStops(unitPath(course, other, rings)).find((s) => s.templateId === start.templateId)?.title ?? null, unit: other }
  }, [course, rings, start, stops, unit.id])
  const solid = stops.filter((s) => isSolid(s.ring.level)).length
  const total = stops.length
  return (
    <section aria-labelledby={titleId} className="rounded-3xl bg-navy-50 p-4" data-home-unit="">
      <div className="flex items-center gap-3">
        <ClassBadge courseId={course.id} />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-wide text-navy/80">
            {course.title}
            {total > 0 ? ` · ${unit.label}` : ''}
          </p>
          <h2 id={titleId} className="font-semibold leading-snug text-navy">
            {total > 0 ? unit.title : 'Short sets, every skill, and timed practice'}
          </h2>
        </div>
      </div>
      {total > 0 && (
        <div className="mt-3">
          <span aria-hidden className="block h-2 w-full overflow-hidden rounded-full bg-white">
            <span className={`block h-full rounded-full ${solid === total ? 'bg-ok' : 'bg-navy'}`} style={{ width: `${Math.round((solid / total) * 100)}%` }} />
          </span>
          <p className="mt-1.5 text-sm text-navy" data-unit-solid="">
            {solid} of {total} {total === 1 ? 'type' : 'types'} solid
          </p>
        </div>
      )}
      {next?.title && (
        <p className="mt-1 text-sm text-navy" data-unit-next="">
          Your next set starts {next.unit ? `in ${next.unit.label}, ` : ''}with <span className="font-semibold">{next.title}</span>.
        </p>
      )}
      <Link
        to={`/c/${course.id}/${unit.id}`}
        className="mt-3 flex min-h-11 items-center justify-center gap-1 rounded-xl bg-white px-4 font-semibold text-navy hover:bg-navy-100"
      >
        {total > 0 ? 'Pick a topic' : 'Open the practice'} <Chevron />
      </Link>
    </section>
  )
}
