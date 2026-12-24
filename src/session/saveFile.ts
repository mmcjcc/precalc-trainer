/**
 * Giving her a file to keep: the backup (pages/Progress.tsx). A browser downloads it. The store app registers the
 * phone's own "Save to" page, because an app's web view cannot download: the click would do nothing, and say nothing.
 */

/** Rejects when the file cannot be saved. */
export type FileSaver = (name: string, text: string) => Promise<'saved' | 'cancelled'>

let registered: FileSaver | null = null

/** A second registration replaces the first. Returns a function that removes it again. */
export function registerFileSaver(fn: FileSaver): () => void {
  registered = fn
  return () => {
    if (registered === fn) registered = null
  }
}

const download: FileSaver = async (name, text) => {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  return 'saved'
}

export const saveFile: FileSaver = (name, text) => (registered ?? download)(name, text)
