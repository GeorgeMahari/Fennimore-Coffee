/**
 * Everything a rebrand needs: product name, demo business, colours, texts, shops, products, prices and contact.
 * The demo dataset is generated from the shops and products below, so changing them changes every chart.
 */

export const brand = {
  name: 'PULSE',
  /** The fictional business shown in the demo. */
  business: 'Fennimore Coffee',
  siteUrl: 'https://georgemahari.github.io',
  locale: 'en-US',
  currency: 'USD',
}

/** Each name becomes a CSS variable: --c-<name>. Text pairs are checked for WCAG AA in both themes. */
export const colors = {
  light: {
    ground: '#F2F6F3', panel: '#FFFFFF', sunk: '#E7EEE9', line: '#D3DED7', edge: '#7C9085',
    ink: '#13261F', soft: '#4C6056', action: '#0A6B4E', 'on-action': '#FFFFFF', wash: '#DDEFE6',
    good: '#0A6B4E', bad: '#A93512', muted: '#A9B8B0',
    heat0: '#EDF4F0', heat1: '#B9DDCD', heat2: '#6DB79A', heat3: '#1F8763', heat4: '#0B4A37',
  },
  dark: {
    ground: '#0D1713', panel: '#14231D', sunk: '#0A120F', line: '#263A31', edge: '#6F867B',
    ink: '#EAF3EE', soft: '#A5B8AE', action: '#6FD3AE', 'on-action': '#08150F', wash: '#1B3A2E',
    good: '#6FD3AE', bad: '#FF9A78', muted: '#50655B',
    heat0: '#1A2C25', heat1: '#1F4A3A', heat2: '#2A7A5D', heat3: '#4FB48F', heat4: '#B5F0D8',
  },
}

export const contact = {
  href: 'https://www.upwork.com/freelancers/~01d0d1349f59ba15b8',
  label: 'Message me on Upwork',
}

export type CategoryId = 'espresso' | 'brewed' | 'cold' | 'bakery' | 'lunch'
export const categories: { id: CategoryId; name: string }[] = [
  { id: 'espresso', name: 'Espresso drinks' },
  { id: 'brewed', name: 'Filter and tea' },
  { id: 'cold', name: 'Cold drinks' },
  { id: 'bakery', name: 'Bakery' },
  { id: 'lunch', name: 'Lunch' },
]

/** How a shop's day looks. Used only by the demo data generator. */
export type Rhythm = 'commuter' | 'neighbourhood' | 'campus' | 'waterfront'

export interface Shop {
  id: string
  name: string
  note: string
  rhythm: Rhythm
  /** Average orders on a normal weekday. */
  ordersPerDay: number
  /** Change in demand over the year: 0.1 means 10% busier at the end than at the start. */
  drift: number
  color: { light: string; dark: string }
}

export const shops: Shop[] = [
  { id: 'station-arcade', name: 'Station Arcade', note: 'Inside the rail station. Commuters, two sharp peaks.', rhythm: 'commuter', ordersPerDay: 262, drift: 0.06, color: { light: '#0A8A63', dark: '#2FA57C' } },
  { id: 'harbour-street', name: 'Harbour Street', note: 'On the waterfront. Weekends and summer carry the year.', rhythm: 'waterfront', ordersPerDay: 214, drift: 0.12, color: { light: '#D9481C', dark: '#E2663C' } },
  { id: 'university-quarter', name: 'University Quarter', note: 'Next to campus. Busy in term, quiet in the holidays.', rhythm: 'campus', ordersPerDay: 196, drift: 0.09, color: { light: '#3B6FD1', dark: '#5F8FE8' } },
  { id: 'old-mill', name: 'Old Mill', note: 'Residential. Regulars, slow mornings, long lunches.', rhythm: 'neighbourhood', ordersPerDay: 158, drift: -0.38, color: { light: '#8E3A8C', dark: '#B95CB4' } },
]

/** What the people on shift are called. Used in the staffing insights. */
export const staff = { a: 'a barista', one: 'barista', many: 'baristas' }

export interface Product {
  id: string
  name: string
  category: CategoryId
  price: number
  /** Relative popularity. */
  weight: number
  /** Time of day it sells best. */
  peak: 'morning' | 'midday' | 'afternoon' | 'allday'
  /** Season it sells best. */
  season?: 'summer' | 'winter' | 'autumn'
}

export const products: Product[] = [
  { id: 'flat-white', name: 'Flat white', category: 'espresso', price: 4.4, weight: 19, peak: 'morning' },
  { id: 'cappuccino', name: 'Cappuccino', category: 'espresso', price: 4.3, weight: 14, peak: 'morning' },
  { id: 'latte', name: 'Latte', category: 'espresso', price: 4.6, weight: 17, peak: 'allday' },
  { id: 'espresso', name: 'Espresso', category: 'espresso', price: 2.9, weight: 8, peak: 'allday' },
  { id: 'pumpkin-latte', name: 'Pumpkin spice latte', category: 'espresso', price: 5.6, weight: 9, peak: 'afternoon', season: 'autumn' },
  { id: 'batch-brew', name: 'Batch brew', category: 'brewed', price: 3.2, weight: 11, peak: 'morning' },
  { id: 'pour-over', name: 'Pour-over', category: 'brewed', price: 5.2, weight: 4, peak: 'midday' },
  { id: 'pot-of-tea', name: 'Pot of tea', category: 'brewed', price: 3.6, weight: 6, peak: 'afternoon' },
  { id: 'hot-chocolate', name: 'Hot chocolate', category: 'brewed', price: 4.5, weight: 5, peak: 'afternoon', season: 'winter' },
  { id: 'cold-brew', name: 'Cold brew', category: 'cold', price: 4.8, weight: 9, peak: 'afternoon', season: 'summer' },
  { id: 'iced-latte', name: 'Iced latte', category: 'cold', price: 5.1, weight: 10, peak: 'afternoon', season: 'summer' },
  { id: 'lemonade', name: 'House lemonade', category: 'cold', price: 4.2, weight: 5, peak: 'midday', season: 'summer' },
  { id: 'butter-croissant', name: 'Butter croissant', category: 'bakery', price: 3.4, weight: 13, peak: 'morning' },
  { id: 'cinnamon-bun', name: 'Cinnamon bun', category: 'bakery', price: 3.9, weight: 9, peak: 'morning' },
  { id: 'banana-bread', name: 'Banana bread', category: 'bakery', price: 3.7, weight: 7, peak: 'afternoon' },
  { id: 'grilled-cheese', name: 'Grilled cheese', category: 'lunch', price: 7.9, weight: 6, peak: 'midday' },
  { id: 'soup-of-the-day', name: 'Soup of the day', category: 'lunch', price: 6.8, weight: 4, peak: 'midday', season: 'winter' },
  { id: 'chicken-sandwich', name: 'Chicken sandwich', category: 'lunch', price: 8.4, weight: 6, peak: 'midday' },
]

/** Promotions in the demo year. Dates are inclusive. */
export const promotions: { name: string; from: string; to: string; category: CategoryId; discount: number; lift: number }[] = [
  { name: 'New Year bakery week', from: '2026-01-12', to: '2026-01-18', category: 'bakery', discount: 0.2, lift: 1.7 },
  { name: 'Iced coffee fortnight', from: '2026-06-15', to: '2026-06-28', category: 'cold', discount: 0.15, lift: 1.6 },
  { name: 'Lunch deal week', from: '2026-10-05', to: '2026-10-11', category: 'lunch', discount: 0.25, lift: 2.1 },
]

export const seo = {
  title: 'PULSE | See what your sales data is telling you',
  description: 'A business analytics dashboard demo. Explore a year of sales from a four-shop coffee chain, or drop in your own CSV or Excel file and get charts in seconds.',
}

export const landing = {
  headline: 'Your sales data already knows what to fix.',
  intro: 'PULSE turns till exports into clear charts and a short list of things worth doing next. Explore a year at a four-shop coffee chain, or bring your own spreadsheet.',
  open: 'Open dashboard',
  own: 'Try it with your file',
  skylineAlt: 'Bar model of monthly revenue: twelve months across, four coffee shops deep.',
  skylineCaption: 'Twelve months, four shops. Each bar is one month of revenue.',
  day: {
    title: 'Every business has a beat',
    intro: 'Scroll through one Saturday at the Harbour Street shop. The dashboard draws the same strip for any shop and any dates you choose.',
    /** Shown from the given hour onwards. */
    moments: [
      { hour: 7, text: 'Doors open. One barista is plenty.' },
      { hour: 9, text: 'The queue starts to build.' },
      { hour: 10, text: 'This is the rush. A second pair of hands pays for itself here.' },
      { hour: 13, text: 'Lunch holds steady, then thins out.' },
      { hour: 16, text: 'Quiet hours. A good time for prep, not for extra staff.' },
      { hour: 19, text: 'Closed. You can see when the day was made.' },
    ],
  },
  messy: {
    title: 'Messy spreadsheets are welcome',
    intro: 'Mixed dates, currency signs, decimal commas, blank rows. PULSE reads the file, shows you what it understood and tells you exactly what it skipped.',
    action: 'Try your own file',
    privacy: 'Files are read in your browser. Nothing is uploaded.',
    /** Raw lines and what the reader makes of them. A test keeps the two in step. */
    lines: [
      { raw: '03/05/2026;Tyres;€41.20', read: ['3 May 2026', 'Tyres', '41.20'] },
      { raw: '2026-05-04; TYRES ;41,20', read: ['4 May 2026', 'Tyres', '41.20'] },
      { raw: '16 May 2026;;€ 1.055,00', read: ['16 May 2026', 'Not specified', '1,055.00'] },
      { raw: 'last week?;Helmets;€48.10', skipped: 'Date not understood' },
      { raw: 'TOTAL;;€1,185.50', skipped: 'Summary row' },
    ] as { raw: string; read?: string[]; skipped?: string }[],
  },
  close: {
    title: 'See it with real questions in mind',
    intro: 'Which shop is slipping? When do you need another barista? What sold because of the promotion, and what would have sold anyway?',
    previewAlt: 'The PULSE overview page with key figures, insights and a revenue chart.',
  },
  footer: 'Fennimore Coffee is a fictional business and all of its figures are generated demo data.',
}

export const app = {
  demoLabel: 'Demo data',
  nav: { overview: 'Overview', locations: 'Shops', products: 'Products', upload: 'Your data' },
  privacy: 'Your file stays on this device. Nothing is uploaded.',
  empty: { title: 'No sales match these filters', body: 'Try a longer date range or add another shop or category.', action: 'Clear filters' },
}
