import { describe, expect, it } from 'vitest'
import { landing } from '../content.ts'
import { analyse, cleanRows, detect, readDate, readNumber, toTable } from './analyse.ts'
import { FileProblem, parseText, readFile } from './read.ts'
import { messySample } from './sample.ts'

const bytes = (s: string) => new TextEncoder().encode(s).buffer as ArrayBuffer
const run = (csv: string) => {
  const table = toTable(parseText(csv))
  const found = detect(table)
  if (!found) throw new Error('nothing detected')
  return { table, found, report: analyse(table, found.mapping) }
}

describe('readNumber', () => {
  it.each([
    ['1,234.50', 1234.5], ['1.234,50', 1234.5], ['€ 12,5', 12.5], ['$1,200', 1200], ['12.5', 12.5], ['(45.00)', -45], ['-3', -3], ['-€3.20', -3.2],
    ['1 234,5', 1234.5], ["1'234.50", 1234.5], ['99 RON', 99], ['1.234.567', 1234567], [7, 7],
  ])('reads %s', (input, expected) => expect(readNumber(input)).toBe(expected))
  it.each(['', 'see invoice', '12/03/2026', 'A12', null, '-', '2026-01-01'])('refuses %s', (input) => expect(readNumber(input)).toBeNull())
})

describe('readDate', () => {
  const at = (iso: string) => Date.parse(iso)
  it.each([
    ['2026-03-04', 'dmy', '2026-03-04'], ['2026-03-04 10:20', 'dmy', '2026-03-04'], ['2026-03-04T10:20:00Z', 'dmy', '2026-03-04'], ['03/04/2026', 'dmy', '2026-04-03'], ['03/04/2026', 'mdy', '2026-03-04'],
    ['25/12/2025', 'mdy', '2025-12-25'], ['4.3.26', 'dmy', '2026-03-04'], ['4 Mar 2026', 'dmy', '2026-03-04'], ['March 4, 2026', 'dmy', '2026-03-04'], ['Sat 7 Mar 2026', 'dmy', '2026-03-07'], ['04-Mar-26', 'dmy', '2026-03-04'],
  ] as const)('reads %s as %s', (input, order, iso) => expect(readDate(input, order)).toBe(at(iso)))
  it.each(['31/02/2026', 'last week?', '', '12.50', '99/99/2026'])('refuses %s', (input) => expect(readDate(input, 'dmy')).toBeNull())
})

describe('messy files', () => {
  it('understands the sample file', () => {
    const { table, found, report } = run(messySample())
    expect(table.headers).toEqual(['Receipt no', 'Date', 'Department', 'Total', 'Note'])
    expect(found.mapping).toEqual({ date: 1, value: 3, category: 2, order: 'dmy' })
    expect(found.ambiguousDates).toBe(false)
    expect(report.used + report.skippedTotal).toBe(report.read)
    expect(report.reasons.map((r) => r.reason)).toContain('Summary row')
    expect(report.groups.map((g) => g.name).sort()).toEqual(['Accessories', 'Bike repair', 'Helmets', 'Not specified', 'Rentals', 'Tyres'])
    expect(report.currency).toBe('€')
    expect(report.from >= '2026-05-01' && report.to <= '2026-09-30').toBe(true)
    expect(report.step).toBe('week')
  })
  it('asks when dates could be read both ways', () => {
    expect(run('date,sales\n03/04/2026,5\n05/04/2026,6').found.ambiguousDates).toBe(true)
    const us = run('date,sales\n03/04/2026,5\n03/25/2026,6').found
    expect(us.ambiguousDates).toBe(false)
    expect(us.mapping.order).toBe('mdy')
  })
  it('works without a category and without a header', () => {
    expect(run('2026-01-01,10\n2026-01-02,20').report.total).toBe(30)
    expect(run('day,amount\n2026-01-01,10').found.mapping.category).toBeNull()
  })
  it('averages incomplete weeks over the days they have', () => {
    const days = Array.from({ length: 100 }, (_, i) => `${new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10)},10`)
    const { report } = run(['date,sales', ...days].join('\n'))
    expect(report.step).toBe('week')
    expect(report.series.every((s) => Math.abs(s.perDay - 10) < 1e-9)).toBe(true)
  })
  it('names the spreadsheet row of a skipped line', () => {
    expect(run('date,sales\n2026-01-01,5\n2026-01-02,oops\n2026-01-03,6\n2026-01-04,7').report.skipped[0]).toMatchObject({ row: 3, reason: 'Value is not a number' })
  })
  it('gives up politely when there is nothing to chart', () => {
    expect(detect(toTable(parseText('name,city\nAna,Iasi\nDan,Cluj')))).toBeNull()
  })
})

it('reads the landing page example as shown there', () => {
  const table = toTable(parseText(['Date;Department;Total', ...landing.messy.lines.map((l) => l.raw)].join('\n')))
  const mapping = { date: 0, value: 2, category: 1, order: 'dmy' } as const
  const { skipped, groups } = analyse(table, mapping)
  expect(skipped.map((s) => s.reason)).toEqual(landing.messy.lines.flatMap((l) => l.skipped ?? []))
  const shown = cleanRows(table, mapping).map(([d, g, v]) => [new Date(d as string).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }), g, (v as number).toLocaleString('en-US', { minimumFractionDigits: 2 })])
  expect(shown).toEqual(landing.messy.lines.flatMap((l) => (l.read ? [l.read] : [])))
  expect(groups).toHaveLength(2)
})

describe('readFile', () => {
  it('explains files it cannot read', async () => {
    await expect(readFile('a.csv', new ArrayBuffer(0))).rejects.toThrow('empty')
    await expect(readFile('a.xls', new Uint8Array([0xd0, 0xcf, 0x11, 0xe0]).buffer)).rejects.toThrow('old Excel format')
    await expect(readFile('a.pdf', bytes('%PDF-1.7 something'))).rejects.toBeInstanceOf(FileProblem)
    await expect(readFile('a.csv', bytes('only one line'))).rejects.toThrow('no rows')
  })
  it('reads old Windows encodings', async () => {
    const rows = await readFile('a.csv', new Uint8Array([...'item,sum\ncaf'].map((c) => c.charCodeAt(0)).concat(0xe9, 0x2c, 0x35)).buffer)
    expect(rows[1]).toEqual(['café', '5'])
  })
})
