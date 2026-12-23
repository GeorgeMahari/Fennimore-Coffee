import { useEffect } from 'react'
import { Shell } from '../components/Shell'
import { products, shops } from '../content'
import { warmUp } from '../data/client'
import type { Filter } from '../data/query'
import { ProductList, ProductPage, ShopList, ShopPage } from './Details'
import { NotFound } from './NotFound'
import { Overview } from './Overview'
import { YourData } from './YourData'

function Page({ path, filter }: { path: string; filter: Filter }) {
  if (path === '/app/') return <Overview filter={filter} />
  if (path === '/app/locations/') return <ShopList filter={filter} />
  if (path === '/app/products/') return <ProductList filter={filter} />
  if (path === '/app/your-data/') return <YourData />
  const [, , kind, id] = path.split('/')
  const shop = kind === 'locations' && shops.find((s) => s.id === id)
  if (shop) return <ShopPage key={id} shop={shop} filter={filter} />
  const product = kind === 'products' && products.find((p) => p.id === id)
  if (product) return <ProductPage key={id} product={product} filter={filter} />
  return <NotFound />
}

export default function Dashboard({ path, filter }: { path: string; filter: Filter }) {
  // Prepare the figures once the page is idle, so the first filter change answers at once.
  useEffect(() => {
    const timer = setTimeout(warmUp, 1500)
    return () => { clearTimeout(timer) }
  }, [])
  return <Shell filter={filter}><Page path={path} filter={filter} /></Shell>
}
