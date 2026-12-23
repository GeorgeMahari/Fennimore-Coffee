import { generate, type Dataset } from './generate.ts'
import { landingFigures } from './landing.ts'
import { computeView, exportRows, type Filter } from './query.ts'

export type Request = { type: 'view'; filter: Filter } | { type: 'rows'; filter: Filter } | { type: 'landing' }

let data: Dataset | undefined
self.onmessage = ({ data: { id, request } }: MessageEvent<{ id: number; request: Request }>) => {
  data ??= generate()
  const result = request.type === 'view' ? computeView(data, request.filter) : request.type === 'rows' ? exportRows(data, request.filter) : landingFigures(data)
  self.postMessage({ id, result })
}
