/**
 * Tells the browser and a screen reader which page this is. The tab's title is the page's own heading ("Settings ·
 * Math & Science Trainer"), read from the page itself, so it is right for every page, module and problem without a
 * list to keep. After a move to another page the focus goes to that heading, as a full page load would put it at the top.
 *
 * It never takes focus on the first load, inside a problem or a running set, from a box the page itself focused, from an
 * open dialog, or once the student has pressed a key or tapped while a slow page was loading. Home and its class and unit
 * links are one page: choosing a class there leaves focus on the button.
 */
import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { notePage } from '@/about/lastPage'
import { APP_NAME } from '@/appInfo'
import { fullScreenPageIsShown, isFullScreenPath } from './appChrome'

function pageHeading(): HTMLElement | null {
  return document.querySelector<HTMLElement>('#main h1')
}

/** Puts focus on the page's heading. `scroll`: also bring it into view (a page that changes in place). */
export function focusPageHeading(scroll = false): void {
  const heading = pageHeading()
  if (!heading) return
  if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1')
  heading.focus({ preventScroll: !scroll })
}

export function titleFor(heading: string | null | undefined): string {
  const text = (heading ?? '').replace(/\s+/g, ' ').trim()
  if (!text) return APP_NAME
  return text.includes(APP_NAME) ? text : `${text} · ${APP_NAME}`
}

/** Home and a class or unit link are the same page. */
function pageKey(pathname: string): string {
  return pathname === '/c' || pathname.startsWith('/c/') ? '/' : pathname
}

/** The page has put focus somewhere itself (a box, a button), or a dialog has it. */
function focusIsTaken(): boolean {
  if (document.querySelector('[aria-modal="true"]')) return true
  const main = document.getElementById('main')
  const active = document.activeElement
  return Boolean(main && active && active !== main && main.contains(active))
}

export function PageAnnouncer() {
  const { pathname, search } = useLocation()
  const key = pageKey(pathname)
  const shown = useRef<string | null>(null)

  useEffect(() => {
    notePage(`${pathname}${search}`)
  }, [pathname, search])

  useEffect(() => {
    const main = document.getElementById('main')
    if (!main) return
    const moved = shown.current !== null && shown.current !== key
    shown.current = key
    let waiting = moved && !isFullScreenPath(pathname)

    // Runs now and on every change of the page: a page that loads on demand has no heading yet, and a set changes its
    // heading from problem to problem on one address.
    const sync = () => {
      const heading = pageHeading()
      const title = titleFor(heading?.textContent)
      if (document.title !== title) document.title = title
      if (!waiting || !heading) return
      waiting = false
      if (!fullScreenPageIsShown() && !focusIsTaken()) focusPageHeading()
    }
    const stopWaiting = () => {
      waiting = false
    }
    sync()
    const observer = new MutationObserver(sync)
    observer.observe(main, { childList: true, subtree: true, characterData: true })
    document.addEventListener('pointerdown', stopWaiting, true)
    document.addEventListener('keydown', stopWaiting, true)
    return () => {
      observer.disconnect()
      document.removeEventListener('pointerdown', stopWaiting, true)
      document.removeEventListener('keydown', stopWaiting, true)
    }
  }, [key, pathname])

  return null
}
