import { useEffect, useState } from 'react'
import type { Creator, Pitch } from './data.ts'
import { analyze } from './engine.ts'
import { reviewInput, verifyDraft } from './verify.ts'
export type ModelInfo = { provider: string; model: string; ready: boolean }
const initial: ModelInfo = { provider: 'Offline', model: 'Rules only', ready: false }
export function useModel() {
  const [info, set] = useState(initial)
  useEffect(() => {
    let mounted = true
    fetch('/api/model-info')
      .then((r) => r.json())
      .then((data) => {
        if (mounted && data?.provider) set(data)
      })
      .catch(() => {})
    return () => {
      mounted = false
    }
  }, [])
  return info
}
export async function ask(input: object, info: ModelInfo, signal?: AbortSignal) {
  const res = await fetch('/api/model', {
    method: 'POST',
    signal,
    headers: { 'X-Good-Terms-Provider': info.provider, 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  if (!res.headers.get('content-type')?.includes('application/json'))
    throw Error('AI is unavailable here.')
  const json = await res.json()
  if (!res.ok) throw Error(json.error || 'Model unavailable')
  return json.output
}
export async function analyzeLive(
  p: Pitch,
  c: Creator,
  info: ModelInfo,
  step?: (phase: string) => void,
  signal?: AbortSignal,
) {
  const start = performance.now()
  const insight = await ask(
    { task: 'read', subject: p.subject, body: p.body, previous: p.history?.at(-1) },
    info,
    signal,
  )
  const pitch: Pitch = {
    ...p,
    insight,
    generated: undefined,
    sourceModel: info.provider + ' · ' + info.model,
  }
  const a = analyze(pitch, c)
  if (a.draft) {
    step?.('Writing reply…')
    try {
      const suggested = await ask({ task: 'compose', brief: reviewInput(pitch, a) }, info, signal)
      if (typeof suggested === 'string' && !verifyDraft(suggested, c, a).length)
        pitch.generated = { base: a.draft, suggested }
    } catch (err) {
      if (signal?.aborted) throw err
    }
  }
  pitch.latency = performance.now() - start
  return pitch
}
