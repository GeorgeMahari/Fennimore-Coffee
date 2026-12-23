export function download(name: string, content: Blob | string) {
  const url = typeof content === 'string' ? content : URL.createObjectURL(content)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  if (typeof content !== 'string') setTimeout(() => { URL.revokeObjectURL(url) }, 10_000)
}

/** Text that starts like a formula is quoted, so a spreadsheet never runs it. */
const cell = (value: string | number) => {
  const s = typeof value === 'string' && /^[=+@\t]|^-(?![\d.]+$)/.test(value) ? `'${value}` : String(value)
  return /[",\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s
}
export const toCsv = (rows: (string | number)[][]) => new Blob(['\ufeff', rows.map((r) => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' })
export const fileName = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
