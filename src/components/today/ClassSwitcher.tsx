import { useState } from 'react'
import { BottomSheet } from '@/components/BottomSheet'
import type { CourseDef } from '@/content'
import { Chevron, ClassBadge } from './icons'

/**
 * The class she practises, on the phone: its name, and a tap opens the list of her classes (a sheet from the bottom).
 * Choosing one is remembered like the tablet layout's class buttons; the page shows it at once. With one class there is
 * nothing to choose, and the name stands alone. Two looks: a pill on the Today card (on the primary colour), and a row
 * with the class's picture at the top of the Practice page.
 */
export function ClassSwitcher({
  courses,
  course,
  onSelect,
  look,
}: {
  courses: readonly CourseDef[]
  course: CourseDef
  onSelect: (id: string) => void
  look: 'pill' | 'row'
}) {
  const [open, setOpen] = useState(false)
  const row = look === 'row'
  const name = row ? (
    <>
      <ClassBadge courseId={course.id} small />
      <span className="min-w-0 flex-1 text-lg font-semibold leading-snug">{course.title}</span>
    </>
  ) : (
    <span className="truncate">{course.title}</span>
  )
  if (courses.length < 2) {
    return (
      <p className={row ? 'flex min-h-14 items-center gap-3 px-4 py-2 text-navy' : 'text-sm font-semibold text-white/90'} data-class-name="">
        {name}
      </p>
    )
  }
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        // Its name says what it is and what a tap does; the class's name, which is what shows, is part of it.
        aria-label={`Class: ${course.title}. Change class`}
        onClick={() => setOpen(true)}
        data-class-switcher=""
        className={
          row
            ? 'flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left text-navy hover:bg-navy-50'
            : 'inline-flex min-h-11 max-w-full items-center gap-1 rounded-full bg-white/15 pl-4 pr-3 text-sm font-semibold text-white hover:bg-white/25'
        }
      >
        {name}
        <Chevron down />
      </button>
      <BottomSheet open={open} onClose={() => setOpen(false)} title="Which class?">
        <ul className="space-y-2" aria-label="Classes">
          {courses.map((c) => {
            const selected = c.id === course.id
            return (
              <li key={c.id}>
                <button
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    onSelect(c.id)
                    setOpen(false)
                  }}
                  className={`flex min-h-14 w-full items-center gap-3 rounded-2xl p-2.5 pr-4 text-left font-semibold text-navy ${
                    selected ? 'bg-navy-100' : 'bg-navy-50 hover:bg-navy-100'
                  }`}
                >
                  <ClassBadge courseId={c.id} />
                  <span className="min-w-0 flex-1">{c.title}</span>
                  {selected && (
                    <span aria-hidden className="text-lg">
                      ✓
                    </span>
                  )}
                </button>
              </li>
            )
          })}
        </ul>
      </BottomSheet>
    </>
  )
}
