import { analyse, cleanRows, detect, toTable, type Mapping, type Table } from './analyse.ts'
import { FileProblem, parseText, readFile } from './read.ts'

export type Job = { type: 'open'; name: string; bytes: ArrayBuffer } | { type: 'openText'; text: string } | { type: 'analyse'; mapping: Mapping } | { type: 'clean'; mapping: Mapping }

let table: Table | undefined
const text = (c: unknown) => (c === null || c === undefined ? '' : c instanceof Date ? c.toISOString().slice(0, 10) : String(c))

async function run(job: Job) {
  if (job.type === 'open' || job.type === 'openText') {
    table = toTable(job.type === 'open' ? await readFile(job.name, job.bytes) : parseText(job.text))
    const found = detect(table)
    if (!found) throw new FileProblem('No date column and number column could be found. The file needs at least one of each, for example "Date" and "Total".')
    const rows = table.rows.filter((r) => r.some((c) => text(c).trim() !== ''))
    return { ...found, headers: table.headers, rowCount: rows.length, preview: rows.slice(0, 6).map((r) => table!.headers.map((_, i) => text(r[i]))) }
  }
  if (!table) throw new FileProblem('Open a file first.')
  return job.type === 'analyse' ? analyse(table, job.mapping) : cleanRows(table, job.mapping)
}
export type Opened = { headers: string[]; rowCount: number; preview: string[][] } & NonNullable<ReturnType<typeof detect>>

self.onmessage = ({ data: { id, job } }: MessageEvent<{ id: number; job: Job }>) => {
  run(job).then(
    (result) => { self.postMessage({ id, result }) },
    (e: unknown) => { self.postMessage({ id, problem: e instanceof FileProblem ? e.message : 'Something in this file could not be read. Try saving it again as CSV.' }) },
  )
}
