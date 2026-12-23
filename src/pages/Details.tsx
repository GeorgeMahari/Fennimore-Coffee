import type { ReactNode } from 'react'
import { CohortChart, DayChart, HoursChart, ProductsChart, RevenueChart, ShopsChart } from '../charts/dashboard'
import { Empty, Loading } from '../components/Empty'
import { Change, Figures } from '../components/Figures'
import { Filters } from '../components/Filters'
import { Icon } from '../components/Icon'
import { Insights } from '../components/Insights'
import { Link } from '../components/Link'
import { PageHead } from '../components/PageHead'
import { categories, products, shops, type Product, type Shop } from '../content'
import { useView } from '../data/client'
import type { Filter } from '../data/query'
import { writeFilter } from '../lib/filters'
import { cents, count, money, percent, range } from '../lib/format'
import { Beat } from './Overview'

const Crumbs = ({ to, name, filter }: { to: string; name: string; filter: Filter }) => (
  <nav aria-label="Breadcrumb"><Link to={to} search={writeFilter({ ...filter, shops: [], categories: [] })} className="link inline-flex min-h-8 items-center gap-1.5 text-[.9375rem]"><Icon name="back" size={16} />{name}</Link></nav>
)

export function ShopPage({ shop, filter: base }: { shop: Shop; filter: Filter }) {
  const filter = { ...base, shops: [shop.id] }
  const { value: view, stale } = useView(filter)
  return (
    <>
      <PageHead above={<Crumbs to="/app/locations/" name="All shops" filter={base} />} title={shop.name} lead={shop.note} filter={filter} filters={<Filters filter={{ ...base, shops: [] }} hide={['shops']} />} />
      {!view ? <Loading /> : !view.orders.value ? <Empty /> : (
        <div className="page-grid grid grid-cols-1 gap-4 xl:grid-cols-12">
          <div className="max-xl:-order-2 xl:col-span-12"><Figures view={view} stale={stale} /></div>
          <div className="grid min-w-0 grid-rows-[1fr_auto] gap-4 xl:col-span-8"><RevenueChart className="h-full" view={view} stale={stale} /><Beat view={view} stale={stale} /></div>
          <div className="max-xl:-order-1 xl:col-span-4"><Insights view={view} stale={stale} limit={3} /></div>
          <div className="xl:col-span-5"><ProductsChart className="h-full" view={view} stale={stale} /></div>
          <div className="xl:col-span-7"><HoursChart className="h-full" view={view} stale={stale} /></div>
          <div className="xl:col-span-12"><CohortChart view={view} stale={stale} /></div>
        </div>
      )}
    </>
  )
}

export function ProductPage({ product, filter: base }: { product: Product; filter: Filter }) {
  const filter = { from: base.from, to: base.to, shops: base.shops, categories: [], product: product.id }
  const { value: view, stale } = useView(filter)
  const category = categories.find((c) => c.id === product.category)!
  return (
    <>
      <PageHead above={<Crumbs to="/app/products/" name="All products" filter={base} />} title={product.name} lead={`${category.name}, ${cents(product.price)}.${product.season ? ` Sells best in ${product.season}.` : ''}`} filter={filter} filters={<Filters filter={{ ...base, categories: [] }} hide={['categories']} />} />
      {!view ? <Loading /> : !view.orders.value ? <Empty /> : (
        <div className="page-grid grid grid-cols-1 gap-4 xl:grid-cols-12">
          <div className="max-xl:-order-2 xl:col-span-12"><Figures view={view} stale={stale} product /></div>
          <div className="xl:col-span-8"><RevenueChart className="h-full" view={view} stale={stale} /></div>
          <section aria-labelledby="together" className="panel p-4 max-xl:-order-1 md:p-5 xl:col-span-4">
            <h2 id="together" className="text-xl">Bought together</h2>
            <p className="text-sm text-soft">Share of orders with {product.name.toLowerCase()} that also include</p>
            <ul data-live data-stale={stale} className="mt-4 grid gap-4">
              {view.together.map((t) => (
                <li key={t.id}>
                  <div className="flex justify-between gap-3"><Link to={`/app/products/${t.id}/`} search={writeFilter({ ...base, categories: [] })} className="link">{products.find((p) => p.id === t.id)!.name}</Link><span className="num font-semibold">{percent(t.share)}</span></div>
                  <div aria-hidden="true" className="mt-1.5 h-2 overflow-hidden rounded-full bg-sunk"><div className="h-full w-full origin-left rounded-full bg-action transition-transform duration-[400ms] ease-out" style={{ transform: `scaleX(${t.share / view.together[0]!.share})` }} /></div>
                </li>
              ))}
            </ul>
          </section>
          <div className="xl:col-span-6"><ShopsChart className="h-full" view={view} stale={stale} /></div>
          <div className="xl:col-span-6"><DayChart className="h-full" view={view} stale={stale} /></div>
        </div>
      )}
    </>
  )
}

function Listing({ head, rows, stale }: { head: string[]; rows: { key: string; cells: ReactNode[] }[]; stale: boolean }) {
  return (
    // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scrolling area must be reachable by keyboard
    <div className="panel overflow-x-auto px-4 md:px-5" tabIndex={0} role="region" aria-label="Table" data-live data-stale={stale}>
      <table className="data-table"><thead><tr>{head.map((h, i) => <th key={h} scope="col" className={i ? 'r' : ''}>{h}</th>)}</tr></thead>
        <tbody>{rows.map((r) => <tr key={r.key} className="last:[&>*]:border-0 hover:bg-wash/50">{r.cells.map((c, i) => (i ? <td key={i} className="r">{c}</td> : <th key={i} scope="row" className="min-w-40 !py-3">{c}</th>))}</tr>)}</tbody></table>
    </div>
  )
}

export function ShopList({ filter: base }: { filter: Filter }) {
  const filter = { ...base, shops: [] }
  const { value: view, stale } = useView(filter)
  const days = filter.to - filter.from + 1
  return (
    <>
      <PageHead title="Shops" lead={<>Compare all {shops.length} shops, then open one for the detail. <span data-live>{range(filter.from, filter.to)}.</span></>} filter={filter} filters={<Filters filter={filter} hide={['shops']} />} />
      {!view ? <Loading /> : !view.orders.value ? <Empty /> : (
        <div className="grid gap-4">
          <Listing stale={stale} head={['Shop', 'Revenue', 'Change', 'Orders', 'Per order']} rows={view.shops.toSorted((a, b) => b.revenue - a.revenue).map((s) => ({ key: s.id, cells: [
            <span key="n" className="flex items-center gap-2.5"><span aria-hidden="true" className="size-3 flex-none rounded-[3px]" style={{ background: `var(--c-${s.id})` }} /><Link to={`/app/locations/${s.id}/`} search={writeFilter(filter)} className="link">{shops.find((x) => x.id === s.id)!.name}</Link></span>,
            money(s.revenue), <span key="c" className="flex justify-end [&_span+span]:sr-only"><Change measure={{ value: s.revenue, previous: s.before }} days={days} /></span>, count(s.orders), cents(s.orders ? s.revenue / s.orders : 0)] }))} />
          <RevenueChart view={view} stale={stale} />
        </div>
      )}
    </>
  )
}

export function ProductList({ filter }: { filter: Filter }) {
  const { value: view, stale } = useView(filter)
  const days = filter.to - filter.from + 1
  return (
    <>
      <PageHead title="Products" lead={<>Everything on the menu, best sellers first. <span data-live>{range(filter.from, filter.to)}.</span></>} filter={filter} filters={<Filters filter={filter} />} />
      {!view ? <Loading /> : !view.orders.value ? <Empty /> : (
        <Listing stale={stale} head={['Product', 'Revenue', 'Change', 'Sold', 'Share']} rows={view.products.filter((p) => p.units).map((p) => ({ key: p.id, cells: [
          <Link key="n" to={`/app/products/${p.id}/`} search={writeFilter({ ...filter, categories: [] })} className="link">{products.find((x) => x.id === p.id)!.name}</Link>,
          money(p.revenue), <span key="c" className="flex justify-end [&_span+span]:sr-only"><Change measure={{ value: p.revenue, previous: p.before }} days={days} /></span>, count(p.units), percent(p.revenue / view.revenue.value)] }))} />
      )}
    </>
  )
}
