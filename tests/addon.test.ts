import assert from 'node:assert/strict'
import test from 'node:test'
import vm from 'node:vm'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { bundleAddon } from '../server/addon.ts'
import { addonCode } from '../src/addon-files.ts'
import { roster, solra, seed } from '../src/data.ts'
import { panelFor, recentOffers } from '../src/gmail-panel.ts'

const code = addonCode(bundleAddon().code, roster, 'Jo')
const manifest = JSON.parse(readFileSync('gmail-addon/appsscript.json', 'utf8'))
// Run the actual exported Apps Script globals against a small Gmail/CardService double.
function scenario(creator = 0) {
  const writes: string[] = [],
    cache = new Map<string, string>()
  const state = {
    pitch: solra(creator),
    label: 'GoodTermsDemo',
    from: 'Sam Parker <sam@solra.example>',
    replyTo: 'sam@solra.example',
    draft: false,
    newer: false,
    locked: false,
    reads: 0,
    failWrite: false,
    subject: '',
  }
  const id = () => state.pitch.id
  const current = {
    getId: id,
    getThread: () => ({
      getLabels: () => [{ getName: () => state.label }],
      getMessages: () =>
        state.newer ? [current, { getId: () => 'new', isDraft: () => false }] : [current],
    }),
    getSubject: () =>
      state.subject ||
      [
        '[Good Terms] ' + state.pitch.brand,
        state.pitch.sender,
        roster[state.pitch.creator].name,
        state.pitch.subject,
      ].join(' | '),
    getPlainBody: () => {
      state.reads++
      return state.pitch.body
    },
    getFrom: () => state.from,
    getReplyTo: () => state.replyTo,
    isDraft: () => state.draft,
    createDraftReply: (body: string) => {
      writes.push(body)
      if (state.failWrite) throw Error('Interrupted write')
      return { id: 'draft-id' }
    },
  }
  let revision = ''
  const cardService: Record<string, unknown> = {
    TextButtonStyle: { FILLED: 'filled' },
    ComposedEmailType: { REPLY_AS_DRAFT: 'reply' },
  }
  for (const kind of [
    'CardBuilder',
    'CardHeader',
    'CardSection',
    'TextParagraph',
    'DecoratedText',
    'TextInput',
    'TextButton',
    'Action',
    'ComposeActionResponseBuilder',
  ]) {
    cardService['new' + kind] = () => {
      const data: Record<string, unknown> = { kind, children: [] }
      for (const field of [
        'Title',
        'Subtitle',
        'Header',
        'TopLabel',
        'Text',
        'WrapText',
        'FieldName',
        'Value',
        'Multiline',
        'TextButtonStyle',
        'BackgroundColor',
        'FunctionName',
        'Parameters',
        'GmailDraft',
      ]) {
        data['set' + field] = (value: unknown) => {
          if (field === 'Parameters') revision = (value as { revision: string }).revision
          data[field] = value
          return data
        }
      }
      data.setComposeAction = (action: object, type: string) => {
        assert.equal(type, 'reply')
        data.action = action
        return data
      }
      data.addSection = data.addWidget = (child: object) => {
        ;(data.children as unknown[]).push(child)
        return data
      }
      data.build = () => data
      return data
    }
  }
  const context = vm.createContext({
    CardService: cardService,
    GmailApp: {
      setCurrentMessageAccessToken: (t: string) => assert.equal(t, 'test-token'),
      getMessageById: (message: string) => (message === id() ? current : null),
    },
    Utilities: {
      DigestAlgorithm: { SHA_256: 1 },
      Charset: { UTF_8: 2 },
      computeDigest: (_: number, value: string) => createHash('sha256').update(value).digest(),
      base64EncodeWebSafe: (b: Buffer) => b.toString('base64url'),
    },
    CacheService: {
      getUserCache: () => ({
        get: (k: string) => cache.get(k),
        put: (k: string, v: string) => cache.set(k, v),
      }),
    },
    LockService: { getUserLock: () => ({ tryLock: () => !state.locked, releaseLock: () => {} }) },
  })
  vm.runInContext(code, context)
  const event = () => ({ gmail: { accessToken: 'test-token', messageId: id() } })
  const open = () =>
    JSON.stringify(context[manifest.addOns.gmail.contextualTriggers[0].onTriggerFunction](event()))
  const draft = (text = 'Edited by Jo') =>
    context.onGoodTermsDraft({
      ...event(),
      commonEventObject: {
        parameters: { revision },
        formInputs: { reply: { stringInputs: { value: [text] } } },
      },
    })
  const home = () => JSON.stringify(context[manifest.addOns.common.homepageTrigger.runFunction]())
  return { home, open, draft, writes, state, cache }
}
test('the installed Gmail artifact has scoped permissions and no external services or send path', () => {
  assert.deepEqual(
    manifest.oauthScopes.map((s: string) => s.split('/').at(-1)),
    [
      'gmail.addons.execute',
      'gmail.addons.current.message.readonly',
      'gmail.addons.current.action.compose',
    ],
  )
  assert.doesNotMatch(
    code,
    /UrlFetchApp|fetch\(|CLIENT_SECRET|sendEmail|\.send\(|\.reply\(|\.replyAll\(|\.createDraftReplyAll\(|localStorage|apps\.googleusercontent/,
  )
  const s = scenario()
  assert.match(s.home(), /15 creators · Signing as Jo/)
  assert.equal(s.state.reads, 0)
})
test('Gmail add-on supports editing and a single unsent reply draft', () => {
  const s = scenario(),
    view = s.open()
  assert.match(view, /Counter at \$3,500/)
  assert.match(view, /onGoodTermsDraft/)
  assert.match(view, /Best,\\nJo/)
  assert.deepEqual(s.writes, [])
  assert.equal(s.draft('  My terms  ').GmailDraft.id, 'draft-id')
  assert.throws(() => s.draft(), /previous draft/)
  assert.deepEqual(s.writes, ['My terms'])
})
test('Gmail decisions count distinct recently opened creators and leave raw content out of cache', () => {
  const s = scenario()
  s.open()
  s.state.pitch = solra(1)
  assert.match(s.open(), /2 creators · 1 for review · \$1,500 below rates/)
  s.state.pitch = solra(2)
  const hold = s.open()
  assert.match(hold, /3 creators · 2 for review/)
  assert.match(hold, /Exclusivity conflict/)
  assert.doesNotMatch(hold, /onGoodTermsDraft/)
  assert.throws(() => s.draft())
  assert.doesNotMatch(JSON.stringify([...s.cache]), /Sam Parker|Solra|Hi Maya|Jo|sunscreen|test-token/)
  const panel = panelFor(solra(1), roster[1], 'Jo')
  assert.equal(recentOffers([{ id: 2, gap: 0, review: true, at: 0 }], panel, 1, 21600000).summary, '')
})
test('messages outside the test format and unsafe sender mismatches skip body access', () => {
  for (const override of [
    { label: '' },
    { subject: 'Private' },
    { draft: true },
    { replyTo: 'someone@other.example' },
    { newer: true },
  ]) {
    const s = scenario()
    Object.assign(s.state, override)
    assert.doesNotMatch(s.open(), /onGoodTermsDraft/)
    assert.throws(() => s.draft())
    assert.equal(s.state.reads, 0)
    assert.deepEqual(s.writes, [])
  }
})
test('changed messages, drafts and concurrent actions stop a stale compose callback', () => {
  for (const override of [
    { label: '' },
    { draft: true },
    { newer: true },
    { locked: true },
    { pitch: solra(1) },
    { pitch: { ...solra(0), body: solra(0).body.replace('2,000', '2,400') } },
  ]) {
    const s = scenario()
    s.open()
    Object.assign(s.state, override)
    assert.throws(() => s.draft())
    assert.deepEqual(s.writes, [])
  }
  const s = scenario()
  s.open()
  assert.throws(() => s.draft('  '))
  s.state.failWrite = true
  assert.throws(() => s.draft(), /Interrupted/)
  assert.throws(() => s.draft(), /previous draft/)
  assert.equal(s.writes.length, 1)
})
test('all fictional pitches use the same policy in the panel and app', () => {
  for (const pitch of seed) {
    const s = scenario()
    s.state.pitch = pitch
    const view = s.open()
    const expected = panelFor(pitch, roster[pitch.creator], 'Jo')
    assert.equal(view.includes('onGoodTermsDraft'), !!expected.draft, pitch.id)
    assert.ok(view.includes(expected.title), pitch.id)
  }
})
test('Gmail checks the final edit again before creating a reply', () => {
  const s = scenario()
  s.open()
  assert.throws(() => s.draft('The fee includes paid usage.'), /advertising/)
  assert.throws(() => s.draft('We accept.'), /accept/)
  assert.deepEqual(s.writes, [])
})
