import { Component, type ErrorInfo, type ReactNode } from 'react'

interface Props {
  /** The error clears when this changes (a new page, a new problem). */
  resetKey?: string
  fallback: (error: unknown, reset: () => void) => ReactNode
  children: ReactNode
}

interface State {
  failed: boolean
  error: unknown
  key: string | undefined
}

/** One broken screen stays one broken screen: `fallback` takes its place, and the rest of the app keeps working. */
export class ErrorBoundary extends Component<Props, State> {
  override state: State = { failed: false, error: null, key: this.props.resetKey }

  static getDerivedStateFromError(error: unknown): Partial<State> {
    return { failed: true, error }
  }

  static getDerivedStateFromProps(props: Props, state: State): Partial<State> | null {
    return props.resetKey === state.key ? null : { failed: false, error: null, key: props.resetKey }
  }

  override componentDidCatch(error: unknown, info: ErrorInfo): void {
    console.error('A screen failed.', error, info.componentStack)
  }

  private readonly reset = (): void => this.setState({ failed: false, error: null })

  override render(): ReactNode {
    return this.state.failed ? this.props.fallback(this.state.error, this.reset) : this.props.children
  }
}
