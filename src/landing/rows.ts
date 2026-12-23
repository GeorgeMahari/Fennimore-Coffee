import { shops } from '../content.ts'

const sum = (row: number[]) => row.reduce((a, b) => a + b, 0)
/** Largest shop at the back, so no row hides another. */
export function rowsBySize(skyline: number[][]): [number[][], string[]] {
  const order = skyline.map((_, i) => i).sort((a, b) => sum(skyline[b]!) - sum(skyline[a]!))
  return [order.map((i) => skyline[i]!), order.map((i) => shops[i]!.color.light)]
}
