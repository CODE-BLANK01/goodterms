import { readFileSync } from 'node:fs'
import { seed, roster, type Pitch } from '../src/data.ts'
import { analyze } from '../src/engine.ts'
import { extract, model } from './model.ts'
const input = process.argv.slice(2).find((arg) => !arg.startsWith('--'))
const pitches: Pitch[] = input ? JSON.parse(readFileSync(input, 'utf-8')) : seed
const ids = new Set<string>()
const results = []
for (const pitch of pitches) {
  if (!pitch.id || ids.has(pitch.id) || !roster[pitch.creator])
    throw Error('Invalid ID or creator: ' + pitch.id)
  ids.add(pitch.id)
  if (process.argv.includes('--ai')) pitch.insight = await extract(pitch.subject, pitch.body)
  results.push({ id: pitch.id, ...analyze(pitch, roster[pitch.creator]), insight: pitch.insight })
}
console.log(
  JSON.stringify({ source: process.argv.includes('--ai') ? model : 'rules', results }, null, 2),
)
