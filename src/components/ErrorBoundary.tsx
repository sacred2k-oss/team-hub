import { Component, type ReactNode } from 'react'

/** If something crashes, show a friendly message with a reload button instead of a blank page. */
export default class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  componentDidCatch(error: Error) {
    console.error(error)
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <div className="card w-full max-w-md">
          <h1 className="mb-2 text-lg font-semibold">Something went wrong</h1>
          <p className="mb-4 text-sm text-zinc-400">Your data is safe. Reloading the page usually fixes this.</p>
          <pre className="mb-4 max-h-32 overflow-auto rounded-lg bg-zinc-950 p-2 text-xs text-red-300">{this.state.error.message}</pre>
          <button className="btn-primary" onClick={() => window.location.reload()}>Reload</button>
        </div>
      </div>
    )
  }
}
