import { expect, it } from 'vitest'
import { LAST } from '../data/calendar.ts'
import { readFilter, writeFilter } from './filters.ts'

it('keeps every view through the address and back', () => {
  for (const s of ['', '?days=30', '?days=365&shops=old-mill', '?from=2026-01-05&to=2026-02-10&categories=bakery,lunch']) expect(writeFilter(readFilter(s))).toBe(s)
})
it('survives nonsense', () => {
  expect(readFilter('?from=2026-99-99&to=x&shops=mars&days=7')).toEqual({ from: LAST - 89, to: LAST, shops: [], categories: [] })
  expect(readFilter('?from=2030-01-01&to=2020-01-01')).toMatchObject({ from: 0, to: LAST })
  expect(readFilter('?from=2026-03-10&to=2026-03-01')).toEqual(readFilter('?from=2026-03-01&to=2026-03-10'))
})
