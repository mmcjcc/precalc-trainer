/**
 * About this app: what it is and is not, what stays on the device, what leaves it and who can read that, the SAT line,
 * the licences, the version, and "Report a problem". Linked from Settings and the foot of Home.
 *
 * EVERY SENTENCE ABOUT DATA HERE IS A PROMISE. Each was checked against the code, and the comment beside it says where.
 * Change that code and this page changes with it.
 *  - The store edition on this branch has no ads. A build with ads must add what they send before it is published.
 */
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { lastPage, lastProblem } from '@/about/lastPage'
import { APP_NAME, CALC_NOTICE, EXAM, FONT_FROM_GOOGLE, SAT_NOTICE, STORE_CONTACT, VERSION } from '@/appInfo'
import { STORE } from '@/edition'
import { attemptPath } from '@/problem/ownUrl'
import type { TutorStatus } from '@/shared/tutor'
import { useStore, type Attempt } from '@/store'
import { useTutorStatus, type TutorStatusState } from '@/tutor/useTutorStatus'

function Card({ title, children }: { title: string; children: ReactNode }) {
  const id = useId()
  return (
    <section aria-labelledby={id} className="space-y-2 rounded-2xl border border-navy-100 bg-white p-4 text-navy">
      <h2 id={id} className="text-lg font-semibold">
        {title}
      </h2>
      {children}
    </section>
  )
}

function Bullets({ children }: { children: ReactNode }) {
  return <ul className="list-disc space-y-1.5 pl-5">{children}</ul>
}

/** The company whose AI answers, as this site's server names it (TutorStatus.provider). */
function aiCompany(status: TutorStatus | null): string {
  if (status?.provider === 'gemini') return 'Google, whose Gemini AI writes the answer'
  if (status?.provider === 'anthropic') return 'Anthropic, whose Claude AI writes the answer'
  return 'the AI company this site is set to use (Google or Anthropic), whose AI writes the answer'
}

/**
 * The tutor and the photo reader. Checked in: src/problem/tutorContext.ts and src/pages/AskAnything.tsx (what the page
 * sends), server/src/prompt.ts (what goes on to the AI: no account), server/src/app.ts (ask, cards, log: parents only),
 * server/src/log.ts (what is kept; nothing deletes it), src/study/photo.ts (the photo is redrawn, so its data is gone).
 */
function TutorCard({ tutor }: { tutor: TutorStatusState }) {
  const { status, ready } = tutor
  const off = ready && !status?.configured
  // Without a log folder the server keeps the log in memory only (TutorStatus.logging).
  const memory = status?.logging === 'memory'
  return (
    <Card title="What the tutor sends, and who can read it">
      {off && <p>The tutor is not available right now. This is what happens when it is.</p>}
      <Bullets>
        <li>
          <strong>What is sent.</strong> When you ask a question, it goes to this site&apos;s server together with the
          problem, your work so far, what the checker said about it, and the solution, so the tutor knows where you are
          headed. On &ldquo;Ask about any problem&rdquo; it is the class you picked, the problem you typed and what you said
          you tried. Up to four of your earlier questions about the same problem go along, with their answers.
        </li>
        <li>
          <strong>Where it goes.</strong> The server passes that on to {aiCompany(status)}. It does not pass on the account
          you signed in with. What that company does with it is up to its own terms, not this app.
        </li>
        <li>
          <strong>What is kept.</strong> The server saves every question and answer with the time, the account that asked
          and which problem it was about, and any note you add when you flag an answer. On &ldquo;Ask about any
          problem&rdquo; that includes the class you picked and the whole problem you typed, word for word.{' '}
          {memory ? 'Right now it keeps them only until it restarts.' : 'The app never deletes them.'}
        </li>
        <li>
          <strong>Who can read it.</strong> A parent: the accounts set up as a parent on this site have a page that shows
          the questions and answers. So can the person who runs the server. Other students cannot.
        </li>
        <li>
          <strong>Photos of your notes.</strong> If you make flashcards from a photo, your device first makes a smaller copy
          without the location and camera details. That copy goes to the server and on to the same AI company, and the cards
          come back. This site does not keep the photo. It does save that you used one, and terms from the cards, where a
          parent can read them.
        </li>
      </Bullets>
      <p>So leave out anything personal: your full name, address, phone number, passwords, or things about other people.</p>
    </Card>
  )
}

function pageLink(path: string): string {
  if (STORE) return `#${path}`
  return `${window.location.origin}${window.location.pathname}#${path}`
}

/** The last problem, unless the page line is already its link or a set's last problem is finished and gone. */
function problemLine(page: string, attempt: Attempt | null): string[] {
  const last = lastProblem()
  const path = last === 'attempt' ? attempt && attemptPath(attempt) : last
  return path && path !== page ? [`Last problem: ${pageLink(path)}`] : []
}

function reportText(attempt: Attempt | null): string {
  const page = lastPage()
  return [
    `Problem report for ${APP_NAME}`,
    `Page: ${pageLink(page)}`,
    ...problemLine(page, attempt),
    `Version: ${VERSION}`,
    `Browser: ${navigator.userAgent}`,
    `Window: ${window.innerWidth} x ${window.innerHeight}`,
    'What I did, and what went wrong: ',
  ].join('\n')
}

function ReportCard() {
  const attempt = useStore((s) => s.attempt)
  // Read once: the page she came from does not change while she is here.
  const [text] = useState(() => reportText(attempt))
  const [note, setNote] = useState<string | null>(null)
  const box = useRef<HTMLTextAreaElement>(null)
  const boxId = useId()

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setNote('Copied. Paste it into your message.')
    } catch {
      box.current?.focus()
      box.current?.select()
      setNote('Copying is blocked here, so the text is selected. Press Ctrl+C, or long-press it and tap Copy.')
    }
  }

  return (
    <Card title="Report a problem">
      <p>
        Something wrong, unclear or broken? Copy these details, paste them into a message to{' '}
        {STORE ? (
          <a href={`mailto:${STORE_CONTACT}`} className="font-semibold underline">
            {STORE_CONTACT}
          </a>
        ) : (
          'the person who runs this site'
        )}
        , and add a line about what happened. The details link to the last page you had open and, where the app can tell, to
        your last problem. Nothing is sent until you send it.
      </p>
      <label htmlFor={boxId} className="block text-sm font-semibold">
        What gets copied
      </label>
      <textarea
        id={boxId}
        ref={box}
        readOnly
        value={text}
        rows={8}
        className="w-full rounded-xl border-2 border-navy-100 p-2 font-mono text-xs text-navy"
      />
      <button type="button" onClick={() => void copy()} className="min-h-11 rounded-xl bg-navy px-4 font-semibold text-white hover:bg-navy-600">
        Copy the details
      </button>
      <p role="status" className="text-sm">
        {note}
      </p>
    </Card>
  )
}

/** The notices load when she opens them: they are long, and few people do. */
function Licences() {
  const [open, setOpen] = useState(false)
  const [text, setText] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    if (!open || text !== null) return
    let live = true
    import('@/about/licences.txt?raw').then(
      (m) => {
        if (live) setText(m.default)
      },
      () => {
        if (live) setFailed(true)
      },
    )
    return () => {
      live = false
    }
  }, [open, text])
  return (
    <Card title="Licenses">
      <p>
        The app is built with React, React Router, Zustand, KaTeX, math.js, function-plot, D3 and Tailwind CSS, and set in the
        Inter and KaTeX fonts. Thank you to the people who made them.
      </p>
      <details onToggle={(e) => setOpen(e.currentTarget.open)}>
        <summary className="flex min-h-11 cursor-pointer items-center font-semibold underline">Read the full notices</summary>
        {text !== null ? (
          <pre tabIndex={0} aria-label="License notices" className="max-h-96 overflow-auto whitespace-pre-wrap rounded-xl bg-navy-50 p-3 text-xs">
            {text}
          </pre>
        ) : (
          <p role="status">{failed ? "The notices didn't load. Close this, check your connection, and open it again." : 'Loading…'}</p>
        )}
      </details>
    </Card>
  )
}

export function AboutPage() {
  const tutor = useTutorStatus()
  const canReport = !STORE || STORE_CONTACT !== ''
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <header>
        <h1 className="text-3xl font-semibold text-navy">About this app</h1>
      </header>

      <Card title="What it is, and what it is not">
        <p>
          {APP_NAME} is practice for {STORE ? 'high-school math and chemistry and for college entrance exams' : 'high-school math, chemistry and the SAT'}. You
          work a problem, the app checks each line or answer, and when something slips it names the mistake and explains it.
        </p>
        <p>
          It is extra practice, not your class. Nothing here is a grade, and it does not replace your teacher or your textbook.
          It can also be wrong. If your teacher does something differently, go with your teacher.
        </p>
        {/* The engine is ordinary code (src/engine); only the tutor and the photo reader use an AI (server/). */}
        {!STORE && <p>The checking is done by the app&apos;s own math, not by an AI. Only the tutor and the photo reader use one.</p>}
      </Card>

      {/* Storage keys: src/store/storage.ts, src/session/activeSet.ts, scratch/scratchStorage.ts, grapher/state.ts,
          src/problem/ownDraft.ts, src/tutor/threadStorage.ts. No code sends them anywhere. */}
      <Card title="What stays on this device">
        <p>
          Your progress, the mistakes you made, your streak and rewards, your settings and your study sets are saved{' '}
          {STORE ? 'in this app' : 'in this browser'}, on this device. So is work you have open: an unfinished problem or set,
          scratch pads{STORE ? ' and saved graphs' : ', saved graphs and your conversations with the tutor'}.
        </p>
        <p>
          The app does not send {STORE ? 'any of that' : 'your progress'} anywhere, so nobody can look it up from another
          device{STORE ? '' : ', a parent included'}. It also means {STORE ? 'removing the app' : 'clearing this site from your browser'}{' '}
          deletes it. The{' '}
          <Link to="/progress" className="font-semibold underline">
            Progress page
          </Link>{' '}
          makes a backup file you can keep. If you share this device, the other person may be able to see your progress.
        </p>
      </Card>

      {STORE ? (
        <Card title="No account and no AI">
          <p>You do not sign in to this app, and it has no AI tutor to send your questions to.</p>
        </Card>
      ) : (
        <TutorCard tutor={tutor} />
      )}

      {(FONT_FROM_GOOGLE || !STORE) && (
        <Card title="What else uses the internet">
          <Bullets>
            {/* nginx.conf: every request carries the signed-in account and is checked against the allowed list. */}
            {!STORE && <li>When you open the site, its server checks which account is signed in, to know whether to let you in.</li>}
            {/* Google on Azure; Google or another directory behind another sign-in proxy (README, Deploy). */}
            {!STORE && (
              <li>
                You sign in through a separate sign-in service, not in the app itself. If you use a Google account for that,
                Google can tell that you signed in here.
              </li>
            )}
            {FONT_FROM_GOOGLE && (
              <li>The letters you are reading (a font called Inter) come from Google Fonts, so Google can see that your device asked for them.</li>
            )}
          </Bullets>
        </Card>
      )}

      <Card title={EXAM.practice}>
        <p>
          {STORE && 'The exam practice is for the SAT® exam. Every question in it is our own. '}
          {SAT_NOTICE}
        </p>
      </Card>

      <Card title="Calculator steps">
        <p>The calculator steps are written for the TI-84 Plus CE and the TI-Nspire CX II. {CALC_NOTICE}</p>
      </Card>

      {canReport && <ReportCard />}

      <Licences />

      <p className="text-sm text-navy/80">
        {APP_NAME}, version {VERSION}
      </p>
    </div>
  )
}

export default AboutPage
