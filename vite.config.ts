import { gmailAddon } from './server/addon.ts'
import { defineConfig, type Connect } from 'vite'
import react from '@vitejs/plugin-react'
import { z } from 'zod'
import { extract, rewrite, model } from './server/model.ts'
const request = z.discriminatedUnion('task', [
  z.object({ task: z.literal('read'), subject: z.string().max(180), body: z.string().min(3).max(5000) }),
  z.object({
    task: z.literal('write'),
    draft: z.string().min(1).max(4000),
    style: z.enum(['warmer', 'more concise', 'more formal']),
  }),
])
const api: Connect.NextHandleFunction = async (req, res, next) => {
  if (req.url !== '/api/model') return next()
  res.setHeader('Content-Type', 'application/json')
  if (
    req.method !== 'POST' ||
    req.headers['content-type'] !== 'application/json' ||
    req.headers['sec-fetch-site'] === 'cross-site'
  ) {
    res.statusCode = 403
    return res.end('{}')
  }
  let data = ''
  for await (const chunk of req) {
    data += chunk
    if (data.length > 30000) {
      res.statusCode = 413
      return res.end('{}')
    }
  }
  try {
    const input = request.parse(JSON.parse(data))
    const output =
      input.task === 'read'
        ? await extract(input.subject, input.body)
        : await rewrite(input.draft, input.style)
    res.end(JSON.stringify({ output, model }))
  } catch (error) {
    res.statusCode = 422
    res.end(
      JSON.stringify({
        error:
          error instanceof Error && error.message === 'Unsafe rewrite'
            ? 'The rewrite changed a protected term. Your draft is unchanged.'
            : 'Local AI unavailable. Check Ollama and ' + model + '.',
      }),
    )
  }
}
export default defineConfig({
  plugins: [
    react(),
    gmailAddon(),
    {
      name: 'local-model',
      configureServer(server) {
        server.middlewares.use(api)
      },
      configurePreviewServer(server) {
        server.middlewares.use(api)
      },
    },
  ],
})
