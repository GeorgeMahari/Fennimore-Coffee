import { m } from 'motion/react'
import { useEffect, useRef, useState, type DragEvent, type ReactNode } from 'react'
import { Waiting } from '../charts/Chart'
import { Icon } from '../components/Icon'
import { PageHead } from '../components/PageHead'
import { app } from '../content'
import { download, toCsv } from '../lib/download'
import { count, date } from '../lib/format'
import { toast } from '../lib/toast'
import type { DateOrder, Mapping, Report } from '../upload/analyse'
import { amount, GroupsChart, SeriesChart, WeekdayChart } from '../upload/charts'
import { messySample } from '../upload/sample'
import type { Job, Opened } from '../upload/worker'

type State = { step: 'start'; problem?: string } | { step: 'reading'; name: string } | { step: 'columns' | 'charts'; name: string; file: Opened; mapping: Mapping | null; report?: Report; busy?: boolean }

function useUploadWorker() {
  const worker = useRef<Worker | null>(null)
  const waiting = useRef(new Map<number, { resolve: (v: unknown) => void; reject: (e: Error) => void }>())
  const next = useRef(0)
  useEffect(() => () => { worker.current?.terminate(); worker.current = null }, [])
  return async <T,>(job: Job, transfer: Transferable[] = []): Promise<T> => {
    if (!worker.current) {
      let w: Worker
      try { w = new Worker(new URL('../upload/worker.ts', import.meta.url), { type: 'module' }) } catch { throw new Error('This browser blocks the file reader. Try another browser.') }
      w.onmessage = ({ data }: MessageEvent<{ id: number; result?: unknown; problem?: string }>) => {
        const call = waiting.current.get(data.id)
        waiting.current.delete(data.id)
        if (data.problem) call?.reject(new Error(data.problem))
        else call?.resolve(data.result)
      }
      w.onerror = () => { waiting.current.forEach((c) => { c.reject(new Error('The file reader stopped. Try again, or reload the page.')) }); waiting.current.clear(); w.terminate(); worker.current = null }
      worker.current = w
    }
    const id = next.current++
    return new Promise<T>((resolve, reject) => {
      waiting.current.set(id, { resolve: resolve as (v: unknown) => void, reject })
      worker.current?.postMessage({ id, job }, transfer)
    })
  }
}

function Drop({ onFile, onSample, problem }: { onFile: (f: File) => void; onSample: () => void; problem?: string }) {
  const input = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)
  const drop = (e: DragEvent) => { e.preventDefault(); setOver(false); const f = e.dataTransfer.files[0]; if (f) onFile(f) }
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      {/* Dropping is a shortcut. The button inside does the same for keyboard and touch. */}
      <section aria-labelledby="drop" onDragOver={(e) => { e.preventDefault(); setOver(true) }} onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false) }} onDrop={drop}
        className={`relative grid min-h-96 place-content-center justify-items-center gap-3 rounded-panel border-2 border-dashed px-6 py-12 text-center transition-colors duration-150 ${over ? 'border-action bg-wash' : 'border-edge bg-panel'}`}>
        <span aria-hidden="true" className={`flex h-14 items-end gap-1 transition-transform duration-200 ease-out ${over ? '-translate-y-1.5 scale-110' : ''}`}>{[14, 30, 46, 56, 38, 24, 16].map((h, i) => <span key={i} className={`w-2.5 rounded-t-[3px] transition-colors ${over ? 'bg-action' : 'bg-muted'}`} style={{ height: h }} />)}</span>
        <h2 id="drop" className="mt-2 text-2xl">{over ? 'Let go to read it' : 'Drop a CSV or Excel file here'}</h2>
        <p className="max-w-[44ch] text-soft">Sales, bookings, invoices, anything with a date and an amount. Up to 10{'\u00a0'}MB.</p>
        <button type="button" className="btn btn-main mt-2" onClick={() => input.current?.click()}>Choose a file</button>
        <input ref={input} type="file" accept=".csv,.tsv,.txt,.xlsx,.xls" className="sr-only" tabIndex={-1} aria-label="Choose a CSV or Excel file" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) onFile(f) }} />
        <p className="mt-2 flex items-center gap-2 text-sm font-medium"><Icon name="lock" size={17} className="text-action" />{app.privacy}</p>
        {problem && <p role="alert" className="flex max-w-[52ch] items-start gap-2 text-left text-bad"><Icon name="alert" className="mt-0.5" />{problem}</p>}
      </section>
      <section aria-labelledby="sample" className="panel flex flex-col p-5 md:p-6">
        <h2 id="sample" className="text-xl">No file at hand?</h2>
        <p className="mt-1 text-soft">Use this one: five months at a bicycle shop, exported by someone in a hurry.</p>
        <pre aria-label="First lines of the sample file" className="mt-4 overflow-hidden rounded-control bg-sunk p-3 font-sans text-sm leading-relaxed text-soft">{messySample().split('\r\n').slice(3, 9).map((l) => l.replaceAll(';', '; ')).join('\n')}</pre>
        <p className="mt-4 mb-5 text-soft">It mixes three date formats, euro signs, decimal commas and stray notes.</p>
        <button type="button" className="btn btn-quiet mt-5 lg:mt-auto" onClick={onSample}>Try the messy sample file</button>
      </section>
    </div>
  )
}

const Choice = ({ label, hint, value, onChange, children }: { label: string; hint: string; value: string; onChange: (v: string) => void; children: ReactNode }) => (
  <label className="grid gap-1.5"><span className="font-semibold">{label}</span><select className="field" value={value} onChange={(e) => { onChange(e.target.value) }}>{children}</select><span className="text-sm text-soft">{hint}</span></label>
)

function Columns({ name, file, initial, busy, onReady, onBack }: { name: string; file: Opened; initial: Mapping | null; busy: boolean; onReady: (m: Mapping) => void; onBack: () => void }) {
  const [map, setMap] = useState<Mapping>(initial ?? file.mapping)
  // When 03/04 can be read both ways the visitor decides, and nothing is preselected.
  const ask = file.ambiguousDates && map.date === file.mapping.date
  const [order, setOrder] = useState<DateOrder | null>(ask && !initial ? null : map.order)
  const [asked, setAsked] = useState(false)
  const role = (i: number) => (i === map.date ? 'Date' : i === map.value ? 'Value' : i === map.category ? 'Category' : null)
  const options = (kind: 'date' | 'number' | 'text') => file.headers.map((h, i) => <option key={i} value={i}>{h}{file.kinds[i] === kind ? '' : file.kinds[i] === 'empty' ? ' (empty)' : ` (looks like ${file.kinds[i] === 'text' ? 'text' : `a ${file.kinds[i]}`})`}</option>)
  const same = map.date === map.value
  return (
    <form className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)]" onSubmit={(e) => { e.preventDefault(); setAsked(true); if (!same && (!ask || order)) onReady({ ...map, order: order ?? map.order }) }}>
      <section aria-labelledby="columns" className="panel flex flex-col gap-5 p-5 md:p-6">
        <div><h2 id="columns" className="text-2xl">Did we get this right?</h2><p className="mt-1 text-soft">{name}, {count(file.rowCount)} rows. Change a column if the guess is wrong.</p></div>
        <Choice label="Date" hint="When it happened" value={String(map.date)} onChange={(v) => { setMap({ ...map, date: Number(v) }) }}>{options('date')}</Choice>
        {ask && (
          <fieldset className="rounded-control bg-wash p-4">
            <legend className="sr-only">Date format</legend>
            <p className="font-semibold">Is 03/04 the 3rd of April or March 4th?</p>
            <p className="text-sm text-soft">Nothing in the file settles it.</p>
            <div className="mt-2 grid gap-1">{([['dmy', '3 April (day first)'], ['mdy', 'March 4 (month first)']] as const).map(([id, text]) => (
              <label key={id} className="flex min-h-11 cursor-pointer items-center gap-3"><input type="radio" name="order" className="size-4.5 accent-action" checked={order === id} onChange={() => { setOrder(id) }} />{text}</label>))}</div>
            {asked && !order && <p role="alert" className="text-sm font-medium text-bad">Choose one to continue.</p>}
          </fieldset>
        )}
        <Choice label="Value" hint="The number to add up" value={String(map.value)} onChange={(v) => { setMap({ ...map, value: Number(v) }) }}>{options('number')}</Choice>
        <Choice label="Category" hint="How to split it" value={String(map.category ?? '')} onChange={(v) => { setMap({ ...map, category: v === '' ? null : Number(v) }) }}><option value="">No category</option>{options('text')}</Choice>
        {same && <p role="alert" className="text-bad">Date and value need two different columns.</p>}
        <div className="mt-auto flex flex-wrap gap-2 pt-2"><button type="submit" className="btn btn-main flex-1" aria-busy={busy} disabled={busy || same}>{busy ? 'Building charts' : 'Build charts'}</button><button type="button" className="btn btn-quiet" onClick={onBack}>Other file</button></div>
      </section>
      <section aria-labelledby="preview" className="panel min-w-0 p-5 md:p-6">
        <h2 id="preview" className="text-xl">First rows of your file</h2>
        {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scrolling area must be reachable by keyboard */}
        <div className="mt-3 overflow-x-auto" tabIndex={0} role="region" aria-label="First rows">
          <table className="data-table">
            <thead><tr>{file.headers.map((h, i) => <th key={i} scope="col" className={`!px-3 transition-colors ${role(i) ? '!bg-wash !text-ink' : ''}`}><span className="block h-5 text-[.8125rem] text-good">{role(i) ?? ''}</span>{h}</th>)}</tr></thead>
            <tbody>{file.preview.map((r, y) => <tr key={y}>{r.map((c, i) => <td key={i} className={`max-w-56 truncate !px-3 whitespace-nowrap transition-colors ${role(i) ? 'bg-wash' : 'text-soft'}`}>{c || <span className="text-soft">empty</span>}</td>)}</tr>)}</tbody>
          </table>
        </div>
      </section>
    </form>
  )
}

function Results({ report: r, onColumns, onOther, onClean }: { report: Report; onColumns: () => void; onOther: () => void; onClean: () => void }) {
  if (!r.used) return (
    <section className="panel grid justify-items-start gap-3 p-6"><h2 className="text-2xl">None of the rows could be used</h2><p className="text-soft">Most common reason: {r.reasons[0]?.reason.toLowerCase() ?? 'the rows are empty'}. Another column may work better.</p><button type="button" className="btn btn-main" onClick={onColumns}>Change columns</button></section>
  )
  const tiles = [{ name: /total/i.test(r.name.value) ? r.name.value : `Total ${r.name.value.toLowerCase()}`, value: amount(r, r.total) }, { name: 'Average per row', value: amount(r, r.average) }, { name: 'Period', value: `${date(r.from)} to ${date(r.to)}`, small: true }]
  return (
    <m.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }} className="grid grid-cols-1 gap-4 xl:grid-cols-12">
      <div className="flex flex-wrap gap-2 xl:col-span-12"><button type="button" className="btn btn-quiet bg-panel" onClick={onColumns}>Change columns</button><button type="button" className="btn btn-quiet bg-panel" onClick={onClean}><Icon name="save" size={18} />Clean data as CSV</button><button type="button" className="btn btn-quiet bg-panel" onClick={onOther}>Other file</button></div>
      <dl className="panel grid md:grid-cols-3 xl:col-span-12">{tiles.map((t, i) => <div key={t.name} className={`flex flex-col gap-1.5 border-line p-4 md:p-5 ${i ? 'border-t md:border-t-0 md:border-l' : ''}`}><dt className="font-medium text-soft">{t.name}</dt><dd className={`font-display font-bold tracking-tight ${t.small ? 'text-xl md:text-2xl' : 'text-3xl md:text-4xl'}`}>{t.value}</dd></div>)}</dl>
      <div className="xl:col-span-8"><SeriesChart report={r} /></div>
      <section aria-labelledby="found" className="panel p-4 md:p-5 xl:col-span-4">
        <h2 id="found" className="text-xl">What stands out</h2>
        <ul>{r.findings.map((f) => <li key={f.title} className="border-b border-line py-3.5 last:border-0"><h3 className="text-[1.0625rem]">{f.title}</h3><p className="mt-1 text-[.9375rem] text-soft">{f.detail}</p></li>)}</ul>
        {!r.findings.length && <p className="mt-3 text-soft">The figures are even: no group, day or trend stands out.</p>}
      </section>
      {r.groups.length > 0 && <div className="xl:col-span-6"><GroupsChart report={r} /></div>}
      <div className={r.groups.length ? 'xl:col-span-6' : 'xl:col-span-12'}><WeekdayChart report={r} /></div>
      <section aria-labelledby="cleaning" className="panel p-4 md:p-5 xl:col-span-12">
        <h2 id="cleaning" className="text-xl">Cleaning report</h2>
        <p className="mt-1">{count(r.read)} rows read, <strong className="font-semibold">{count(r.used)} used</strong>, {count(r.skippedTotal)} skipped{r.reasons.length ? `: ${r.reasons.map((x) => `${x.reason.toLowerCase()} (${x.count})`).join(', ')}` : ''}.</p>
        {r.skipped.length > 0 && (
          <details className="mt-3"><summary className="link inline-flex min-h-11 cursor-pointer items-center">See the skipped rows</summary>
            {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scrolling area must be reachable by keyboard */}
            <div className="max-h-80 overflow-auto" tabIndex={0} role="region" aria-label="Skipped rows"><table className="data-table"><thead><tr><th scope="col">Row</th><th scope="col">Reason</th><th scope="col">Content</th></tr></thead><tbody>{r.skipped.map((s) => <tr key={s.row}><th scope="row" className="num">{s.row}</th><td className="whitespace-nowrap">{s.reason}</td><td className="text-soft">{s.sample || 'empty'}</td></tr>)}</tbody></table></div>
            {r.skippedTotal > r.skipped.length && <p className="mt-2 text-sm text-soft">The first {r.skipped.length} are shown.</p>}
          </details>
        )}
      </section>
    </m.div>
  )
}

export function YourData() {
  const [state, setState] = useState<State>({ step: 'start' })
  const ask = useUploadWorker()
  const top = useRef<HTMLDivElement>(null)
  // Each step replaces the previous one, so keyboard and screen reader users are taken to it.
  const go = (s: State) => { setState(s); requestAnimationFrame(() => { top.current?.focus({ preventScroll: true }); scrollTo({ top: 0, behavior: 'instant' }) }) }

  const open = async (name: string, job: () => Promise<Opened>) => {
    setState({ step: 'reading', name })
    try { const file = await job(); go({ step: 'columns', name, file, mapping: null }) } catch (e) { go({ step: 'start', problem: (e as Error).message }) }
  }
  const openFile = (f: File) => {
    if (f.size > 10 * 1024 * 1024) { setState({ step: 'start', problem: 'This file is larger than 10 MB. Try exporting a shorter period.' }); return }
    void open(f.name, async () => { const bytes = await f.arrayBuffer(); return ask<Opened>({ type: 'open', name: f.name, bytes }, [bytes]) })
  }
  const build = async (mapping: Mapping) => {
    if (state.step !== 'columns') return
    setState({ ...state, busy: true })
    try {
      const report = await ask<Report>({ type: 'analyse', mapping })
      go({ ...state, step: 'charts', mapping, report, busy: false })
      if (report.used) toast(`${count(report.used)} rows turned into charts`)
    } catch (e) { setState({ ...state, busy: false }); toast((e as Error).message, 'bad') }
  }
  const clean = async () => {
    if (state.step !== 'charts' || !state.mapping || !state.report) return
    const { name } = state.report
    const rows = await ask<(string | number)[][]>({ type: 'clean', mapping: state.mapping })
    download('clean-data.csv', toCsv([[name.date, name.category ?? 'Category', name.value], ...rows]))
    toast(`Saved ${count(rows.length)} clean rows`)
  }
  return (
    <>
      <PageHead title="Your data" lead={state.step === 'charts' ? <>{state.name}. It stays in this tab only: reloading the page clears it, and links do not include it.</> : 'Turn your own spreadsheet into charts. It takes about a minute.'} />
      <div ref={top} tabIndex={-1} className="outline-none">
        {state.step === 'start' && <Drop problem={state.problem} onFile={openFile} onSample={() => { void open('wheelhouse-export.csv', () => ask<Opened>({ type: 'openText', text: messySample() })) }} />}
        {state.step === 'reading' && <div className="panel p-6" role="status"><p className="font-semibold">Reading {state.name}</p><div className="mt-4"><Waiting height={300} /></div></div>}
        {state.step === 'columns' && <Columns name={state.name} file={state.file} initial={state.mapping} busy={!!state.busy} onReady={(map) => { void build(map) }} onBack={() => { go({ step: 'start' }) }} />}
        {state.step === 'charts' && state.report && <Results report={state.report} onColumns={() => { go({ ...state, step: 'columns' }) }} onOther={() => { go({ step: 'start' }) }} onClean={() => { void clean() }} />}
      </div>
    </>
  )
}
