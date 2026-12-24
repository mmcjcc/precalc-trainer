import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
// Side effect: registers every content module before the app renders.
import '@/content'
import { installCrashNotice } from '@/components/crashNotice'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { AppScreen } from '@/components/ErrorScreens'
import { migrateSat } from '@/session/sat/migrate'
import { bootStore } from '@/store'
import App from './App'

installCrashNotice()

// Old SAT sets become a line of her history. Before bootStore: they are read from events it may fold away.
migrateSat()
// Compaction (events older than 60 days fold into weekly counters) + hydration flag.
try {
  bootStore()
} catch (error) {
  // The app still opens on what was read; the next start tries again.
  console.error('The saved progress could not be tidied.', error)
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary fallback={() => <AppScreen />}>
      <App />
    </ErrorBoundary>
  </StrictMode>,
)
