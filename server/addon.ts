import { resolve } from 'node:path'
import { buildSync } from 'esbuild'
import type { Plugin } from 'vite'
export function bundleAddon() {
  const result = buildSync({
    entryPoints: ['gmail-addon/service.js'],
    bundle: true,
    write: false,
    metafile: true,
    format: 'iife',
    globalName: 'GoodTerms',
    platform: 'neutral',
    target: 'es2019',
    charset: 'utf8',
  })
  return { code: result.outputFiles[0].text, files: Object.keys(result.metafile.inputs) }
}
export function gmailAddon(): Plugin {
  const name = 'virtual:good-terms-gmail'
  return {
    name: 'good-terms-gmail',
    resolveId(id) {
      if (id === name) return '\0' + id
    },
    load(id) {
      if (id !== '\0' + name) return
      const { code, files } = bundleAddon()
      for (const file of files) this.addWatchFile(resolve(file))
      return 'export default ' + JSON.stringify(code)
    },
  }
}
