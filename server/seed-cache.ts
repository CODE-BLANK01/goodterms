import { seed, roster } from '../src/data.ts'
import { analyze } from '../src/engine.ts'
import { extract, model, rewrite } from './model.ts'
import { writeFileSync } from 'node:fs'
const cache: Record<string, unknown> = {}
for (const p of seed) {
  const insight = await extract(p.subject, p.body)
  const { draft } = analyze({ ...p, insight }, roster[p.creator])
  let suggested = ''
  if (draft) {
    try {
      suggested = await rewrite(draft, 'warmer')
    } catch {
      console.warn('Keeping checked template for', p.id)
    }
  }
  cache[p.id] = { model, body: p.body, insight, base: draft, suggested }
  console.log(p.id, insight.category, insight.budget)
}
writeFileSync('src/cache.json', JSON.stringify(cache, null, 2) + '\n')
