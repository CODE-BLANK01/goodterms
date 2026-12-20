import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

// This rehearsal uses the fictional sample roster in a disposable browser context.
const base = 'http://127.0.0.1:5198'
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 950 } })
  page.setDefaultTimeout(15000)
  const info = await (await page.request.get(base + '/api/model-info')).json()
  assert.equal(
    info.model,
    'nvidia/nemotron-3.5-super-vl:free',
    'Start npm run demo with the demo OpenRouter key first.',
  )
  assert.equal(info.ready, true)
  const calls = []
  page.on('response', (res) => {
    if (res.url() === base + '/api/model') calls.push([res.request().postDataJSON().task, res.status()])
  })
  const $ = (s) => page.locator(s)
  const button = (name) => page.getByRole('button', { name, exact: true }).first()
  const click = (name) => button(name).click()
  await page.goto(base)
  await $('.reply').waitFor()
  await $('.outlier').click()
  assert.equal(await $('.table button').count(), 15)
  assert.match(await $('.rate-gaps summary').innerText(), /4,100/)
  await click('Only exceptions')
  assert.equal(await $('.table button').count(), 2)
  await $('.anomaly').click()
  await $('.facts button').nth(3).click()
  assert.match(await $('mark').innerText(), /perpetual paid social rights/)
  await $('.compare').click()
  await $('.table button').filter({ hasText: 'Theo Miles' }).click()
  assert.equal(await $('.reply').count(), 0)
  await $('.mail').first().click()
  console.log('Solra comparison, Cleo’s license request and Theo’s conflict passed.')
  await click('Update offer')
  await $('dialog .link').click()
  await $('.add-clause').click()
  await $('dialog input[type=checkbox]').check()
  const start = Date.now()
  await click('Analyze pitch')
  await $('dialog').waitFor({ state: 'detached', timeout: 75000 })
  await $('.decision').click()
  const detail = await $('.why').innerText()
  console.log('Live result', calls, Date.now() - start + ' ms', detail)
  assert.match(detail, /nemotron-3.5-super-vl:free/)
  assert.doesNotMatch(detail, /Template reply/)
  assert.deepEqual(calls, [
    ['read', 200],
    ['compose', 200],
  ])
  assert.match(await $('.term-change').first().innerText(), /Ad rights requested/)
  const draft = await $('.reply').inputValue()
  assert.match(draft, /3,500 USD/)
  assert.match(draft, /separate license/)
  await $('.decision').click()
  await $('.reply').fill(draft + '\nThe fee includes paid usage.')
  assert.ok(await button('Copy reply').isDisabled())
  assert.ok(await button('Save & next').isDisabled())
  await $('.reply').fill(draft)
  await click('Save & next')
  await click('Saved')
  await page.reload()
  await $('.reply').waitFor()
  assert.equal(await $('.reply').inputValue(), draft)
  console.log('Verified the licensing hold and saved the corrected draft. Nothing sent.')
} finally {
  await browser.close()
}
