import { Link, useParams } from 'react-router-dom'
import { useLowScreen } from '@/components/useBreakpoint'
import { useStore } from '@/store'
import type { StudySet } from '@/store/studySets'
import type { ReactNode } from 'react'

export function useStudySet(id: string | undefined): StudySet | null {
  return useStore((s) => (id ? (s.studySets.find((set) => set.id === id) ?? null) : null))
}

export function useRouteStudySet(): StudySet | null {
  const { setId } = useParams()
  return useStudySet(setId)
}

export function StudyMissing() {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-3">
      <h1 className="text-2xl font-semibold text-navy">Study sets</h1>
      <p className="text-navy">That study set isn't on this device.</p>
      <Link to="/study" className="inline-flex min-h-11 items-center self-start font-semibold text-navy underline">
        Back to your sets
      </Link>
    </div>
  )
}

/** The top of a round. In a low window (a phone or a small tablet on its side) the way back and the title share a line, so that the round itself fits. */
export function StudyModeHeader({ set, title, children }: { set: StudySet; title: string; children: ReactNode }) {
  const low = useLowScreen()
  return (
    <div className={`mx-auto flex w-full flex-col ${low ? 'max-w-3xl gap-1' : 'max-w-xl gap-4'}`}>
      <div className={low ? 'flex items-center justify-between gap-4' : 'contents'}>
        <Link to={`/study/${set.id}`} className="inline-flex min-h-11 items-center self-start text-sm font-semibold text-navy underline">
          Back to {set.title}
        </Link>
        <h1 className={`shrink-0 font-semibold text-navy ${low ? 'text-lg' : 'text-2xl'}`}>{title}</h1>
      </div>
      {children}
    </div>
  )
}
