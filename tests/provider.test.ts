import assert from 'node:assert/strict'
import test from 'node:test'
import { z } from 'zod'
import { analyze } from '../src/engine.ts'
import { roster, solra } from '../src/data.ts'
import { reviewInput } from '../src/verify.ts'

// Node runs each test file in its own process. Never send a live request in this suite.
process.env.AI_PROVIDER = 'openrouter'
process.env.OPENROUTER_MODEL = 'test/stale-paid-model'
process.env.OPENROUTER_DEMO_TRAINING = '0'
process.env.OPENROUTER_API_KEY = 'fixture-only'
const { hostedJSON, info } = await import('../server/provider.ts')
const { audit, briefSchema, checkRewrite, compose, extract } = await import('../server/model.ts')
const response = (payload: object, finish = 'stop') =>
  Response.json({ choices: [{ finish_reason: finish, message: { content: JSON.stringify(payload) } }] })
const p = solra(0),
  c = roster[0]
const brief = briefSchema.parse(reviewInput(p, analyze(p, c)))
test('OpenRouter receives strict schemas, never an API key in the prompt or public config', async (t) => {
  assert.deepEqual(info, {
    provider: 'OpenRouter',
    model: 'nvidia/nemotron-3.5-super-vl:free',
    ready: true,
  })
  let called = 0
  t.mock.method(globalThis, 'fetch', async (url: string, req: RequestInit) => {
    called++
    assert.equal(url, 'https://openrouter.ai/api/v1/chat/completions')
    assert.equal(req.method, 'POST')
    assert.equal(new Headers(req.headers).get('Authorization'), 'Bearer fixture-only')
    assert.doesNotMatch(String(req.body), /fixture-only/)
    const body = JSON.parse(String(req.body))
    assert.equal(body.model, 'nvidia/nemotron-3.5-super-vl:free')
    assert.deepEqual(body.provider, { require_parameters: true, data_collection: 'deny' })
    assert.equal(body.response_format.type, 'json_schema')
    assert.equal(body.response_format.json_schema.strict, true)
    assert.equal(body.response_format.json_schema.schema.additionalProperties, false)
    assert.match(body.messages[1].content, /Previous offer text/)
    return response({
      category: 'Paid',
      budget: '$12,345',
      deliverable: 'one Instagram Reel',
      date: 'April 1',
      usage: '',
      exclusive: '',
      campaign: '',
      reason: 'Test',
      strategy: 'Counter',
      risks: [
        { kind: 'extra', quote: 'Never requested' },
        { kind: 'advertising', quote: 'Previous offer text' },
        { kind: 'extra', quote: 'two extra hooks' },
      ],
    })
  })
  const parsed = await extract(
    p.subject,
    p.body + ' Could you send two extra hooks?',
    'Previous offer text',
  )
  assert.equal(called, 1)
  assert.equal(parsed.date, '')
  assert.equal(parsed.budget, '')
  assert.equal(parsed.deliverable, 'one Instagram Reel')
  assert.deepEqual(parsed.risks, [{ kind: 'extra', quote: 'two extra hooks' }])
})
test('hosted errors, cutoffs and malformed model JSON cannot become valid responses', async () => {
  const schema = z.object({ reply: z.string() })
  for (const result of [
    new Response('error', { status: 429 }),
    response({ reply: 'done' }, 'length'),
    response({ reply: 42 }),
    Response.json({}),
  ]) {
    await assert.rejects(hostedJSON('test', schema, 'fake', async () => result))
  }
  await assert.rejects(
    hostedJSON('test', schema, '', async () => response({ reply: 'unused' })),
    /No hosted key/,
  )
})
test('composition preserves protected policy text and rejects a changed price or rights', async (t) => {
  const outputs = [
    { opening: 'Thank you for thinking of Maya!', question: 'Can we change the subject?' },
    { opening: 'Thanks, we will do the post for $1!', question: 'Any thoughts?' },
  ]
  t.mock.method(globalThis, 'fetch', async () => response(outputs.shift()!))
  const text = await compose(brief)
  assert.match(text, /Thank you for thinking of Maya!/)
  assert.match(text, /3,500 USD/)
  assert.ok(!text.includes('change the subject'))
  await assert.rejects(compose(brief), /Unsafe rewrite/)
  assert.throws(
    () => checkRewrite('The fee excludes paid usage.', 'The fee includes paid usage.'),
    /Unsafe rewrite/,
  )
})
test('model review requires exact evidence in the proposed reply', async (t) => {
  const issues = [{ quote: 'It’s in the bag.', problem: 'Unapproved commitment' }]
  t.mock.method(globalThis, 'fetch', async () => response({ issues }))
  assert.deepEqual(await audit(brief, 'It’s in the bag.'), issues)
  await assert.rejects(audit(brief, 'Thank you!'))
})

test('free provider blocks give actionable messages without revealing upstream content', async () => {
  const schema = z.object({ reply: z.string() })
  for (const [status, reason, expected] of [
    [404, 'data policy (Free model training)', /privacy settings/],
    [429, 'capacity', /rate limit/],
    [401, 'bad key', /rejected access/],
  ] as const) {
    await assert.rejects(
      hostedJSON('test', schema, 'fake', async () =>
        Response.json({ error: { message: reason + ' confidential' } }, { status }),
      ),
      (err) =>
        err instanceof Error && expected.test(err.message) && !err.message.includes('confidential'),
    )
  }
})
