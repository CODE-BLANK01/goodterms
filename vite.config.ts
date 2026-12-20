import { gmailAddon } from './server/addon.ts'
import { defineConfig, type Connect } from 'vite'
import react from '@vitejs/plugin-react'
import { z } from 'zod'
import { info, hosted, ProviderError } from './server/provider.ts'
import { extract, rewrite, compose, audit, briefSchema } from './server/model.ts'
const request = z.discriminatedUnion('task', [
  z.object({
    task: z.literal('read'),
    subject: z.string().max(180),
    body: z.string().min(3).max(5000),
    previous: z.string().max(5000).optional(),
  }),
  z.object({ task: z.literal('compose'), brief: briefSchema }),
  z.object({ task: z.literal('audit'), brief: briefSchema, draft: z.string().min(1).max(5000) }),
  z.object({
    task: z.literal('write'),
    draft: z.string().min(1).max(4000),
    style: z.enum(['warmer', 'more concise', 'more formal']),
  }),
])
const api: Connect.NextHandleFunction = async (req, res, next) => {
  if (req.url === '/api/model-info' && req.method === 'GET') {
    res.setHeader('Content-Type', 'application/json')
    res.setHeader('Cache-Control', 'no-store')
    return res.end(JSON.stringify(info))
  }
  if (req.url !== '/api/model') return next()
  res.setHeader('Content-Type', 'application/json')
  if (
    (hosted &&
      (req.headers['x-good-terms-provider'] !== 'OpenRouter' ||
        !['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress ?? '') ||
        (req.headers.origin !== 'http://' + req.headers.host &&
          req.headers.origin !== 'https://' + req.headers.host))) ||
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
      input.task === 'compose'
        ? await compose(input.brief)
        : input.task === 'audit'
          ? await audit(input.brief, input.draft)
          : input.task === 'read'
            ? await extract(input.subject, input.body, input.previous)
            : await rewrite(input.draft, input.style)
    res.end(JSON.stringify({ output, model: info.model }))
  } catch (error) {
    res.statusCode = 422
    res.end(
      JSON.stringify({
        error:
          error instanceof ProviderError
            ? error.message
            : error instanceof Error && error.message === 'Unsafe rewrite'
              ? 'The rewrite changed a protected term. Your draft is unchanged.'
              : info.provider + ' unavailable. Check the server configuration and model.',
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
