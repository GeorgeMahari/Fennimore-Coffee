import { answer, type Request } from './answer.ts'

self.onmessage = ({ data: { id, request } }: MessageEvent<{ id: number; request: Request }>) => {
  self.postMessage({ id, result: answer(request) })
}
