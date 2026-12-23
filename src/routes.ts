import { products, seo, shops, brand } from './content.ts'

export interface PageInfo { path: string; title: string; description: string }

/** Every page of the site. The build writes one HTML file for each. */
export const pages: PageInfo[] = [
  { path: '/', title: seo.title, description: seo.description },
  { path: '/app/', title: `Overview | ${brand.name}`, description: `Revenue, orders, busy hours and customer retention for ${brand.business}, a demo coffee chain, with filters you can share by link.` },
  { path: '/app/locations/', title: `Shops | ${brand.name}`, description: `Compare the ${shops.length} ${brand.business} shops by revenue, orders and average ticket.` },
  { path: '/app/products/', title: `Products | ${brand.name}`, description: `Best sellers at ${brand.business}, with revenue, units sold and change on the period before.` },
  { path: '/app/your-data/', title: `Your data | ${brand.name}`, description: 'Drop in a CSV or Excel file and get charts in your browser. Nothing is uploaded.' },
  ...shops.map((s) => ({ path: `/app/locations/${s.id}/`, title: `${s.name} | ${brand.name}`, description: `Sales, busy hours and best sellers at the ${s.name} shop. ${s.note}` })),
  ...products.map((p) => ({ path: `/app/products/${p.id}/`, title: `${p.name} | ${brand.name}`, description: `How ${p.name.toLowerCase()} sells at ${brand.business}: revenue over time, by shop and by hour, and what is bought with it.` })),
]
