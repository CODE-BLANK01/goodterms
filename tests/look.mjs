import { chromium } from 'playwright-core'
const b = await chromium.launch({ channel: 'chrome', headless: true })
const page = await b.newPage()
page.on('pageerror', (e) => console.log(e.message))
await page.goto('http://127.0.0.1:5198/')
await page.locator('.title').waitFor({ timeout: 15000 })
for (const [width, height] of [
  [1440, 940],
  [1280, 800],
  [390, 844],
]) {
  await page.setViewportSize({ width, height })
  if (width < 500) await page.locator('.mail').first().click()
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(250)
  console.log(width, await page.locator('.draftbottom').boundingBox())
  await page.screenshot({ path: '/tmp/good-terms-' + width + '.png' })
}
await b.close()
