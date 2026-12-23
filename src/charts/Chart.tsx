import type { EChartsCoreOption } from 'echarts/core'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Icon } from '../components/Icon'
import { Link } from '../components/Link'
import { download, fileName } from '../lib/download'
import { reducedMotion, useTheme, type Theme } from '../lib/prefs'
import { toast } from '../lib/toast'
import type { EChartsType } from './engine'

export interface Look { theme: Theme; narrow: boolean }
export interface TableCell { text: string; to?: string; search?: string }
export interface ChartTable { head: string[]; rows: (string | TableCell)[][] }

interface Props {
  title: string
  note?: ReactNode
  /** What the chart says, for people who can't see it. */
  summary: string
  /** Names the colours on the exported picture. The page shows its own legend. */
  legend?: { name: string; color: string }[]
  /** Period and filters, printed on the exported picture. */
  caption: string
  height: number
  /** Grow with the panel, `height` being the least. */
  fill?: boolean
  /** Must be stable between renders (useCallback), or the chart redraws. */
  option: (look: Look) => EChartsCoreOption
  table: ChartTable
  stale?: boolean
  controls?: ReactNode
  onPick?: (event: { dataIndex: number; name: string }) => void
  onZoom?: (start: number, end: number) => void
  className?: string
}

export const Waiting = ({ height }: { height: number }) => (
  <div className="waiting" style={{ height }} aria-hidden="true">
    {[20, 38, 62, 90, 100, 82, 74, 78, 60, 48, 42, 34, 18].map((h, i) => <i key={i} style={{ height: `${h * 0.7}%`, '--i': i } as React.CSSProperties} />)}
  </div>
)

export function Chart({ title, note, summary, legend, caption, height, fill = false, option, table, stale = false, controls, onPick, onZoom, className = '' }: Props) {
  const theme = useTheme()
  const box = useRef<HTMLDivElement>(null)
  const chart = useRef<EChartsType | null>(null)
  const pick = useRef(onPick), zoom = useRef(onZoom)
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const [narrow, setNarrow] = useState(false)
  const [asTable, setAsTable] = useState(false)
  useEffect(() => { pick.current = onPick; zoom.current = onZoom })

  // The chart library is loaded when the first chart comes near the screen.
  useEffect(() => {
    const el = box.current
    if (!el) return
    let gone = false
    const sizes = new ResizeObserver(() => {
      if (!el.clientWidth) return
      setNarrow(el.clientWidth < 520)
      chart.current?.resize()
    })
    const near = new IntersectionObserver((entries) => {
      // A busy device reports several changes at once, so all of them count.
      if (!entries.some((e) => e.isIntersecting)) return
      near.disconnect()
      import('./engine').then(({ create }) => {
        if (gone) return
        const c = create(el)
        chart.current = c
        c.on('click', (e) => { pick.current?.({ dataIndex: e.dataIndex, name: e.name }) })
        c.on('datazoom', () => {
          const z = (c.getOption() as { dataZoom?: { startValue: number; endValue: number }[] }).dataZoom?.[0]
          if (z) zoom.current?.(z.startValue, z.endValue)
        })
        setReady(true)
      }, () => { if (!gone) setFailed(true) })
    }, { rootMargin: '160px' })
    sizes.observe(el)
    near.observe(el)
    return () => { gone = true; near.disconnect(); sizes.disconnect(); chart.current?.dispose(); chart.current = null }
  }, [])

  useEffect(() => {
    if (!ready) return
    chart.current?.setOption({
      animation: !reducedMotion(), animationDuration: 500, animationDurationUpdate: 400, animationEasing: 'cubicOut', animationEasingUpdate: 'cubicInOut',
      ...option({ theme, narrow }),
    }, { replaceMerge: ['series', 'xAxis', 'yAxis'] })
  }, [ready, option, theme, narrow])

  const savePicture = async () => {
    if (!chart.current) { toast('The chart is still loading. Try again in a moment.', 'bad'); return }
    try {
      const { toPng } = await import('./engine')
      download(`${fileName(title)}.png`, await toPng(chart.current, title, caption, legend ?? [], theme))
      toast('Chart saved as PNG')
    } catch { toast('The picture could not be saved.', 'bad') }
  }

  return (
    <section className={`panel flex min-w-0 flex-col p-4 md:p-5 ${className}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0"><h2 className="text-xl">{title}</h2>{note && <p className="mt-0.5 text-sm text-soft">{note}</p>}</div>
        <div className="-mt-2 -mr-2 flex flex-none">
          <button type="button" className="btn-icon" aria-pressed={asTable} title={asTable ? 'Show chart' : 'Show as table'} aria-label={`Show ${title} as a table`} onClick={() => { setAsTable(!asTable) }}><Icon name="table" /></button>
          <button type="button" className="btn-icon" title="Save as PNG" aria-label={`Save ${title} as PNG`} onClick={() => { void savePicture() }}><Icon name="image" /></button>
        </div>
      </div>
      {controls && <div className="mt-3">{controls}</div>}
      <div className={`relative mt-3 ${fill && !asTable ? 'flex-1' : ''}`} style={fill && !asTable ? { minHeight: height } : undefined} data-live data-stale={stale}>
        <div className={asTable ? 'invisible h-0 overflow-hidden' : fill ? 'absolute inset-0' : ''}>
          <div ref={box} role="img" aria-label={summary} style={{ height: fill && !asTable ? '100%' : height }} className={`transition-opacity duration-300 ${ready ? '' : 'opacity-0'}`} />
          {!ready && <div className="absolute inset-0">{failed ? <p className="grid h-full place-items-center text-center text-soft">The chart could not be loaded. The table view still works.</p> : <Waiting height={height} />}</div>}
        </div>
        {asTable && (
          // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scrolling area must be reachable by keyboard
          <div tabIndex={0} role="region" aria-label={`${title}, table`} className="overflow-auto" style={{ maxHeight: height }}>
            <table className="data-table">
              <thead><tr>{table.head.map((h, i) => <th key={h} scope="col" className={i ? 'r' : ''}>{h}</th>)}</tr></thead>
              <tbody>{table.rows.map((row, r) => <tr key={r}>{row.map((c, i) => {
                const cell = typeof c === 'string' ? { text: c } : c
                const body = 'to' in cell && cell.to ? <Link to={cell.to} search={cell.search} className="link">{cell.text}</Link> : cell.text
                return i ? <td key={i} className="r">{body}</td> : <th key={i} scope="row">{body}</th>
              })}</tr>)}</tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  )
}
