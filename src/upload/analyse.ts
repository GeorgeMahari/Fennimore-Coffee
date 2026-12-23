/** Turns rows of unknown origin into clean records. Pure functions, used by the upload worker and the tests. */

export type Cell = string | number | boolean | Date | null | undefined
/** `start` is the row number of the first data row, as a spreadsheet would show it. */
export interface Table { headers: string[]; rows: Cell[][]; start: number }

export type DateOrder = 'dmy' | 'mdy' | 'ymd'
export interface Mapping { date: number; value: number; category: number | null; order: DateOrder }

export interface Detected {
  mapping: Mapping
  /** True when 03/04 could be either 3 April or March 4 and nothing in the file settles it. */
  ambiguousDates: boolean
  /** What each column seems to hold. */
  kinds: ('date' | 'number' | 'text' | 'empty')[]
}

export interface Skipped { row: number; reason: string; sample: string }
export interface Report {
  read: number
  used: number
  skipped: Skipped[]
  skippedTotal: number
  reasons: { reason: string; count: number }[]
  name: { date: string; value: string; category: string | null }
  from: string
  to: string
  total: number
  average: number
  /** Average per day for each day, week or month, so an incomplete week at either end never looks like a drop. */
  series: { start: string; perDay: number }[]
  step: 'day' | 'week' | 'month'
  groups: { name: string; total: number; count: number }[]
  /** Average total per weekday, Monday first. */
  weekdays: number[]
  /** The sign used most in the value column, if any. */
  currency: string | null
  findings: { title: string; detail: string }[]
}

const DAY = 86_400_000
const months = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
const text = (cell: Cell) => (cell === null || cell === undefined ? '' : cell instanceof Date ? cell.toISOString().slice(0, 10) : String(cell).trim())
const blank = (cell: Cell) => /^(|-|n\/?a|null|none)$/i.test(text(cell))

/** Reads 1,234.50 and 1.234,50 and (12.00) and "€ 12". Returns null if it is not a number. */
export function readNumber(cell: Cell): number | null {
  if (typeof cell === 'number') return Number.isFinite(cell) ? cell : null
  if (typeof cell !== 'string') return null
  let s = cell.trim()
  const negative = /^\(.*\)$/.test(s) || /^[^\d]*-\s*[^\d-]*\d/.test(s) || /\d\s*-$/.test(s)
  s = s.replace(/^(usd|eur|gbp|ron|lei|chf|cad|aud)\b|\b(usd|eur|gbp|ron|lei|chf|cad|aud)$/gi, '').replace(/[()\s\u00a0\u202f'$€£¥+]/g, '').replace(/^-|-$/g, '')
  if (!/^[\d.,]+%?$/.test(s) || !/\d/.test(s)) return null
  s = s.replace('%', '')
  const comma = s.lastIndexOf(','), dot = s.lastIndexOf('.')
  if (comma >= 0 && dot >= 0) s = comma > dot ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '')
  else if (comma >= 0) s = /^\d{1,3}(,\d{3})+$/.test(s) ? s.replace(/,/g, '') : s.replace(',', '.')
  else if (/^\d{1,3}(\.\d{3}){2,}$/.test(s)) s = s.replace(/\./g, '')
  const n = Number(s)
  return Number.isFinite(n) ? (negative ? -n : n) : null
}

const build = (y: number, m: number, d: number) => {
  const year = y < 100 ? 2000 + y : y
  if (year < 1970 || year > 2100 || m < 1 || m > 12 || d < 1) return null
  const t = Date.UTC(year, m - 1, d)
  return new Date(t).getUTCDate() === d ? t : null
}

/** Returns the day in UTC milliseconds, or null. */
export function readDate(cell: Cell, order: DateOrder): number | null {
  if (cell instanceof Date) return Number.isNaN(cell.getTime()) ? null : Math.floor(cell.getTime() / DAY) * DAY
  if (typeof cell !== 'string') return null
  const s = cell.trim().toLowerCase()
  let m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?!\d)/.exec(s)
  if (m) return build(+m[1]!, +m[2]!, +m[3]!)
  m = /^(\d{1,2})[-/. ](\d{1,2})[-/. ](\d{4}|\d{2})(?!\d)/.exec(s)
  if (m) {
    const a = +m[1]!, b = +m[2]!, y = +m[3]!
    // A number above 12 can only be the day, whatever the rest of the file uses.
    if (a > 12) return build(y, b, a)
    if (b > 12) return build(y, a, b)
    return order === 'mdy' ? build(y, a, b) : build(y, b, a)
  }
  const named = (name: string) => months.indexOf(name.slice(0, 3)) + 1
  m = /^(?:[a-z]{3,9},?\s+)?(\d{1,2})(?:st|nd|rd|th)?[-\s]([a-z]{3,9})\.?,?[-\s](\d{4}|\d{2})(?!\d)/.exec(s)
  if (m) return build(+m[3]!, named(m[2]!), +m[1]!)
  m = /^(?:[a-z]{3,9},?\s+)?([a-z]{3,9})\.?\s(\d{1,2})(?:st|nd|rd|th)?,?\s(\d{4})(?!\d)/.exec(s)
  if (m) return build(+m[3]!, named(m[1]!), +m[2]!)
  return null
}

/** The header is the first row that is well filled and holds words rather than figures. */
export function toTable(raw: Cell[][]): Table {
  const filled = raw.filter((r) => r.some((c) => !blank(c)))
  const width = filled.slice(0, 50).reduce((w, r) => Math.max(w, r.filter((c) => !blank(c)).length), 0)
  const at = filled.slice(0, 15).findIndex((r) => {
    const cells = r.filter((c) => !blank(c))
    return cells.length >= Math.max(2, width * 0.6) && cells.every((c) => readNumber(c) === null && readDate(c, 'dmy') === null)
  })
  const columns = filled.reduce((w, r) => Math.max(w, r.length), 0)
  const head = at >= 0 ? filled[at]! : []
  const skip = at >= 0 ? raw.indexOf(filled[at]!) + 1 : 0
  return { headers: Array.from({ length: columns }, (_, i) => text(head[i]) || `Column ${i + 1}`), rows: raw.slice(skip), start: skip + 1 }
}

export function detect({ headers, rows }: Table): Detected | null {
  const sample = rows.filter((r) => r.some((c) => !blank(c))).slice(0, 400)
  const columns = headers.map((name, i) => {
    const cells = sample.map((r) => r[i]).filter((c) => !blank(c))
    const share = (test: (c: Cell) => boolean) => (cells.length ? cells.filter(test).length / cells.length : 0)
    const dates = share((c) => readDate(c, 'dmy') !== null || readDate(c, 'mdy') !== null)
    const numbers = share((c) => readNumber(c) !== null)
    const different = new Set(cells.map((c) => text(c).toLowerCase())).size
    const kind: Detected['kinds'][number] = !cells.length ? 'empty' : dates > 0.6 ? 'date' : numbers > 0.6 ? 'number' : 'text'
    return { i, name: name.toLowerCase(), kind, dates, numbers, different, filled: cells.length, cells }
  })
  const best = (list: typeof columns, score: (c: (typeof columns)[number]) => number) => list.toSorted((a, b) => score(b) - score(a))[0]

  const date = best(columns.filter((c) => c.kind === 'date'), (c) => c.dates + (/date|day|time|when|data/.test(c.name) ? 1 : 0))
  const value = best(columns.filter((c) => c.kind === 'number'), (c) =>
    c.numbers + (/total|revenue|amount|sales|gross|net|value|valoare|suma|umsatz/.test(c.name) ? 3 : /price|cost|paid|pret/.test(c.name) ? 1.5 : /qty|quantity|units|count/.test(c.name) ? 0.8 : 0)
    - (/\bid\b|_id|number|\bno\b|#|code|zip|phone|year/.test(c.name) ? 4 : 0))
  if (!date || !value) return null
  const category = best(columns.filter((c) => c.kind === 'text' && c.different > 1 && c.different <= Math.max(40, c.filled * 0.3)), (c) =>
    (/category|type|product|item|shop|store|location|region|channel|department/.test(c.name) ? 2 : 0) - c.different / 50)

  let day = 0, monthFirst = 0, unclear = 0
  for (const cell of date.cells) {
    const m = typeof cell === 'string' && /^\s*(\d{1,2})[-/. ](\d{1,2})[-/. ]\d{2,4}/.exec(cell)
    if (!m) continue
    if (+m[1]! > 12) day++
    else if (+m[2]! > 12) monthFirst++
    else if (m[1] !== m[2]) unclear++
  }
  return {
    mapping: { date: date.i, value: value.i, category: category?.i ?? null, order: monthFirst > day ? 'mdy' : 'dmy' },
    // Settled only if every clear date points the same way.
    ambiguousDates: unclear > 0 && (day > 0) === (monthFirst > 0),
    kinds: columns.map((c) => c.kind),
  }
}

const iso = (t: number) => new Date(t).toISOString().slice(0, 10)
const monday = (t: number) => t - ((new Date(t).getUTCDay() + 6) % 7) * DAY
const dayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const nice = (n: number) => new Intl.NumberFormat('en-US', { maximumFractionDigits: n < 100 ? 1 : 0 }).format(n)
const pct = (n: number) => `${Math.round(n * 100)}%`

function readRecords(table: Table, mapping: Mapping) {
  const records: { t: number; value: number; group: string }[] = []
  const skipped: Skipped[] = []
  const reasons = new Map<string, number>()
  const names = new Map<string, Map<string, number>>()
  const signs = new Map<string, number>()
  let read = 0, skippedTotal = 0

  table.rows.forEach((row, i) => {
    if (row.every((c) => text(c) === '')) return
    read++
    const t = readDate(row[mapping.date], mapping.order)
    const value = readNumber(row[mapping.value])
    // "Total" lines at the end of a report would count everything twice.
    const summary = row.some((c) => /^(grand |sub)?\s?total\b/i.test(text(c)))
    const reason = summary && t === null ? 'Summary row' : t === null ? (blank(row[mapping.date]) ? 'No date' : 'Date not understood') : value === null ? (blank(row[mapping.value]) ? 'No value' : 'Value is not a number') : null
    if (reason || t === null || value === null) {
      const why = reason ?? 'Not understood'
      skippedTotal++
      reasons.set(why, (reasons.get(why) ?? 0) + 1)
      if (skipped.length < 50) skipped.push({ row: i + table.start, reason: why, sample: row.map(text).filter(Boolean).join(' | ').slice(0, 90) })
      return
    }
    const sign = /[$€£¥]/.exec(text(row[mapping.value]))?.[0]
    if (sign) signs.set(sign, (signs.get(sign) ?? 0) + 1)
    // "Latte", "latte " and "LATTE" are one group.
    const label = mapping.category === null ? '' : blank(row[mapping.category]) ? 'Not specified' : text(row[mapping.category]).replace(/\s+/g, ' ')
    const group = label.toLowerCase()
    const spellings = names.get(group) ?? new Map<string, number>()
    spellings.set(label, (spellings.get(label) ?? 0) + 1)
    names.set(group, spellings)
    records.push({ t, value, group })
  })

  /** The most common spelling names a group. */
  const nameOf = (group: string) => [...(names.get(group) ?? [])].toSorted((a, b) => b[1] - a[1])[0]?.[0] ?? group
  return { records, skipped, reasons, signs, read, skippedTotal, nameOf }
}

/** Date, category and value of every usable row, ready to export. */
export function cleanRows(table: Table, mapping: Mapping): (string | number)[][] {
  const { records, nameOf } = readRecords(table, mapping)
  return records.map((r) => [iso(r.t), nameOf(r.group), r.value])
}

export function analyse(table: Table, mapping: Mapping): Report {
  const { records, skipped, reasons, signs, read, skippedTotal, nameOf } = readRecords(table, mapping)
  const total = records.reduce((sum, r) => sum + r.value, 0)
  const from = records.reduce((a, r) => Math.min(a, r.t), Infinity), to = records.reduce((a, r) => Math.max(a, r.t), -Infinity)
  const span = records.length ? (to - from) / DAY + 1 : 0
  const step: Report['step'] = span <= 92 ? 'day' : span <= 750 ? 'week' : 'month'
  const startOf = (t: number) => (step === 'day' ? t : step === 'week' ? monday(t) : Date.UTC(new Date(t).getUTCFullYear(), new Date(t).getUTCMonth(), 1))
  const next = (t: number) => (step === 'month' ? Date.UTC(new Date(t).getUTCFullYear(), new Date(t).getUTCMonth() + 1, 1) : t + (step === 'day' ? 1 : 7) * DAY)

  const sums = new Map<number, number>()
  const perWeekday = new Array<number>(7).fill(0)
  const groups = new Map<string, { total: number; count: number }>()
  for (const r of records) {
    sums.set(startOf(r.t), (sums.get(startOf(r.t)) ?? 0) + r.value)
    perWeekday[(new Date(r.t).getUTCDay() + 6) % 7]! += r.value
    const g = groups.get(r.group) ?? { total: 0, count: 0 }
    g.total += r.value
    g.count++
    groups.set(r.group, g)
  }
  const series: Report['series'] = []
  // Days without records count as zero, so gaps stay visible. The limit guards against one stray date.
  if (records.length) for (let t = startOf(from); t <= to && series.length < 2000; t = next(t)) series.push({ start: iso(t), perDay: (sums.get(t) ?? 0) / ((Math.min(next(t) - DAY, to) - Math.max(t, from)) / DAY + 1) })
  const occurs = new Array<number>(7).fill(0)
  if (span < 40_000) for (let k = 0; k < span; k++) occurs[(new Date(from + k * DAY).getUTCDay() + 6) % 7]! += 1
  const weekdays = perWeekday.map((v, i) => (occurs[i] ? v / occurs[i]! : 0))
  const ranked = mapping.category === null ? [] : [...groups].map(([key, g]) => ({ name: nameOf(key), ...g })).sort((a, b) => b.total - a.total)
  const currency = [...signs].toSorted((a, b) => b[1] - a[1])[0]?.[0] ?? null
  const amount = (n: number) => `${n < 0 ? '-' : ''}${currency ?? ''}${nice(Math.abs(n))}`

  const findings: Report['findings'] = []
  const top = ranked[0]
  if (top && ranked.length > 1 && total > 0) findings.push({ title: `${top.name} brings in ${pct(top.total / total)} of the total`, detail: `${amount(top.total)} from ${top.count.toLocaleString('en-US')} rows, ahead of ${ranked[1]!.name} with ${amount(ranked[1]!.total)}.` })
  if (span >= 14 && total > 0) {
    const order = weekdays.map((v, i) => ({ v, i })).filter(({ i }) => occurs[i]).sort((a, b) => b.v - a.v)
    const high = order[0]!, low = order.at(-1)!
    if (high.v > low.v * 1.15) findings.push({ title: `${dayNames[high.i]} is your strongest day`, detail: `${amount(high.v)} on average, against ${amount(low.v)} on ${dayNames[low.i]}, the weakest.` })
  }
  if (span >= 28) {
    const half = from + Math.floor(span / 2) * DAY
    const start = to - (Math.floor(span / 2) - 1) * DAY
    const a = records.reduce((s, r) => s + (r.t < half ? r.value : 0), 0), b = records.reduce((s, r) => s + (r.t >= start ? r.value : 0), 0)
    const move = a > 0 ? b / a - 1 : 0
    if (Math.abs(move) >= 0.03) findings.push({ title: `The second half is ${pct(Math.abs(move))} ${move > 0 ? 'higher' : 'lower'} than the first`, detail: `${amount(b)} against ${amount(a)}, comparing two stretches of ${Math.floor(span / 2)} days.` })
  }
  if (skippedTotal) findings.push({ title: `${skippedTotal} ${skippedTotal === 1 ? 'row needs' : 'rows need'} a look in the file`, detail: `Most common reason: ${[...reasons].toSorted((a, b) => b[1] - a[1])[0]![0].toLowerCase()}. They are not part of the charts.` })

  return {
    read, used: records.length, skipped, skippedTotal,
    reasons: [...reasons].map(([reason, n]) => ({ reason, count: n })).sort((a, b) => b.count - a.count),
    name: { date: table.headers[mapping.date]!, value: table.headers[mapping.value]!, category: mapping.category === null ? null : table.headers[mapping.category]! },
    from: records.length ? iso(from) : '', to: records.length ? iso(to) : '',
    total, average: records.length ? total / records.length : 0, series, step, groups: ranked, weekdays, currency, findings,
  }
}
