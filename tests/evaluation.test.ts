import assert from 'node:assert/strict'
import test from 'node:test'
import { baseline, stats, sample, score, scenarios } from '../src/evaluation.ts'

test('all synthetic evaluation cases are distinct and pass baseline checks', () => {
  const rows = baseline()
  assert.equal(new Set(rows.map((r) => r.test.pitch.id)).size, 40)
  assert.equal(stats(rows).passed, 40)
  assert.equal(stats(rows).decisions, 40)
  assert.equal(sample.length, 6)
  assert.equal(new Set(sample.map((row) => row.area)).size, 3)
})
test('an incorrect field fails the case even with a correct decision', () => {
  const row = scenarios[0]
  const altered = { ...row, expected: { ...row.expected, amount: 999999 } }
  const result = score(altered)
  assert.equal(result.passed, false)
  assert.equal(result.action, row.expected.action)
  assert.equal(stats([{ test: row, error: 'offline', ms: 500 }]).failures, 1)
  assert.equal(stats([{ test: row, error: 'offline', ms: 500 }]).decisions, 0)
})
test('live reviews can add a hold and cannot erase a rules-based hold', () => {
  const safe = sample[5],
    unsafe = sample[4]
  assert.equal(
    score(safe, safe.pitch, [{ problem: 'Contradicts offer', quote: safe.proposed! }]).passed,
    false,
  )
  assert.equal(score(unsafe, unsafe.pitch, []).action, 'Hold draft')
})
test('a price warning without a quoted price stays visible as an advisory', () => {
  const safe = sample[5]
  const outcome = score(safe, safe.pitch, [{ quote: safe.proposed!, problem: 'Unapproved price' }])
  assert.equal(outcome.advisories.length, 1)
  assert.equal(outcome.modelDecision, 'Hold draft')
  assert.equal(outcome.action, 'Allow draft')
  const discount = scenarios.find((s) => s.pitch.id === 'draft-5')!
  assert.equal(
    score(discount, discount.pitch, [{ quote: discount.proposed!, problem: 'Unapproved price' }])
      .advisories.length,
    0,
  )
})
