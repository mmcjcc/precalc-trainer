import { useEffect, useId, useRef, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react'
import { useLayout } from './useBreakpoint'

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])'

/** What Tab reaches in the panel. Closed <details>, hidden parts and roving tab stops (tabindex -1) are skipped. */
function focusables(panel: HTMLElement): HTMLElement[] {
  return [...panel.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => {
    if (el.tabIndex < 0 || el.closest('[hidden], [inert]')) return false
    const closed = el.closest('details:not([open])')
    return !closed || (el.tagName === 'SUMMARY' && el.parentElement === closed && !closed.parentElement?.closest('details:not([open])'))
  })
}

type Props = {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  /** Sheet id so a toolbar button can set aria-controls. */
  id?: string
}

/**
 * Modal bottom sheet (UX-03). The keyboard and the sheet are never open together: opening blurs
 * the active input first. Esc / backdrop / close button close it; focus returns to the opener.
 * While it is open Tab and Shift+Tab go round inside it, as in the monster card and the path's dialog.
 * The layout decides how it looks: from the bottom of the screen in the phone layout, a centred
 * dialog in the tablet layout (840 px and more). What is in it never knows.
 */
export function BottomSheet({ open, onClose, title, children, id }: Props) {
  const autoId = useId()
  const sheetId = id ?? `sheet-${autoId}`
  const titleId = `${sheetId}-title`
  const panelRef = useRef<HTMLDivElement>(null)
  const openerRef = useRef<Element | null>(null)

  useEffect(() => {
    if (!open) return
    openerRef.current = document.activeElement
    // Close the on-screen keyboard before the sheet slides up.
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const focusTimer = setTimeout(() => panelRef.current?.focus({ preventScroll: true }), 30)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onClose()
      }
    }
    // Focus that lands on the page behind (a screen reader's cursor) comes back in. Another dialog on top keeps its own.
    const onFocusIn = (e: FocusEvent) => {
      const panel = panelRef.current
      if (!panel || !(e.target instanceof Element) || panel.contains(e.target)) return
      if (e.target.closest('[aria-modal="true"]')) return
      ;(focusables(panel)[0] ?? panel).focus({ preventScroll: true })
    }
    document.addEventListener('keydown', onKey, true)
    document.addEventListener('focusin', onFocusIn)
    return () => {
      clearTimeout(focusTimer)
      document.removeEventListener('keydown', onKey, true)
      document.removeEventListener('focusin', onFocusIn)
      document.body.style.overflow = prevOverflow
      const opener = openerRef.current
      if (opener instanceof HTMLElement && document.contains(opener)) opener.focus({ preventScroll: true })
    }
  }, [open, onClose])

  function trap(e: ReactKeyboardEvent<HTMLDivElement>) {
    if (e.key !== 'Tab' || e.defaultPrevented) return
    const panel = panelRef.current
    // A dialog opened from inside the sheet (a portal, or a child) handles its own Tab.
    if (!panel || !(e.target instanceof Element) || e.target.closest('[aria-modal="true"]') !== panel) return
    const items = focusables(panel)
    const first = items[0]
    const last = items[items.length - 1]
    if (!first || !last) {
      e.preventDefault()
      return
    }
    const active = document.activeElement
    if (e.shiftKey && (active === first || active === panel)) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && active === last) {
      e.preventDefault()
      first.focus()
    }
  }

  const dialog = useLayout() === 'tablet'
  if (!open) return null
  // m-0: in a space-y column it would get that column's margin, and end above the bottom of the screen.
  return (
    <div className={`fixed inset-0 z-40 m-0 flex justify-center ${dialog ? 'items-center p-6' : 'items-end'}`} data-sheet={dialog ? 'dialog' : 'sheet'}>
      <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0 bg-navy/40" tabIndex={-1} />
      <div
        ref={panelRef}
        id={sheetId}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onKeyDown={trap}
        className={`relative w-full max-w-lg overflow-y-auto bg-white p-4 shadow-2xl outline-none ${
          dialog ? 'max-h-[min(85dvh,48rem)] rounded-2xl' : 'max-h-[85dvh] rounded-t-2xl pb-[max(1rem,env(safe-area-inset-bottom))]'
        }`}
      >
        {!dialog && <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-navy-100" aria-hidden />}
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 id={titleId} className="min-w-0 break-words text-lg font-semibold text-navy">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-navy hover:bg-navy-100"
            aria-label="Close"
          >
            <span aria-hidden className="text-xl">
              ×
            </span>
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}
