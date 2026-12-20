import test from 'node:test'
import assert from 'node:assert/strict'
import { solra } from '../src/data.ts'
import { analyze } from '../src/engine.ts'
import { roster } from '../src/data.ts'
import {
  asLocalTime,
  changes,
  displayTime,
  hasNewTerms,
  isStale,
  nextMorning,
  reminder,
  signed,
  storageKey,
} from '../src/workflow.ts'

test('sample drafts keep the original key, separate from personal data', () => {
  assert.equal(storageKey('sample'), 'first-reply.inbox.v1')
  assert.notEqual(storageKey('sample'), storageKey('personal'))
})
test('sign-off only changes the final signature, even for names containing $', () => {
  assert.equal(signed('Hi Alex,\n\nBest,\nAlex', 'A. $&'), 'Hi Alex,\n\nBest,\nA. $&')
  assert.equal(signed('', 'Sam'), '')
  assert.equal(signed('Thanks Alex', 'Sam'), 'Thanks Alex')
})
test('a revised pitch can invalidate a saved draft even when the template is identical', () => {
  const p = solra(0)
  const updated = { ...p, body: p.body.replace('$2,000', '$2,100'), history: [p.body] }
  const draft = analyze(p, roster[0]).draft
  assert.equal(draft, analyze(updated, roster[0]).draft)
  const edit = { base: draft, value: 'Hello Sam', saved: true }
  assert.ok(!isStale(p, draft, edit))
  assert.ok(isStale(updated, draft, edit))
  assert.ok(!isStale(updated, draft, { ...edit, revision: 1 }))
  assert.ok(isStale(updated, signed(draft, 'Jamie'), { ...edit, revision: 1 }))
  assert.ok(hasNewTerms(updated, 0))
  assert.ok(!hasNewTerms(updated, 1))
})
test('only changes since the last offer are shown, including missing terms', () => {
  const p = solra(0)
  const previous = p.body.replace('$2,000', '$2,100')
  const updated = {
    ...p,
    history: [p.body, previous],
    body: previous.replace('$2,100', '$2,800').replace('January 22', 'TBC'),
  }
  assert.deepEqual(changes(updated), [
    { label: 'Budget', old: '$2,100', current: '$2,800' },
    { label: 'Go live', old: 'January 22', current: 'Not stated' },
  ])
})
test('morning snooze respects local calendar boundaries and returns at the scheduled time', () => {
  const now = new Date(2026, 11, 31, 23, 59, 59)
  const next = nextMorning(now, 1)
  const meta = { wakeAt: next.getTime() }
  assert.equal(asLocalTime(next), '2027-01-01T09:00')
  assert.equal(displayTime(meta.wakeAt, +now), 'Jan 1')
  assert.equal(reminder(meta, meta.wakeAt - 1), 'snoozed')
  assert.equal(reminder(meta, meta.wakeAt), 'due')
  assert.equal(reminder({}, +now), undefined)
})
