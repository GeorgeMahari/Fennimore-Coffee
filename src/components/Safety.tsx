import { Component, type ReactNode } from 'react'

/** Shows a way out instead of an empty page when something breaks. */
export class Safety extends Component<{ children: ReactNode }, { broken: boolean }> {
  override state = { broken: false }
  static getDerivedStateFromError() { return { broken: true } }
  override render() {
    if (!this.state.broken) return this.props.children
    return (
      <main id="main" className="grid min-h-dvh place-content-center justify-items-center gap-3 px-4 text-center">
        <h1 className="text-4xl font-bold tracking-tight">This page could not be loaded</h1>
        <p className="max-w-[45ch] text-soft">The connection may have dropped, or the site was updated while this tab was open. Reloading usually fixes it.</p>
        <button type="button" className="btn btn-main mt-3" onClick={() => { location.reload() }}>Reload the page</button>
      </main>
    )
  }
}
