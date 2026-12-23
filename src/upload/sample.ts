import { random } from '../data/generate.ts'

/** A deliberately untidy export: title rows, mixed dates, currency signs, decimal commas, typos, blanks and a total. */
export function messySample(): string {
  const rand = random(7)
  const items: [string, number][] = [['Bike repair', 48], ['Tyres', 32], ['Helmets', 55], ['Accessories', 18], ['Rentals', 40]]
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  const two = (n: number) => String(n).padStart(2, '0')
  const lines = ['Wheelhouse Cycles;;;;', 'Export created 02.10.2026;;;;', ';;;;', 'Receipt no;Date;Department;Total;Note']
  let receipt = 48210, sum = 0
  for (let d = 0; d < 153; d++) {
    const day = new Date(Date.UTC(2026, 4, 1 + d))
    const weekend = day.getUTCDay() === 6 ? 2 : day.getUTCDay() === 0 ? 0 : 1
    const rows = Math.round((3 + rand() * 3) * weekend * (1 + d / 400))
    for (let n = 0; n < rows; n++) {
      const [name, price] = items[Math.floor(rand() ** 1.4 * items.length)]!
      const value = price * (0.6 + rand() * 1.4)
      sum += value
      const [y, m, dd] = [day.getUTCFullYear(), day.getUTCMonth() + 1, day.getUTCDate()]
      const r = rand()
      const date = r < 0.62 ? `${two(dd)}/${two(m)}/${y}` : r < 0.8 ? `${y}-${two(m)}-${two(dd)}` : r < 0.97 ? `${dd} ${months[m - 1]} ${y}` : r < 0.985 ? '' : 'last week?'
      const v = rand()
      const amount = v < 0.5 ? `€${value.toFixed(2)}` : v < 0.8 ? value.toFixed(2).replace('.', ',') : v < 0.975 ? `€ ${value.toFixed(2)}` : v < 0.99 ? '' : 'see invoice'
      const c = rand()
      const department = c < 0.8 ? name : c < 0.88 ? name.toUpperCase() : c < 0.96 ? ` ${name.toLowerCase()} ` : ''
      lines.push(`${receipt++};${date};${department};${amount};${rand() < 0.04 ? '"paid cash; no receipt"' : ''}`)
    }
    if (rand() < 0.05) lines.push(';;;;')
  }
  lines.push(`TOTAL;;;€${sum.toFixed(2)};`)
  return lines.join('\r\n')
}
