import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import PostalMime from 'postal-mime'
import { roster } from '../src/data.ts'
import { asDraft } from '../src/email.ts'
import { prepareFiles } from '../src/intake.ts'
import { analyze, groupRows } from '../src/engine.ts'
const eml = (path: string) => readFileSync('samples/' + path + '.eml', 'utf8')
const file = (text: string) => new File([text], 'pitch.eml', { type: 'message/rfc822' })
const first = eml('launch/maya')
const next = eml('vesper-reply')
test('a bundle of distinct emails groups one campaign with three different actions', async () => {
  const files = ['maya', 'nina', 'cleo', 'maya'].map((name) => file(eml('launch/' + name)))
  const result = await prepareFiles(files, roster, [])
  assert.match(result[3].skip!, /repeated/)
  const rows = result.slice(0, 3).map(({ pitch }) => {
    const p = pitch!,
      c = roster[p.creator]
    return { p, c, a: analyze(p, c) }
  })
  assert.equal(groupRows(rows).length, 1)
  assert.deepEqual(
    rows.map((r) => r.a.action),
    ['Counter', 'Review rights', 'Interested'],
  )
})
test('direct replies preserve history, reject replays and extend the reply headers', async () => {
  const initial = (await prepareFiles([file(first)], roster, []))[0].pitch!
  const latest = (await prepareFiles([file(next)], roster, [initial]))[0].pitch!
  assert.equal(latest.id, initial.id)
  assert.deepEqual(latest.history, [initial.body])
  assert.equal(analyze(latest, roster[0]).action, 'Interested')
  const mail = await PostalMime.parse(asDraft(latest, 'Hi Taylor'))
  assert.equal(mail.inReplyTo, latest.messageId)
  assert.equal(mail.subject, latest.subject)
  assert.ok(mail.references?.includes(initial.messageId!))
  assert.ok((await prepareFiles([file(first), file(next)], roster, [latest])).every((item) => item.skip))
})
test('unmatched addresses, unrelated replies and ambiguous recipients never auto-join', async () => {
  const initial = (await prepareFiles([file(first)], roster, []))[0].pitch!
  const invalid = [
    next.replace('talent@', 'other@'),
    next.replace('maya.chen@', 'nina.reyes@'),
    first.replace('maya.chen@', 'unknown@'),
    next.replace('01@', '00@'),
    first.replace('@vesper.example>', '@vesper.io>'),
  ]
  assert.ok(
    (await prepareFiles(invalid.map(file), roster, [initial])).every((item) => !item.pitch && item.skip),
  )
  await assert.rejects(prepareFiles(Array(31).fill(file(first)), roster, []), /30/)
})
