import { useCallback, useEffect } from 'react'
import type { ProblemInstance } from '@/content/types'
import type { Attempt } from '@/store'
import type { TutorAskRequest, TutorStatus, TutorVerdict } from '@/shared/tutor'
import { loadTutorContext, tutorContext } from './contextLater'
import { TutorChatPanel } from './TutorChat'

type Props = {
  instance: ProblemInstance
  attempt: Attempt | null
  verdict?: TutorVerdict | null
  finished: boolean
  status: TutorStatus
}

/** Ask tab on a generated problem. The conversation itself lives in TutorChatPanel. */
export function TutorAskPanel({ instance, attempt, verdict, finished, status }: Props) {
  // While she types. A failure is told when she sends, after one more try.
  useEffect(() => void loadTutorContext().catch(() => {}), [])
  const makeBody = useCallback(
    (question: string): TutorAskRequest | Promise<TutorAskRequest> => {
      // What is on her screen when she presses Send, also when the rest has to load first.
      const body = (build: Awaited<ReturnType<typeof tutorContext>>) => ({ question, context: build(instance, attempt, verdict, finished) })
      const ready = tutorContext()
      return ready instanceof Promise ? ready.then(body) : body(ready)
    },
    [instance, attempt, verdict, finished],
  )
  return (
    <TutorChatPanel
      threadId={attempt?.id ?? null}
      status={status}
      makeBody={makeBody}
      finished={finished}
      placeholder="Ask about this problem"
    />
  )
}
