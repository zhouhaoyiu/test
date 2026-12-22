const { test } = require('node:test')
const assert = require('node:assert/strict')
const { existsSync } = require('node:fs')
const { resolve, sep } = require('node:path')
const { chromium } = require('playwright-core')

test('built Vue application mounts and renders the home page on reload', { timeout: 45000 }, async t => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  t.after(() => browser.close())
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.setDefaultTimeout(7000)

  // Serve local files only. Do not contact external services during CI.
  const root = resolve('dist')
  await page.route('**/*', route => {
    const url = new URL(route.request().url())
    const path = resolve(root, url.pathname === '/' ? 'index.html' : '.' + url.pathname)
    if (url.origin !== 'http://localhost' || !path.startsWith(root + sep) || !existsSync(path)) {
      return route.abort()
    }
    return route.fulfill({ path })
  })
  await page.goto('http://localhost/')
  for (let pass = 0; pass < 2; pass++) {
    if (pass) await page.reload()
    const main = page.locator('#app main.page')
    await main.waitFor({ state: 'visible' })
    assert.equal(await main.count(), 1)
    assert.equal(await main.getByRole('heading', { level: 1 }).innerText(), 'to')
    assert.equal(await main.locator('p').innerText(), 'Vue 3 + Vite migration complete.')
  }
  assert.deepEqual(errors, [])
})
