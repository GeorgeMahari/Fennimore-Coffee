import { CohortChart, HoursChart, ProductsChart, RevenueChart, ShopsChart } from '../charts/dashboard'
import { DayStrip } from '../components/DayStrip'
import { Empty, Loading } from '../components/Empty'
import { Figures } from '../components/Figures'
import { Filters } from '../components/Filters'
import { Insights } from '../components/Insights'
import { PageHead } from '../components/PageHead'
import { brand, shops } from '../content'
import { OPEN } from '../data/calendar'
import { useView } from '../data/client'
import type { Filter, View } from '../data/query'
import { hours, range } from '../lib/format'

export function Beat({ view, stale }: { view: View; stale: boolean }) {
  const peak = view.hours.indexOf(Math.max(...view.hours))
  return (
    <section aria-label="The average day" className="panel grid items-center gap-x-8 gap-y-3 p-4 md:grid-cols-[auto_minmax(0,1fr)] md:p-5" data-live data-stale={stale}>
      <div><h2 className="text-xl">The beat of the day</h2><p className="text-sm text-soft">An average day, by hour. It peaks at {hours(peak + OPEN, peak + OPEN + 1)}.</p></div>
      <DayStrip hours={view.hours} />
    </section>
  )
}

export function Overview({ filter }: { filter: Filter }) {
  const { value: view, stale } = useView(filter)
  return (
    <>
      <PageHead title="Overview" lead={<>{brand.business}, {shops.length} shops. <span data-live>{range(filter.from, filter.to)}.</span></>} filter={filter} filters={<Filters filter={filter} />} />
      {!view ? <Loading /> : !view.orders.value ? <Empty /> : (
        <div className="page-grid grid grid-cols-1 gap-4 xl:grid-cols-12">
          <div className="xl:col-span-12"><Figures view={view} stale={stale} /></div>
          <div className="grid grid-rows-[1fr_auto_auto] gap-4 max-xl:contents xl:col-span-8">
            <div className="max-xl:order-2"><RevenueChart className="h-full" view={view} stale={stale} /></div>
            <div className="max-xl:order-3"><Beat view={view} stale={stale} /></div>
            <div className="max-xl:order-3"><ShopsChart view={view} stale={stale} /></div>
          </div>
          <div className="max-xl:order-1 xl:col-span-4"><Insights view={view} stale={stale} /></div>
          <div className="max-xl:order-4 xl:col-span-5"><ProductsChart className="h-full" view={view} stale={stale} /></div>
          <div className="max-xl:order-4 xl:col-span-7"><HoursChart className="h-full" view={view} stale={stale} /></div>
          <div className="max-xl:order-4 xl:col-span-12"><CohortChart view={view} stale={stale} /></div>
        </div>
      )}
    </>
  )
}
