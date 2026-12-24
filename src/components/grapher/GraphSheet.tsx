import { createContext, useContext, type ComponentProps } from 'react'
import { createPortal } from 'react-dom'
import { BottomSheet } from '@/components/BottomSheet'

/**
 * True around a grapher that stands in a panel with a layer of its own (the SAT calculator): a sheet inside that layer
 * would lie under whatever the panel lies under, so it goes on the body instead. The Graph page is not in one.
 */
export const InPanel = createContext(false)

/** The app's sheet, opened from inside the grapher. */
export function GraphSheet(props: ComponentProps<typeof BottomSheet>) {
  const sheet = <BottomSheet {...props} />
  return useContext(InPanel) ? createPortal(sheet, document.body) : sheet
}
