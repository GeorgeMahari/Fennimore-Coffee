import Papa from 'papaparse'
import type { Cell } from './analyse.ts'

export const MAX_BYTES = 10 * 1024 * 1024

/** Thrown with a message that can be shown to the visitor as it is. */
export class FileProblem extends Error {}

const parseText = (text: string): Cell[][] => {
  const { data } = Papa.parse<string[]>(text.replace(/^\ufeff/, ''), { skipEmptyLines: false })
  return data
}

function decode(bytes: ArrayBuffer): string {
  const head = new Uint8Array(bytes.slice(0, 2))
  if (head[0] === 0xff && head[1] === 0xfe) return new TextDecoder('utf-16le').decode(bytes)
  if (head[0] === 0xfe && head[1] === 0xff) return new TextDecoder('utf-16be').decode(bytes)
  try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes) } catch { return new TextDecoder('windows-1252').decode(bytes) }
}

/** Decides by content, not by file name: exports are often misnamed. */
export async function readFile(name: string, bytes: ArrayBuffer): Promise<Cell[][]> {
  if (!bytes.byteLength) throw new FileProblem('This file is empty.')
  if (bytes.byteLength > MAX_BYTES) throw new FileProblem('This file is larger than 10 MB. Try exporting a shorter period.')
  const head = new Uint8Array(bytes.slice(0, 4))
  if (head[0] === 0xd0 && head[1] === 0xcf) throw new FileProblem('This is the old Excel format (.xls). Open it in Excel, save it as .xlsx and try again.')
  let rows: Cell[][]
  if (head[0] === 0x50 && head[1] === 0x4b) {
    const { readSheet } = await import('read-excel-file/web-worker')
    try { rows = (await readSheet(new Blob([bytes]))) as Cell[][] } catch { throw new FileProblem('This Excel file could not be opened. It may be damaged or password protected.') }
  } else {
    const text = decode(bytes)
    if (text.slice(0, 2000).includes('\0') || /\.(pdf|png|jpe?g|docx?|zip)$/i.test(name)) throw new FileProblem('This does not look like a spreadsheet. Use a .csv or .xlsx file.')
    rows = parseText(text)
  }
  if (rows.length < 2) throw new FileProblem('This file has no rows to read. It needs a header and at least one row.')
  return rows
}
export { parseText }
