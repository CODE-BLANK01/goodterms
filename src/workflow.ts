import type { Pitch } from './data.ts'
import { keepsTerms } from './terms.ts'
import { verifyDraft, type Finding } from './verify.ts'
import { facts, type Row } from './engine.ts'

export type Workspace = 'sample' | 'personal'
export type Identity = { team: string; signature: string }
export type Audit = {
  value: string
  base: string
  source: string
  issues: Finding[]
  advisories?: Finding[]
}
export function draftChecks({ c, a }: Row, value: string, saved?: Audit) {
  const audit = saved?.base === a.draft && saved.value === value ? saved : undefined
  const issues = a.draft ? verifyDraft(value, c, a) : []
  return { audit, issues, blocked: !!(issues.length || audit?.issues.length) }
}
export type ThreadMeta = { audit?: Audit; note?: string; wakeAt?: number; seenRevision?: number }
export const workspaceKey = 'goodterms.active'
export const storageKey = (workspace: Workspace) =>
  workspace === 'sample' ? 'first-reply.inbox.v1' : 'goodterms.personal.v1'

export function displayTime(at: number, now: number) {
  const date = new Date(at)
  return date.toDateString() === new Date(now).toDateString()
    ? date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
    : date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}
export function appointment(at: number) {
  return new Date(at).toLocaleString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}
export function asLocalTime(date: Date) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}
export function nextMorning(now: Date, days: number) {
  const date = new Date(now)
  date.setDate(date.getDate() + days)
  date.setHours(9, 0, 0, 0)
  return date
}
export function signed(draft: string, signature: string) {
  return draft.replace(/\nAlex\s*$/, () => '\n' + signature)
}
export function changes(p: Pitch) {
  const previous = p.history?.at(-1)
  if (!previous) return []
  const from = facts({ ...p, body: previous, insight: undefined }).evidence
  const to = facts(p).evidence
  const labels = {
    budget: 'Budget',
    deliverable: 'Deliverables',
    date: 'Go live',
    usage: 'Usage',
    exclusive: 'Exclusivity',
  }
  return (Object.keys(labels) as (keyof typeof labels)[])
    .filter((k) => (!keepsTerms(p) || !!to[k]) && from[k].toLowerCase() !== to[k].toLowerCase())
    .map((k) => ({ label: labels[k], old: from[k] || 'Not stated', current: to[k] || 'Not stated' }))
}
export function hasNewTerms(p: Pitch, revision?: number) {
  return (p.history?.length ?? 0) > (revision ?? 0)
}

export type Edit = { value: string; base: string; saved: boolean; revision?: number }
export function isStale(p: Pitch, draft: string, edit?: Edit) {
  return !!edit && (edit.base !== draft || hasNewTerms(p, edit.revision))
}
export function reminder(meta: ThreadMeta | undefined, now: number) {
  if (!meta?.wakeAt) return
  return meta.wakeAt > now ? 'snoozed' : 'due'
}
