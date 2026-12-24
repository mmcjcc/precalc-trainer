import { useState } from 'react'
import { Link } from 'react-router-dom'
import { reloadPage } from '@/lazyRetry'
import { useStore } from '@/store'

/**
 * A fixed line on Home and Progress while this page does not save: storage is full or blocked, or what is stored is not
 * this page's to change (a newer build of the app saved it, or it could not be read). Nothing when all is well.
 */
export function SaveNotice() {
  const storageOk = useStore((s) => s.storageOk)
  const outdated = useStore((s) => s.outdated)
  const [offline, setOffline] = useState(false)
  if (storageOk && !outdated) return null
  return (
    <div role="alert" className="rounded-2xl border-2 border-bad bg-white p-4 text-navy">
      {outdated ? (
        <>
          <p className="font-semibold">This page is not saving.</p>
          <p className="mt-1 text-sm">
            Your progress on this device is safe, but it was saved by a newer version of the app, or this page could not read it.
            What you do on this page is not kept. Reload to get the newest version. If this message stays, come back a little
            later.
          </p>
          <button
            type="button"
            onClick={() => void reloadPage().then((ok) => setOffline(!ok))}
            className="mt-3 min-h-11 rounded-xl bg-navy px-4 text-sm font-semibold text-white hover:bg-navy-600"
          >
            Reload
          </button>
          {offline && <p className="mt-2 text-sm">There is no connection to the app right now. Try again when you are back online.</p>}
        </>
      ) : (
        <>
          <p className="font-semibold">Not saving on this device. Export a backup.</p>
          <p className="mt-1 text-sm">
            Storage is full or blocked, so what you do now is lost when you close this page.{' '}
            <Link to="/progress" className="font-semibold underline">
              Export on the Progress page
            </Link>{' '}
            keeps a copy.
          </p>
        </>
      )}
    </div>
  )
}
