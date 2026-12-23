import { brand } from '../content'

const bars = [5, 12, 17, 13, 8, 10, 6]
/** The day strip in small: the brand mark. */
export const Logo = ({ word = true }: { word?: boolean }) => (
  <span className="inline-flex items-center gap-2.5 text-ink">
    <svg width="28" height="22" viewBox="0 0 28 22" aria-hidden="true" className="flex-none text-action">
      {bars.map((h, i) => <rect key={i} x={i * 4} y={21 - h} width="2.6" height={h} rx="1" fill="currentColor" />)}
    </svg>
    <span className={word ? 'font-display text-xl font-bold tracking-tight' : 'sr-only'}>{brand.name}</span>
  </span>
)
