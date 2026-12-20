import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
const base = 'http://127.0.0.1:' + (process.env.GOOD_TERMS_TEST_PORT || 5198)
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 880 } })
  const errors = [],
    calls = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.setDefaultTimeout(15000)
  const $ = (selector) => page.locator(selector)
  const button = (name) => page.getByRole('button', { name, exact: true }).first()
  const click = (name) => button(name).click()
  const shot = async (name) => {
    await $('.toast').waitFor({ state: 'hidden' })
    await page.screenshot({ path: '/tmp/good-terms-' + name + '.png' })
  }
  const info = { provider: 'OpenRouter', model: 'nvidia/nemotron-3.5-super-vl:free', ready: true }
  await page.route('**/api/model-info', (route) => route.fulfill({ json: info }))
  let fail = false
  await page.route('**/api/model', async (route) => {
    const req = route.request()
    assert.equal(req.headers()['x-good-terms-provider'], info.provider)
    const data = req.postDataJSON()
    calls.push(data)
    if (fail && data.task === 'read')
      return route.fulfill({ status: 422, json: { error: 'Provider unavailable' } })
    let output
    if (data.task === 'read') output = { category: 'Paid', strategy: 'Interested', risks: [] }
    if (data.task === 'compose')
      output = data.brief.approvedDraft.replace('Thanks for', 'Thanks so much for')
    if (data.task === 'audit')
      output = data.draft.includes('in the bag')
        ? [{ quote: 'in the bag', problem: 'Unapproved commitment' }]
        : []
    return route.fulfill({ json: { output, model: info.model } })
  })
  await page.goto(base)
  await $('.reply').waitFor()
  await page.evaluate(() => document.fonts.ready)
  await click('Update offer')
  await $('dialog .link').click()
  await $('.add-clause').click()
  await $('dialog input[type=checkbox]').waitFor()
  assert.equal(await $('dialog input[type=checkbox]').isChecked(), false)
  await $('dialog input[type=checkbox]').check()
  await click('Analyze pitch')
  await $('.term-change').first().waitFor()
  assert.match(await $('.term-change').first().innerText(), /Ad rights requested/)
  assert.match(await $('.reply').inputValue(), /separate license/)
  assert.deepEqual(
    calls.map((c) => c.task),
    ['read', 'compose'],
  )
  assert.match(calls[0].previous, /2,000/)
  await $('.decision').click()
  assert.match(await $('.why').innerText(), /OpenRouter/)
  await $('.decision').click()
  await shot('offer')
  const good = await $('.reply').inputValue()
  await $('.reply').fill('The fee includes paid usage.')
  assert.equal(await button('Copy reply').isDisabled(), true)
  assert.equal(await button('Save & next').isDisabled(), true)
  await click('Message options')
  assert.equal(await button('Export draft (.eml)').count(), 0)
  await click('Message options')
  await $('.reply').scrollIntoViewIfNeeded()
  await shot('flag')
  await $('.reply').fill(good + ' The deal is in the bag.')
  await click('Review with OpenRouter')
  await $('.draft-checks.notice').waitFor()
  assert.match(await $('.draft-checks').innerText(), /in the bag/)
  await page.reload()
  assert.equal(await button('Save & next').isDisabled(), true)
  await $('.reply').fill(good)
  await click('Review with OpenRouter')
  await $('.draft-checks').filter({ hasText: 'No issues flagged · OpenRouter' }).waitFor()
  assert.equal(await button('Save & next').isDisabled(), false)
  assert.ok(calls.every((data) => !JSON.stringify(data).includes('apiKey')))
  assert.deepEqual(await $('nav button').allInnerTexts(), ['Inbox', 'Campaigns', 'Roster'])
  await page.goto(base + '/#evaluation')
  await $('.lab-header').waitFor()
  assert.equal(await $('nav,.me,.new,.thread').count(), 0)
  await $('.metric-stats').waitFor()
  assert.equal(await $('button.case-row').count(), 40)
  assert.equal(await $('button.case-row .fail').count(), 0)
  await shot('evaluation')
  await click('Offer changes')
  assert.equal(await $('button.case-row').count(), 8)
  await shot('changes')
  await click('Run OpenRouter')
  await $('.run-label').filter({ hasText: '6/6 complete' }).waitFor()
  assert.equal(await $('button.case-row').count(), 6)
  assert.equal(await $('button.case-row .fail').count(), 0)
  const downloaded = page.waitForEvent('download')
  await click('Download results')
  const result = await downloaded
  const report = JSON.parse(await readFile(await result.path(), 'utf8'))
  assert.equal(report.summary.total, 6)
  assert.ok(report.summary.overrides > 0)
  assert.equal(report.summary.proposals, 6)
  assert.ok(!JSON.stringify(report).includes('in the bag'))
  fail = true
  await click('Run OpenRouter')
  await $('.run-label').filter({ hasText: '6/6 complete' }).waitFor()
  await click('Failed · 4')
  assert.equal(await $('button.case-row').count(), 4)
  assert.match(await $('.case-detail').innerText(), /Provider unavailable/)
  await click('Run rules')
  await click('Draft checks')
  for (const width of [1280, 1161, 1100, 926, 850, 768, 600, 390, 320]) {
    await page.setViewportSize({ width, height: 844 })
    const layout = await page.evaluate(() => {
      const rect = (s) => document.querySelector(s).getBoundingClientRect()
      return {
        scroll: document.documentElement.scrollWidth,
        fits: rect('.logo').right <= rect('.lab-header a').left,
      }
    })
    assert.equal(layout.scroll, width)
    assert.ok(layout.fits, 'Header overlaps at ' + width)
    if (width === 390) await shot('eval-mobile')
  }
  await page.reload()
  await $('.metric-stats').waitFor()
  assert.equal(await $('button.case-row').count(), 40)
  await page.getByRole('link', { name: 'Back to inbox' }).click()
  await $('.mail').first().click()
  await $('.reply').waitFor()
  assert.equal(await $('.reply').inputValue(), good)
  assert.doesNotMatch(page.url(), /#evaluation/)
  assert.deepEqual(errors, [])
  console.log(
    'Hosted opt-in, new ad request, draft and audit holds, live evaluation, errors, export and mobile layout passed',
  )
} finally {
  await browser.close()
}
