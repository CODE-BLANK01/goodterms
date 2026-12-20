import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { preview } from 'vite'

// Exercise the built app on a separate origin with a disposable browser profile.
// No usable credentials or real inference endpoints are needed.
process.env.AI_PROVIDER = 'openrouter'
process.env.OPENROUTER_API_KEY = 'test-only'
process.env.OPENROUTER_DEMO_TRAINING = '0'
const server = await preview({
  preview: { host: '127.0.0.1', port: 0, open: false },
  plugins: [
    {
      name: 'no-inference-in-tests',
      enforce: 'pre',
      configurePreviewServer(vite) {
        vite.middlewares.use((req, res, next) => {
          if (req.url !== '/api/model') return next()
          res.statusCode = 503
          res.end('Live inference disabled during verification')
        })
      },
    },
  ],
})
try {
  const { port } = server.httpServer.address()
  const suite = spawn(process.execPath, [process.env.npm_execpath, 'run', 'test:browser'], {
    stdio: 'inherit',
    env: { ...process.env, LIVE: '', GOOD_TERMS_TEST_PORT: String(port) },
  })
  const [code] = await once(suite, 'exit')
  process.exitCode = code ?? 1
} finally {
  await server.close()
}
