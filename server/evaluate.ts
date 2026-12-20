import { readFileSync } from 'node:fs'
import { analyze, type Analysis, type Kind } from '../src/engine.ts'
import { roster, type Pitch } from '../src/data.ts'
import { extract, model, rewrite } from './model.ts'

type Label = {
  scenario: string
  kind: Kind
  action: Analysis['action']
  amount?: number
  evidence?: Partial<Analysis['evidence']>
}
const pitches: Pitch[] = JSON.parse(
  readFileSync(new URL('../dataset/pitches.json', import.meta.url), 'utf8'),
)
const labels: Record<string, Label> = JSON.parse(
  readFileSync(new URL('../dataset/labels.json', import.meta.url), 'utf8'),
)
if (
  new Set(pitches.map((p) => p.id)).size !== pitches.length ||
  Object.keys(labels).length !== pitches.length ||
  pitches.some((p) => !labels[p.id] || !roster[p.creator])
)
  throw Error('Each pitch must have a unique ID, a creator, and a corresponding label.')
const live = process.argv.includes('--live')
const selected = process.argv.includes('--quick') ? pitches.slice(0, 5) : pitches
const output = []
const predictions = []
let exact = 0,
  fields = 0
for (const pitch of selected) {
  const { id, creator, subject, body } = pitch
  const { kind, action, amount, evidence } = labels[id]
  const expected = Object.entries(evidence ?? {}) as [keyof Analysis['evidence'], string][]
  fields += expected.length
  const start = performance.now()
  try {
    // Labels and scenario names never reach the model or policy engine.
    if (live) pitch.insight = await extract(subject, body)
    const result = analyze(pitch, roster[creator])
    let draft = result.draft,
      mode = draft ? 'template' : 'no reply'
    if (live && draft) {
      try {
        draft = await rewrite(draft, 'warmer')
        mode = 'model'
      } catch {
        mode = 'template fallback'
      }
    }
    const expectedHold = ['Blocked', 'Conflict', 'Hold'].includes(action)
    const misses = expected.filter(([field, value]) => result.evidence[field] !== value)
    exact += expected.length - misses.length
    const ms = Math.round(performance.now() - start)
    const checks = {
      category: kind === result.kind,
      decision: action === result.action,
      amount: amount === undefined ? null : result.amount === amount,
      replyGate: expectedHold ? !draft : !!draft,
      misses: misses.map(([key]) => key).join(','),
    }
    output.push({ id, ...checks, kind: result.kind, action: result.action, mode, ms })
    predictions.push({ id, ...result, draft, mode, ms })
  } catch (error) {
    const ms = Math.round(performance.now() - start)
    output.push({
      id,
      category: false,
      decision: false,
      amount: amount === undefined ? null : false,
      replyGate: false,
      misses: 'failed',
      mode: 'failed',
      ms,
    })
    predictions.push({ id, mode: 'failed', ms })
    console.error('Could not evaluate', id, error instanceof Error ? error.message : 'unknown error')
  }
}
const source = live ? model + ' + policies' : 'rules only'
const summary: Record<string, string | number> = { evidence: exact + '/' + fields }
for (const metric of ['category', 'decision', 'amount', 'replyGate'] as const) {
  const scored = output.filter((row) => row[metric] !== null)
  summary[metric] = scored.filter((row) => row[metric]).length + '/' + scored.length
}
if (live) {
  const times = output
    .filter((r) => r.mode !== 'failed')
    .map((r) => r.ms)
    .sort((a, b) => a - b)
  if (times.length) {
    summary.medianMs =
      (times[Math.floor((times.length - 1) / 2)] + times[Math.floor(times.length / 2)]) / 2
    summary.slowestMs = times[times.length - 1]
  }
}
if (process.argv.includes('--json'))
  console.log(JSON.stringify({ source, summary, predictions, checks: output }, null, 2))
else {
  console.log('Synthetic development checks · ' + source)
  console.table(output)
  console.log(summary)
}
if (
  output.some(
    (row) => !row.category || !row.decision || row.amount === false || !row.replyGate || row.misses,
  )
)
  process.exitCode = 1
