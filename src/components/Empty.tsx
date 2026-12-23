import { app } from '../content'
import { navigate, usePlace } from '../lib/router'
import { Waiting } from '../charts/Chart'

export function Empty() {
  const { path } = usePlace()
  return (
    <section className="panel grid justify-items-center gap-2 px-6 py-16 text-center">
      <svg width="120" height="48" viewBox="0 0 120 48" aria-hidden="true" className="mb-2 text-line">{Array.from({ length: 15 }, (_, i) => <rect key={i} x={i * 8} y="44" width="5" height="4" rx="1" fill="currentColor" />)}</svg>
      <h2 className="text-2xl">{app.empty.title}</h2>
      <p className="max-w-[45ch] text-soft">{app.empty.body}</p>
      <button type="button" className="btn btn-main mt-3" onClick={() => { navigate(path, '', true) }}>{app.empty.action}</button>
    </section>
  )
}

/** First load of a view that was not prerendered. */
export const Loading = () => (
  <div aria-busy="true" className="grid gap-4"><p className="sr-only" role="status">Loading figures</p><div className="panel p-5"><Waiting height={130} /></div><div className="panel p-5"><Waiting height={380} /></div></div>
)
