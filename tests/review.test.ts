import assert from 'node:assert/strict'
import test from 'node:test'
import { roster, solra, type Creator } from '../src/data.ts'
import { analyze } from '../src/engine.ts'
import { verifyDraft } from '../src/verify.ts'

const pitch = (body: string, creator: Creator = roster[0], subject = 'Partnership') =>
  analyze({ ...solra(creator.id), brand: 'Acme', subject, body }, creator)
const brief = 'one Instagram Reel, 30 days of organic usage, no exclusivity, posting on 1/22'
const base = '$3,500 USD for ' + brief + '.'

test('common US dollar formats and numeric dates give the same counter', () => {
  for (const fee of ['$2,000 USD', '$2,000', '$2k', '2,000 dollars', 'USD 2000', 'US$2K']) {
    const a = pitch(fee + ' for ' + brief)
    assert.equal(a.amount, 2000, fee)
    assert.equal(a.action, 'Counter', fee)
    assert.equal(a.assumedUSD, !/USD|US\$/i.test(fee), fee)
    assert.equal(a.evidence.date, '1/22')
    assert.deepEqual(verifyDraft(a.draft, roster[0], a), [])
  }
  assert.equal(pitch(base + ' Let us know if interested!').action, 'Interested')
})
test('uncertain amounts, scope, dates or payment terms cannot trigger an automatic price', () => {
  for (const fee of [
    '$4,000 CAD',
    '€4,000',
    'A$4000',
    '4000',
    '$3,500 to $4,000',
    '$3500 plus 500',
    '$4,000 plus three hundred dollars',
    'up to $4000',
    'campaign budget of $4k',
    '$3,50',
  ]) {
    const a = pitch(fee + ' for ' + brief)
    assert.equal(a.action, 'Clarify', fee)
    assert.doesNotMatch(a.draft, /\$/)
  }
  for (const clause of [
    'A payout per sale applies.',
    'Payment is subject to approval.',
    'Plus a 20% bonus.',
    'We may repurpose the content.',
    'We also need two edits.',
    'We also need a Story.',
    'We want a 90-day category exclusivity period.',
  ]) {
    const a = pitch(base + ' ' + clause)
    assert.equal(a.action, 'Clarify', clause)
    assert.equal(a.review, true)
  }
  for (const date of ['2/30', '1/22 or 1/23', 'TBD', 'early January'])
    assert.equal(pitch(base.replace('1/22', date)).action, 'Clarify', date)
  assert.equal(pitch(base.replace('posting on', 'please reply by')).action, 'Clarify')
  assert.equal(pitch(base, roster[0], 'Partnership with ad rights').review, true)
})
test('paid distribution includes verbs, platform language and ads in plain English', () => {
  for (const clause of [
    'Please whitelist the Reel.',
    'Includes allowlisting on Meta.',
    'May we run it as a Spark ad?',
    'Can we use the video in our ads?',
    'No whitelisting but we will use this in our ads.',
  ]) {
    const a = pitch(base + ' ' + clause)
    assert.equal(a.action, 'Review rights', clause)
    assert.match(a.draft, /separate license/)
  }
  assert.equal(pitch(base + ' No paid usage or whitelisting.').action, 'Interested')
})
test('bank or identity requests, pay-to-play offers and growth spam get no draft', () => {
  for (const request of [
    'Share your bank account details.',
    'Send your SSN for onboarding.',
    'First purchase our welcome kit.',
    'Cover the $15 shipping cost.',
    'Grow your Instagram audience 10x.',
  ]) {
    const a = pitch(base + ' ' + request)
    assert.equal(a.action, 'Blocked', request)
    assert.equal(a.draft, '')
  }
})
test('check the category and end date on the actual creator, including unclear dates', () => {
  const theo = roster[2]
  for (const date of ['', 'early January', 'January 15, 2027', '1/31/27', '1/22']) {
    const a = pitch(base.replace('1/22', date) + ' Featuring our face cream.', theo)
    assert.equal(a.action, 'Conflict', date)
    assert.equal(a.draft, '')
  }
  assert.equal(
    pitch(base.replace('1/22', '2027-02-01') + ' Featuring our SPF.', theo).action,
    'Interested',
  )
  const other = { ...roster[0], conflict: 'Footwear exclusivity through March 20, 2027' }
  assert.equal(pitch(base + ' Featuring our sneakers.', other).action, 'Conflict')
  assert.equal(pitch(base + ' Featuring our cleanser.', other).action, 'Interested')
  assert.equal(pitch(base, other).action, 'Conflict')
  assert.equal(pitch(base, { ...other, conflict: 'Check with agency' }).action, 'Conflict')
})
test('block unsupported grants, unapproved commitments and alternate price spellings', () => {
  const a = pitch('$2k for ' + brief)
  for (const draft of [
    'Paid usage is included.',
    'Feel free to boost it from her handle.',
    'Happy to throw in usage on your ads too.',
    'You can repurpose it across your channels indefinitely.',
    'Consider it done.',
    'Maya can do it for three thousand dollars.',
    'We can go as low as $2,500.',
    'How about $3k?',
    'Our rate is 3000.',
  ]) {
    assert.ok(verifyDraft(draft, roster[0], a).length, draft)
  }
  assert.deepEqual(verifyDraft('Our rate is $3.5k USD. Paid usage is not included.', roster[0], a), [])
})

test('a later month rules out an expired commitment but still requires a posting day', () => {
  const request = (when: string) =>
    pitch(
      base.replace('posting on 1/22', 'Go live date: ' + when) + ' Featuring our face cream.',
      roster[2],
    )
  const after = request('mid March 2027')
  assert.equal(after.action, 'Clarify')
  assert.equal(after.evidence.date, '')
  assert.match(after.draft, /posting date/)
  assert.doesNotMatch(after.draft, /currency/)
  for (const when of [
    'mid January 2027',
    'mid March',
    'early January 2027 or posting in March 2027',
    'mid March 2027 or 1/15/2027',
  ])
    assert.equal(request(when).action, 'Conflict', when)
})
