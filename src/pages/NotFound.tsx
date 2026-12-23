import { Link } from '../components/Link'
import { useTitle } from '../lib/router'

export function NotFound() {
  const title = useTitle()
  return (
    <section className="grid min-h-[60dvh] place-content-center justify-items-center gap-3 px-4 text-center">
      <h1 ref={title} tabIndex={-1} className="text-4xl font-bold tracking-tight outline-none">There is no page here</h1>
      <p className="max-w-[45ch] text-soft">The address may be old or mistyped. The overview has links to every shop and product.</p>
      <Link to="/app/" className="btn btn-main mt-3">Open the overview</Link>
    </section>
  )
}
