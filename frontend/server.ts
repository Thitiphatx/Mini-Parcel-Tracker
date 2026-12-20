import { join } from 'node:path'

const dist = join(import.meta.dir, 'dist')
const apiOrigin = process.env.API_ORIGIN || 'http://localhost:8000'

Bun.serve({
  hostname: '0.0.0.0',
  port: Number(process.env.PORT || 5173),
  async fetch(request) {
    const url = new URL(request.url)

    if (url.pathname.startsWith('/api/')) {
      const target = new URL(url.pathname + url.search, apiOrigin)
      return fetch(new Request(target, request))
    }

    const file = Bun.file(join(dist, url.pathname))
    if (await file.exists()) return new Response(file)

    return new Response(Bun.file(join(dist, 'index.html')))
  },
})
