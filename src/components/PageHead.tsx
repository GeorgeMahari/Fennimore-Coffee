import { useState, type ReactNode } from 'react'
import { fetchRows } from '../data/client'
import { toIso } from '../data/calendar'
import type { Filter } from '../data/query'
import { download, toCsv } from '../lib/download'
import { count } from '../lib/format'
import { useTitle } from '../lib/router'
import { toast } from '../lib/toast'
import { Icon } from './Icon'
import { ShareButton, ThemeButton } from './Shell'

function CsvButton({ filter }: { filter: Filter }) {
  const [busy, setBusy] = useState(false)
  const save = async () => {
    setBusy(true)
    const rows = await fetchRows(filter)
    setBusy(false)
    if (!rows.length) { toast('There are no sales to export with these filters.', 'bad'); return }
    download(`sales-${toIso(filter.from)}-to-${toIso(filter.to)}.csv`, toCsv([['Date', 'Shop', 'Category', 'Product', 'Units', 'Revenue'], ...rows]))
    toast(`Saved ${count(rows.length)} rows as CSV`)
  }
  return <button type="button" className="btn btn-quiet bg-panel max-md:w-11 max-md:px-0" aria-busy={busy} disabled={busy} onClick={() => { void save() }}><Icon name="save" size={18} /><span className="max-md:sr-only">Export CSV</span></button>
}

export function PageHead({ title, lead, above, filter, filters }: { title: string; lead: ReactNode; above?: ReactNode; filter?: Filter; filters?: ReactNode }) {
  const heading = useTitle()
  return (
  <div className="mb-5 grid gap-4">
    {above}
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0"><h1 ref={heading} tabIndex={-1} className="text-[1.875rem] font-bold tracking-tight outline-none md:text-4xl">{title}</h1><div className="mt-1 max-w-[65ch] text-soft">{lead}</div></div>
      <div className="flex flex-none items-center gap-2">{filter && <><ShareButton /><CsvButton filter={filter} /></>}<span className="hidden lg:block"><ThemeButton /></span></div>
    </div>
    {filters}
  </div>
)
}
