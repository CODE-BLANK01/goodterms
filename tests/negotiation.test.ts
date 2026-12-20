import test from 'node:test'
import assert from 'node:assert/strict'
import { solra, roster, seed, type Pitch, type Insight } from '../src/data.ts'
import { analyze } from '../src/engine.ts'
import { signals, termChanges } from '../src/terms.ts'
import { verifyDraft, reviewInput } from '../src/verify.ts'
import { changes, draftChecks } from '../src/workflow.ts'
import cached from '../src/cache.json' with { type: 'json' }

const p = solra(0),
  c = roster[p.creator],
  a = analyze(p, c)
const revise = (clause: string) => ({
  ...p,
  history: [p.body],
  body: p.body.replace('Would you be interested?', clause),
})
test('ad clauses change policy even when none of the numbers change', () => {
  for (const clause of [
    'Please provide a partnership ad code.',
    'Could our team boost this from your handle?',
    'Can we run this as an ad?',
    'No exclusivity but we may put spend behind it.',
  ]) {
    const pitch = revise(clause),
      result = analyze(pitch, c)
    assert.equal(result.action, 'Review rights', clause)
    assert.equal(termChanges(pitch)[0].label, 'Ad rights requested')
    assert.ok(pitch.body.includes(result.risk.paid))
    assert.match(result.draft, /separate license/)
    assert.doesNotMatch(result.draft, /\$2,000/)
  }
  for (const clause of [
    'We won’t boost this.',
    'No paid media or whitelisting.',
    'Paid ads are not required.',
    'We do not need raw footage.',
  ]) {
    const pitch = revise(clause)
    assert.equal(analyze(pitch, c).action, 'Counter', clause)
    assert.deepEqual(termChanges(pitch), [])
  }
})
test('new obligations and prior scope are visible, with explicit exclusions recognized', () => {
  const revised = revise('No paid usage but we will need two additional cuts.')
  assert.equal(analyze(revised, c).action, 'Clarify')
  assert.equal(termChanges(revised)[0].label, 'Extra deliverables')
  const previous = revise('We need ad rights.')
  const short = { ...p, history: [previous.body], body: 'Same terms as before. Now $3,500 USD.' }
  assert.deepEqual(changes(short), [{ label: 'Budget', old: '$2,000', current: '$3,500' }])
  assert.equal(analyze(short, c).action, 'Clarify')
  assert.equal(termChanges(short)[0].label, 'Check prior terms')
  const excluded = { ...revise('Paid usage is not needed.'), history: [previous.body] }
  assert.equal(termChanges(excluded)[0].label, 'Paid usage excluded')
  assert.equal(analyze(excluded, c).action, 'Counter')
})
test('model flags need direct supporting text beyond ordinary commercial terms', () => {
  const insight: Insight = { ...cached['solra-0'].insight, risks: [] }
  const pitch: Pitch = { ...p, insight }
  insight.risks = [{ kind: 'advertising', quote: 'Buy ads on our behalf' }]
  assert.equal(signals(pitch).paid, '')
  const quote = 'We have $2,700 USD for 30 days of organic use'
  pitch.body = p.body.replace('Our budget is $2,000 USD, with 30 days of organic usage', quote)
  insight.risks = [{ kind: 'uncertain', quote }]
  assert.equal(analyze(pitch, c).action, 'Counter')
  const indirect = 'Our performance team would like to place it through your identity.'
  pitch.body += ' ' + indirect
  insight.risks = [{ kind: 'advertising', quote: indirect }]
  assert.equal(analyze(pitch, c).action, 'Review rights')
})
test('rights negotiation distinguishes a base fee from licensing and a private rate', () => {
  const pitch = solra(1),
    person = roster[1],
    result = analyze(pitch, person)
  assert.match(result.draft, /\$2,000 USD for one Instagram Reel/)
  assert.match(result.draft, /separate license/)
  assert.doesNotMatch(result.draft, /1,900/)
  const input = reviewInput({ ...pitch, address: 'hidden@example.com', recipientName: 'unused' }, result)
  assert.doesNotMatch(JSON.stringify(input), /1,900|1900|hidden@example|unused/)
  assert.ok(verifyDraft('Thanks for asking!', person, result).length)
})
test('draft holds catch price, rights, acceptance and disclosure without blocking the demo', () => {
  for (const text of [
    'The fee includes paid usage.',
    'You can boost it.',
    'We agree to exclusivity.',
    'We accept.',
    'Our minimum rate is $3,500.',
    'Our rate is $2,000.',
    'EUR 3500',
    '90-day organic usage',
    'Organic use for 90 days.',
    '',
  ]) {
    assert.ok(verifyDraft(text, c, a).length, text)
  }
  for (const text of [
    'Paid usage is not included.',
    'The fee excludes paid licensing.',
    'What budget is available?',
    a.draft,
  ])
    assert.deepEqual(verifyDraft(text, c, a), [])
  for (const item of seed) {
    const person = roster[item.creator]
    const record = cached[item.id as keyof typeof cached]
    const result = analyze({ ...item, insight: record.insight }, person)
    if (result.draft)
      assert.deepEqual(verifyDraft(record.suggested || result.draft, person, result), [], item.id)
  }
})
test('a model audit is bound to both the reviewed text and its approved draft', () => {
  const row = { p, c, a },
    value = 'It is in the bag.'
  const audit = {
    value,
    base: a.draft,
    source: 'Test',
    issues: [{ problem: 'Unapproved commitment', quote: 'in the bag' }],
  }
  assert.ok(draftChecks(row, value, audit).blocked)
  assert.ok(!draftChecks(row, 'Fixed', audit).blocked)
  assert.ok(!draftChecks(row, value, { ...audit, base: 'old' }).blocked)
  assert.ok(draftChecks(row, 'We accept.', { ...audit, value: 'We accept.', issues: [] }).blocked)
})
test('the same evidence cannot become both an ad request and an extra uncertainty flag', () => {
  const revised = revise('Could the brand boost this from your handle for six months?')
  const insight: Insight = {
    ...cached['solra-0'].insight,
    risks: [{ kind: 'uncertain', quote: 'Could the brand boost this from your handle' }],
  }
  assert.deepEqual(
    termChanges({ ...revised, insight }).map((t) => t.label),
    ['Ad rights requested'],
  )
  const clause = 'We need 21 days of organic use'
  insight.risks = [{ kind: 'uncertain', quote: clause }]
  assert.equal(signals({ ...p, body: clause, insight }).uncertain, '')
})
