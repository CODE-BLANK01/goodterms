import { mkdirSync, writeFileSync, copyFileSync } from 'node:fs'
import { bundleAddon } from './addon.ts'
import { addonCode } from '../src/addon-files.ts'
import { roster } from '../src/data.ts'
const folder = '.local/gmail-addon'
mkdirSync(folder, { recursive: true })
writeFileSync(folder + '/Code.gs', addonCode(bundleAddon().code, roster, 'Alex'))
copyFileSync('gmail-addon/appsscript.json', folder + '/appsscript.json')
console.log(
  'Built ' + folder + '/Code.gs and appsscript.json with ' + roster.length + ' fictional creators.',
)
