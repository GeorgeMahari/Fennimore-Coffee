import { useRef, useState } from 'react'
import { categories, shops } from '../content'
import { FIRST_DAY, LAST, toDay, toIso } from '../data/calendar'
import type { Filter } from '../data/query'
import { presets, writeFilter } from '../lib/filters'
import { date, range } from '../lib/format'
import { navigate, usePlace } from '../lib/router'
import { Icon } from './Icon'
import { Menu } from './Menu'

type Set = (change: Partial<Filter>) => void

const periodName = (f: Filter) => presets.find((p) => f.to === LAST && p.days === f.to - f.from + 1)?.label ?? `${date(toIso(f.from))} to ${date(toIso(f.to))}`
const chosen = (ids: string[], all: { id: string; name: string }[], everything: string, many: string) =>
  !ids.length ? everything : ids.length === 1 ? all.find((x) => x.id === ids[0])!.name : `${ids.length} ${many}`

function Period({ filter, set, done }: { filter: Filter; set: Set; done?: () => void }) {
  const [from, setFrom] = useState(toIso(filter.from))
  const [to, setTo] = useState(toIso(filter.to))
  const wrong = !from || !to ? 'Choose both dates.' : from > to ? 'The start date is after the end date.' : toDay(from) < 0 || toDay(to) > LAST ? `Demo data runs from ${date(FIRST_DAY)} to ${date(toIso(LAST))}.` : ''
  return (
    <div>
      <ul>
        {presets.map((p) => {
          const on = filter.to === LAST && filter.to - filter.from + 1 === p.days
          return (
            <li key={p.days}>
              <button type="button" aria-pressed={on} onClick={() => { set({ from: LAST - p.days + 1, to: LAST }); setFrom(toIso(LAST - p.days + 1)); setTo(toIso(LAST)); done?.() }}
                className={`flex min-h-11 w-full items-center justify-between rounded-control px-3 text-left hover:bg-wash ${on ? 'font-semibold' : ''}`}>
                {p.label}{on && <Icon name="check" size={16} />}
              </button>
            </li>
          )
        })}
      </ul>
      <form className="mt-2 border-t border-line px-3 pt-3 pb-2" onSubmit={(e) => { e.preventDefault(); if (!wrong) { set({ from: toDay(from), to: toDay(to) }); done?.() } }}>
        <div className="grid gap-2">
          <label className="grid grid-cols-[3rem_1fr] items-center gap-2 text-sm">From<input type="date" className="field" value={from} min={FIRST_DAY} max={toIso(LAST)} onChange={(e) => { setFrom(e.target.value) }} /></label>
          <label className="grid grid-cols-[3rem_1fr] items-center gap-2 text-sm">To<input type="date" className="field" value={to} min={FIRST_DAY} max={toIso(LAST)} onChange={(e) => { setTo(e.target.value) }} /></label>
        </div>
        <p role="alert" className="mt-2 text-sm text-bad empty:hidden">{wrong}</p>
        <button type="submit" disabled={!!wrong} className="btn btn-quiet mt-3 w-full disabled:opacity-60">Use these dates</button>
      </form>
    </div>
  )
}

function Several({ legend, all, ids, onChange, everything, dots }: { legend: string; all: { id: string; name: string }[]; ids: string[]; onChange: (ids: string[]) => void; everything: string; dots?: boolean }) {
  const toggle = (id: string) => {
    const next = ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]
    onChange(next.length === all.length ? [] : all.filter((x) => next.includes(x.id)).map((x) => x.id))
  }
  return (
    <fieldset>
      <legend className="sr-only">{legend}</legend>
      <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-control px-3 hover:bg-wash"><input type="checkbox" className="size-4.5 accent-action" checked={!ids.length} onChange={() => { onChange([]) }} />{everything}</label>
      {all.map((x) => (
        <label key={x.id} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-control px-3 hover:bg-wash">
          <input type="checkbox" className="size-4.5 accent-action" checked={ids.includes(x.id)} onChange={() => { toggle(x.id) }} />
          {dots && <span aria-hidden="true" className="size-3 rounded-[3px]" style={{ background: `var(--c-${x.id})` }} />}{x.name}
        </label>
      ))}
    </fieldset>
  )
}

/** One row above everything it controls. On phones the same fields open in a sheet. */
export function Filters({ filter, hide = [] }: { filter: Filter; hide?: ('shops' | 'categories')[] }) {
  const { path } = usePlace()
  const sheet = useRef<HTMLDialogElement>(null)
  const set: Set = (change) => { navigate(path, writeFilter({ ...filter, ...change }), true) }
  const showShops = !hide.includes('shops'), showCategories = !hide.includes('categories')
  const count = (showShops && filter.shops.length ? 1 : 0) + (showCategories && filter.categories.length ? 1 : 0)
  const changed = writeFilter(filter) !== ''
  const clear = changed && <button type="button" className="btn text-action hover:underline" onClick={() => { navigate(path, '', true) }}>Clear</button>
  const shopFields = <Several legend="Shops" all={shops} ids={filter.shops} everything="All shops" dots onChange={(ids) => { set({ shops: ids }) }} />
  const categoryFields = <Several legend="Categories" all={categories} ids={filter.categories} everything="All categories" onChange={(ids) => { set({ categories: ids }) }} />
  return (
    <div role="group" aria-label="Filters" data-live>
      <div className="hidden flex-wrap items-center gap-2 md:flex">
        <Menu icon="calendar" label="Period" value={periodName(filter)} active={!filter.to || filter.from !== LAST - 89 || filter.to !== LAST}>{(close) => <Period key={`${filter.from}-${filter.to}`} filter={filter} set={set} done={close} />}</Menu>
        {showShops && <Menu icon="shop" label="Shops" value={chosen(filter.shops, shops, 'All shops', 'shops')} active={filter.shops.length > 0}>{() => shopFields}</Menu>}
        {showCategories && <Menu icon="tag" label="Categories" value={chosen(filter.categories, categories, 'All categories', 'categories')} active={filter.categories.length > 0}>{() => categoryFields}</Menu>}
        {clear}
      </div>
      <div className="flex items-center gap-2 md:hidden">
        <button type="button" className="btn min-w-0 flex-1 justify-between border border-edge bg-panel font-medium" onClick={() => sheet.current?.showModal()}>
          <span className="flex min-w-0 items-center gap-2"><Icon name="filter" size={18} className="text-soft" /><span className="truncate">{periodName(filter)}</span></span>
          {count > 0 && <span className="rounded-full bg-wash px-2 text-sm">+{count}<span className="sr-only"> more filters</span></span>}
        </button>
        {clear}
      </div>
      {/* A tap on the backdrop closes it, as Escape and the close button do. */}
      {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions */}
      <dialog ref={sheet} className="sheet md:hidden" aria-label="Filters" onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close() }}>
        <div className="flex items-center justify-between border-b border-line py-2 pr-2 pl-5"><h2 className="text-xl">Filters</h2><button type="button" className="btn-icon" aria-label="Close filters" onClick={() => sheet.current?.close()}><Icon name="close" /></button></div>
        <div className="overflow-y-auto px-2 pt-2 pb-4">
          <h3 className="px-3 pt-2 text-base">Period</h3><Period key={`${filter.from}-${filter.to}`} filter={filter} set={set} />
          {showShops && <><h3 className="px-3 pt-4 text-base">Shops</h3>{shopFields}</>}
          {showCategories && <><h3 className="px-3 pt-4 text-base">Categories</h3>{categoryFields}</>}
        </div>
        <div className="sticky bottom-0 border-t border-line bg-panel p-4"><button type="button" className="btn btn-main w-full" onClick={() => sheet.current?.close()}>Show results</button></div>
      </dialog>
      <p className="sr-only" aria-live="polite">{range(filter.from, filter.to)}</p>
    </div>
  )
}
