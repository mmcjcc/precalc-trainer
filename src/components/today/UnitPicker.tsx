import { useEffect, useMemo, useRef, useState } from 'react'
import { BottomSheet } from '@/components/BottomSheet'
import { isSolid, pathStops, unitPath } from '@/components/path/pathModel'
import { getSatDomainByUnit, modulesInUnit, shownUnits, type CourseDef, type UnitDef } from '@/content'
import { skillRings, useEvents } from '@/store'
import { Chevron } from './icons'

/**
 * The unit she looks at, in both layouts: one row with the unit's name (on a phone under the class's row, on one card
 * with it; in the tablet layout under the class tiles), and a tap opens the list of the class's units, each with how
 * much of it is solid: a sheet from the bottom on a phone, a dialog in the tablet layout (components/BottomSheet). A row
 * of eleven long names that scrolled sideways showed one and a half of them.
 */
export function UnitPicker({ course, unit, onSelect }: { course: CourseDef; unit: UnitDef; onSelect: (unitId: string) => void }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={`${unit.label}: ${unit.title}. Change unit`}
        onClick={() => setOpen(true)}
        data-unit-picker=""
        className="flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left text-navy hover:bg-navy-50"
      >
        <span className="min-w-0 flex-1">
          <span className="block text-xs font-bold uppercase tracking-wide text-navy/80">{unit.label}</span>
          <span className="block font-semibold leading-snug">{unit.title}</span>
        </span>
        <Chevron down />
      </button>
      <BottomSheet open={open} onClose={() => setOpen(false)} title={`${course.title} units`}>
        <UnitRows
          course={course}
          unit={unit}
          onSelect={(id) => {
            onSelect(id)
            setOpen(false)
          }}
        />
      </BottomSheet>
    </>
  )
}

/**
 * Mounted only while the sheet is open: the rings of every unit are worked out then, not with the page. A long list
 * (a class of twenty chapters) opens with the unit she is in on screen.
 */
function UnitRows({ course, unit, onSelect }: { course: CourseDef; unit: UnitDef; onSelect: (unitId: string) => void }) {
  const events = useEvents()
  const current = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    current.current?.scrollIntoView?.({ block: 'center' })
  }, [])
  const rows = useMemo(() => {
    const rings = skillRings(events)
    return shownUnits(course).map((u) => {
      const stops = pathStops(unitPath(course, u, rings))
      return {
        unit: u,
        total: stops.length,
        solid: stops.filter((s) => isSolid(s.ring.level)).length,
        empty: modulesInUnit(u).length === 0 && !getSatDomainByUnit(u.id),
      }
    })
  }, [course, events])
  // The list scrolls by itself, under the sheet's title and its close button.
  return (
    <ul className="relative max-h-[62dvh] space-y-2 overflow-y-auto overscroll-contain" aria-label={`${course.title} units`}>
      {rows.map(({ unit: u, total, solid, empty }) => {
        const pressed = u.id === unit.id
        return (
          <li key={u.id}>
            <button
              ref={pressed ? current : undefined}
              type="button"
              aria-pressed={pressed}
              // Three short pieces side by side and one under the other: said in one sentence.
              aria-label={`${u.label}: ${u.title}${empty ? ', coming soon' : total > 0 ? `, ${solid} of ${total} ${total === 1 ? 'type' : 'types'} solid` : ''}`}
              onClick={() => onSelect(u.id)}
              className={`block min-h-14 w-full rounded-2xl px-4 py-2.5 text-left text-navy ${pressed ? 'bg-navy-100' : 'bg-navy-50 hover:bg-navy-100'}`}
            >
              <span className="flex items-baseline justify-between gap-3">
                <span className="text-xs font-bold uppercase tracking-wide text-navy/80">{u.label}</span>
                <span className="shrink-0 text-xs font-semibold text-navy/80">
                  {empty ? 'Coming soon' : total > 0 ? `${solid} of ${total} solid` : ''}
                </span>
              </span>
              <span className="block font-semibold leading-snug">{u.title}</span>
              {total > 0 && (
                <span aria-hidden className="mt-1.5 block h-1.5 w-full overflow-hidden rounded-full bg-white">
                  <span className={`block h-full rounded-full ${solid === total ? 'bg-ok' : 'bg-navy'}`} style={{ width: `${Math.round((solid / total) * 100)}%` }} />
                </span>
              )}
            </button>
          </li>
        )
      })}
    </ul>
  )
}
