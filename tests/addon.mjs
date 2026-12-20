import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const base = 'http://127.0.0.1:' + (process.env.GOOD_TERMS_TEST_PORT || 5198)
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 850 } })
  page.setDefaultTimeout(15000)
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  const $ = (s) => page.locator(s)
  const click = (name) => page.getByRole('button', { name, exact: true }).first().click()
  const snap = (name) => page.screenshot({ path: '/tmp/good-terms-' + name + '.png' })
  // Simulate copying without changing the user's clipboard.
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async (text) => {
          window.copied = text
        },
      },
    }),
  )
  await page.goto(base)
  await click('Workspace menu')
  await click('Gmail side panel')
  await $('.panel-content textarea').waitFor()
  await page.evaluate(() => document.fonts.ready)
  await snap('gmail')
  const pitch = $('.addon-guide select')
  assert.equal(await pitch.locator('option').count(), 22)
  assert.match(await $('.panel-content textarea').inputValue(), /3,500/)
  await $('.panel-content textarea').fill('Please share the timeline.')
  await click('Preview reply draft')
  assert.match(await $('.panel-composer').innerText(), /Please share the timeline/)
  assert.match(await $('.panel-composer').innerText(), /No Gmail draft/)
  await click('Back to review')
  assert.equal(await $('.panel-content textarea').inputValue(), 'Please share the timeline.')
  await pitch.selectOption({
    label: await pitch.locator('option').filter({ hasText: 'Theo Miles' }).first().innerText(),
  })
  assert.match(
    await $('.recent-campaign').innerText(),
    /2 creators · 1 for review · \$1,500 below rates/,
  )
  assert.equal(await $('.panel-content textarea').count(), 0)
  assert.match(await $('.panel-decision').innerText(), /Exclusivity conflict/)
  await click('Copy Code.gs')
  const code = await page.evaluate(() => window.copied)
  assert.equal(code, readFileSync('.local/gmail-addon/Code.gs', 'utf8'))
  assert.doesNotMatch(
    code,
    /Hi Maya|CLIENT_SECRET|gmail\.compose|gmail\.readonly|apps\.googleusercontent\.com/,
  )
  await click('Copy appsscript.json')
  const manifest = JSON.parse(await page.evaluate(() => window.copied))
  assert.deepEqual(manifest, JSON.parse(readFileSync('gmail-addon/appsscript.json', 'utf8')))
  await page.setViewportSize({ width: 390, height: 844 })
  await snap('gmail-mobile')
  assert.equal(await $('dialog').evaluate((el) => el.scrollWidth <= el.clientWidth), true)
  await click('Close')
  await click('Workspace menu')
  await click('Create workspace')
  await page.getByLabel('Workspace name').fill('Orbit')
  await page.getByLabel('Sign replies as').fill('Casey')
  await click('Create workspace')
  await click('Workspace menu')
  await click('Gmail side panel')
  await $('dialog .primary').click()
  await page.getByLabel('Creator name').fill('Lou Kim')
  await page.getByLabel('Niche').fill('Travel')
  await page.getByLabel('Reel rate').fill('4123')
  await click('Add to roster')
  await click('Workspace menu')
  await click('Gmail side panel')
  await click('Copy Code.gs')
  const personal = await page.evaluate(() => window.copied)
  assert.match(personal, /Lou Kim/)
  assert.match(personal, /4123/)
  assert.match(personal, /Casey/)
  assert.doesNotMatch(personal, /Maya Chen|Sam Parker/)
  assert.match(await $('.panel-content textarea').inputValue(), /Casey$/)
  assert.deepEqual(errors, [])
  console.log('Gmail preview, desktop and mobile, draft holds and roster-specific setup passed')
} finally {
  await browser.close()
}
