import test from 'node:test'
import assert from 'node:assert/strict'
import PostalMime from 'postal-mime'
import { roster } from '../src/data.ts'
import { listPitches, saveGmailDraft } from '../src/gmail.ts'
const subject = '[Good Terms] Solra | Sam Parker | Maya Chen | January launch partnership'
const mail = [
  'From: Sam Parker <sam@solra.example>',
  'Message-ID: <pitch-001@solra.example>',
  'Subject: ' + subject,
  'References: <earlier@solra.example>',
  'Content-Type: text/plain; charset=UTF-8',
  '',
  'Can we discuss a paid collaboration?',
].join('\r\n')
const item = {
  id: 'msg1',
  threadId: 't1',
  raw: Buffer.from(mail).toString('base64url'),
  labelIds: ['INBOX'],
}
function fakeGmail(thread = [item]) {
  const writes: { message: { raw: string; threadId: string } }[] = []
  const call = async (path: string, data?: object) => {
    if (path.startsWith('messages?')) {
      assert.match(decodeURIComponent(path), /label:GoodTermsDemo/)
      return { messages: [item] }
    }
    if (path === 'messages/msg1?format=raw') return item
    if (path === 'threads/t1?format=minimal') return { messages: thread }
    if (path === 'drafts' && data) {
      writes.push(data as (typeof writes)[number])
      return { id: 'draft1', message: { threadId: 't1' } }
    }
    throw Error('Unexpected path ' + path)
  }
  return { call, writes }
}
test('a Gmail draft uses the original subject, recipient and thread without persisting a real address', async () => {
  const { call, writes } = fakeGmail()
  const pitches = await listPitches(call, roster)
  assert.equal(pitches.length, 1)
  const p = pitches[0]
  assert.equal(p.creator, 0)
  assert.equal(p.address, undefined)
  const reply = 'Thanks for considering Maya! Is there flexibility on pricing?'
  await saveGmailDraft(call, { ...p, recipientName: roster[p.creator].name }, reply)
  assert.equal(writes.length, 1)
  assert.equal(writes[0].message.threadId, item.threadId)
  const draft = await PostalMime.parse(Buffer.from(writes[0].message.raw, 'base64url'))
  assert.equal(draft.subject, subject)
  assert.equal(draft.inReplyTo, '<pitch-001@solra.example>')
  assert.equal(draft.to?.[0].address, 'sam@solra.example')
  assert.equal(draft.text?.trim(), reply)
})
test('skip creation if the provider has an existing draft, a newer message or changed data', async () => {
  for (const thread of [
    [item, { ...item, id: 'draft', labelIds: ['DRAFT'] }],
    [item, { ...item, id: 'later' }],
    [item],
  ]) {
    const { call, writes } = fakeGmail(thread)
    const [p] = await listPitches(call, roster)
    await assert.rejects(
      saveGmailDraft(call, { ...p, recipientName: 'Maya Chen', body: 'different' }, 'Draft'),
      thread.length > 1 ? /newer message/ : /changed/,
    )
    assert.equal(writes.length, 0)
  }
})
