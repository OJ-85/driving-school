import assert from 'node:assert/strict'
import { appendFile, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Builder, Browser, By, Key, Select, until } from 'selenium-webdriver'
import chrome from 'selenium-webdriver/chrome.js'
import edge from 'selenium-webdriver/edge.js'
import firefox from 'selenium-webdriver/firefox.js'
import { preview } from 'vite'

const browsers = { chrome: Browser.CHROME, edge: Browser.EDGE, firefox: Browser.FIREFOX, safari: Browser.SAFARI }
const args = process.argv.slice(2)
const offline = args.includes('--offline')
const checkFallback = args.includes('--check-no-gpu')
const statistics = args.includes('--statistics')
const [browser, version] = args.filter(arg => !['--offline','--check-no-gpu','--statistics'].includes(arg))
assert.ok([offline, checkFallback, statistics].filter(Boolean).length <= 1, 'Run offline, graphics fallback and statistics checks separately')
assert.ok(Object.hasOwn(browsers, browser), 'Choose chrome, edge, firefox or safari')
assert.ok(version === undefined || version === 'stable' || /^[1-9]\d*$/.test(version), 'Use stable or a browser major version')

const collector = statistics ? await (await import('./statistics-transport.mjs')).startStatisticsCheck() : undefined
let server, driver, profile
async function checkCompatibility() {
  const builder = new Builder().forBrowser(browsers[browser], version)
  if (browser === 'firefox' && process.env.FIREFOX_BIN) {
    builder.setFirefoxOptions(new firefox.Options().setBinary(process.env.FIREFOX_BIN))
  }
  if (browser === 'chrome' || browser === 'edge') {
    profile = await mkdtemp(join(tmpdir(), 'ajovuoro-webdriver-'))
    const flags = ['--user-data-dir=' + profile]
    if (process.env.CI) flags.push('--headless=new', '--use-angle=swiftshader', '--enable-unsafe-swiftshader')
    if (browser === 'chrome') builder.setChromeOptions(new chrome.Options().addArguments(...flags))
    else builder.setEdgeOptions(new edge.Options().addArguments(...flags))
  }
  driver = await builder.build()
  const caps = await driver.getCapabilities()
  const name = caps.getBrowserName()
  assert.equal(name.toLowerCase(), browsers[browser].toLowerCase())
  const actual = caps.getBrowserVersion()
  console.log(name, actual, caps.getPlatform())
  if (version && version !== 'stable') assert.equal(actual.split('.')[0], version, 'Unexpected browser major version')
  await driver.manage().window().setRect({ width: 1100, height: 800 })

  const byId = id => driver.findElement(By.id(id))
  const visible = async locator => {
    const element = await driver.wait(until.elementLocated(locator), 45000)
    await driver.wait(until.elementIsVisible(element), 45000)
    return element
  }
  const click = async id => {
    const element = await visible(By.id(id))
    try { await element.click() } catch (error) {
      // Safari reports some failed clicks without a message: name what covers the target.
      const cover = await driver.executeScript(target => {
        target.scrollIntoView({block: 'center'})
        const box = target.getBoundingClientRect()
        const top = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)
        return {box: [box.x, box.y, box.width, box.height].map(Math.round), viewport: [innerWidth, innerHeight],
          top: top && (top.id || top.tagName) + (top === target || target.contains(top) ? ' (target)' : '')}
      }, element)
      // Safari 27 on Intel runners rejects some clicks on a visible, uncovered button with an empty
      // WebDriverError. Click it from the page then, and let the following steps check the result.
      if (cover.top === id + ' (target)' && error instanceof Error && error.name === 'WebDriverError' && !error.message) {
        console.log('Native click on #' + id + ' failed without a message; clicking from the page')
        await driver.executeScript(target => target.click(), element)
        return
      }
      throw new Error('Could not click #' + id + ': ' + JSON.stringify(cover) + ' · ' + (error instanceof Error ? error.name + ' ' + error.message : error))
    }
  }
  async function answerTheoryQuestion() {
    await click('open-theory-exam')
    await click('te-start')
    const answer = By.css('#te-answers input')
    await (await visible(answer)).click()
    await click('te-next')
    await click('te-prev')
    assert.ok(await (await visible(answer)).isSelected(), 'Theory exam lost the answer')
  }
  const seekPass = async () => {
    const event = await visible(By.xpath("//ul[@id='rule-events']//button[contains(., 'Pysähtynyt auto ohitettiin')]"))
    await event.click()
    const tick = Number(await byId('timeline').getAttribute('value'))
    assert.ok(tick > 0, 'Expected a recorded failure-to-stop event')
    return tick
  }

  const base = new URL(server.config.base, 'http://127.0.0.1:' + server.httpServer.address().port).href
  async function reload() {
    // Firefox WebDriver's refresh forces a cache bypass. Exercise an ordinary
    // reload, which keeps the installed service worker in the navigation path.
    const document = await byId('primary')
    await driver.executeScript('location.reload()')
    await driver.wait(until.stalenessOf(document), 45000)
  }
  // Probe before loading the game so a renderer regression cannot qualify the host for the fallback.
  let noWorkingContext = false
  if (checkFallback) {
    await driver.get(base + 'ajovuoro.svg')
    noWorkingContext = await driver.executeScript(() => ['low-power','default','high-performance'].every(powerPreference => {
      const canvas = document.createElementNS('http://www.w3.org/1999/xhtml','canvas')
      const gl = canvas.getContext('webgl2',{powerPreference})
      const lost = !gl || (!gl.getParameter(gl.VERSION) && gl.isContextLost())
      gl?.getExtension('WEBGL_lose_context')?.loseContext()
      return lost
    }))
  }
  await driver.get(base)
  await driver.wait(() => driver.executeScript("return !document.documentElement.hasAttribute('data-startup')"), 45000)
  const glVersion = await driver.executeScript(() => {
    const gl = document.querySelector('canvas').getContext('webgl2')
    return gl && !gl.isContextLost() && document.getElementById('scene-error').hidden && gl.getParameter(gl.VERSION)
  })
  if (!glVersion) {
    const reason = await byId('scene-error-detail').getProperty('textContent')
    assert.ok(noWorkingContext,'WebGL 2 scene startup failed: ' + reason)
    await visible(By.id('scene-error'))
    assert.ok(reason && !await (await byId('primary')).isEnabled(), 'Expected a diagnostic and disabled driving')
    await answerTheoryQuestion()
    const outcome = name + ' ' + actual + ' · no working WebGL 2 context before startup. Driving disabled, startup diagnostic and theory exam verified.'
    console.log(outcome)
    if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY,'- ' + outcome + '\n')
    return
  }
  if (offline) {
    await driver.wait(() => driver.executeScript('return !!navigator.serviceWorker.controller'), 45000)
    const installation = await driver.executeAsyncScript(done => {
      (async () => {
        const registration = await navigator.serviceWorker.getRegistration()
        const url = document.querySelector('link[rel="manifest"]').href
        const manifest = await fetch(url).then(response => response.json())
        return [registration.scope, new URL(manifest.scope,url).href, new URL(manifest.start_url,url).href]
      })().then(done, () => done([]))
    })
    assert.deepEqual(installation,[base,base,base], 'The installed game must start inside its release scope')
    await click('open-settings')
    await (await visible(By.css('#offline-panel summary'))).click()
    const save = await visible(By.id('offline-save'))
    const language = await visible(By.id('settings-language'))
    async function selectLanguage(value) {
      // The offline controls and the selector are at opposite ends of a scrolling dialog.
      // SafariDriver clicks the option without first scrolling its parent select into view.
      await driver.executeScript("arguments[0].scrollIntoView({block:'center'})", language)
      await new Select(language).selectByValue(value)
    }
    const status = await byId('offline-status')
    const waitForStatus = text => driver.wait(async () => {
      const message = await status.getText()
      assert.doesNotMatch(message, /ei voitu vahvistaa|kunde inte bekräftas|could not be verified/, 'Offline package failed to save')
      return message.includes(text)
    }, 190000, 'Missing offline status: ' + text)
    await selectLanguage('sv')
    await waitForStatus('att ladda ner')
    await save.click()
    await selectLanguage('en')
    await waitForStatus('MB to download')
    await save.click()
    await waitForStatus('ready to play offline')
    await selectLanguage('sv')
    await waitForStatus('Spelet är klart')
    await selectLanguage('fi')
    await waitForStatus('Peli on valmis')
    // Keep the WebDriver session alive while replacing the game's tab. No origin server
    // remains to satisfy navigation, lazy collision code, or a later history reload.
    await server.close()
    const original = await driver.getWindowHandle()
    await driver.switchTo().newWindow('tab')
    const fresh = await driver.getWindowHandle()
    await driver.switchTo().window(original)
    await driver.close()
    await driver.switchTo().window(fresh)
    await driver.get(base + '?offline-check=1')
    await driver.wait(() => driver.executeScript("return !!navigator.serviceWorker.controller && !document.documentElement.hasAttribute('data-startup')"), 45000)
    const pictures = await driver.executeAsyncScript(done => {
      (async () => {
        const cache = await caches.open('ajovuoro-offline:' + new URL('.',location.href).href)
        const files = (await cache.keys()).map(key => key.url)
        for (const language of ['sv','en']) {
          const url = files.find(url => new RegExp('-'+language+'-[\\w-]{8}\\.webp$').test(url))
          if (!url) return false
          const picture = new Image()
          picture.src = url
          await picture.decode()
        }
        return true
      })().then(done, () => done(false))
    })
    assert.ok(pictures, 'The saved Swedish and English theory pictures must open offline')
  }
  await new Select(await byId('exercise')).selectByValue('koivula-stopped-at-crossing')
  if (collector) await collector.enable(driver, visible)
  await driver.wait(until.elementIsEnabled(await byId('primary')), 45000)
  await click('primary')
  await driver.actions().keyDown(Key.ARROW_UP).perform()
  await visible(By.id('mirrors'))
  await visible(By.id('review'))
  await driver.actions().keyUp(Key.ARROW_UP).perform()
  assert.match(await byId('rule-events').getText(), /Pysähtynyt auto ohitettiin/)
  if (collector) await collector.verifyDrive(driver)
  await click('review')
  const tick = await seekPass()
  await click('camera')
  await visible(By.id('mirrors'))
  await click('primary')

  // Wait for the history dialog to finish persisting this attempt before reloading.
  await click('open-history')
  await visible(By.id('history-replay'))
  await reload()
  await click('open-history')
  await click('history-replay')
  await driver.wait(async () => (await byId('stage').getProperty('textContent')) === 'Tallennettu uusinta', 45000)
  assert.equal(await seekPass(), tick, 'Archived replay changed the event frame')
  // The crossing uses lane-following physics. A manually steered lesson also loads Rapier's WASM.
  await reload()
  await new Select(await visible(By.id('exercise'))).selectByValue('course-steering')
  await driver.wait(until.elementIsEnabled(await byId('primary')), 45000)
  await click('primary')
  await driver.actions().keyDown(Key.ARROW_DOWN).sendKeys('8').perform()
  await driver.wait(until.elementTextIs(await byId('gear'), 'D'), 10000)
  await driver.actions().keyUp(Key.ARROW_DOWN).keyDown(Key.ARROW_UP).perform()
  await visible(By.id('review'))
  await driver.actions().keyUp(Key.ARROW_UP).perform()
  assert.match(await byId('rule-events').getText(), /Osuma kartioon/)
  await click('review')
  await (await visible(By.xpath("//ul[@id='rule-events']//button[contains(., 'Osuma kartioon')]"))).click()
  const coneTick = Number(await byId('timeline').getAttribute('value'))
  assert.ok(coneTick > 0)
  assert.equal(coneTick, Number(await byId('timeline').getAttribute('max')), 'Replay did not reach the collision')

  await click('primary')
  await answerTheoryQuestion()
  await click('te-leave')
  await click('open-history')
  await (await visible(By.css('#share-progress summary'))).click()
  await click('create-share')
  const link = await (await visible(By.id('preview-share'))).getAttribute('href')
  assert.equal(link.split(/[?#]/)[0], new URL('opettaja.html',base).href)
  await driver.get(link)
  const language = new Select(await visible(By.id('report-language')))
  for (const [locale, titles] of [
    ['sv', ['Styrning och körlinje', 'En bil har stannat före övergångsstället']],
    ['en', ['Steering and positioning', 'A vehicle has stopped before the crossing']],
  ]) {
    await language.selectByValue(locale)
    const recent = await driver.findElements(By.css(`#report-recent span[lang="${locale}"]`))
    assert.deepEqual(await Promise.all(recent.map(title => title.getText())), titles)
  }
  const result = glVersion + (offline ? ' · offline' : '') + (statistics ? ' · cookie-free statistics verified' : '') + ' · crosswalk and archived replay at tick ' + tick + ', WASM cone collision at tick ' + coneTick + ', instructor report in Swedish and English'
  console.log(result)
  if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, 'graphics=available\n')
  if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, '- ' + name + ' ' + actual + ' (' + caps.getPlatform() + '): ' + result + '\n')
  if (version === 'stable' && process.env.GITHUB_OUTPUT) {
    await appendFile(process.env.GITHUB_OUTPUT, 'previous=' + (Number.parseInt(actual, 10) - 1) + '\n')
  }
}

try {
  server = await preview({ base: process.env.AJOVUORO_PREVIEW_BASE || '/', preview: { host: '127.0.0.1', port: 0, proxy: collector?.proxy }, logLevel: 'error' })
  await checkCompatibility()
} catch (error) {
  // macOS pipes stderr asynchronously: name the failure first, before the long page dump.
  console.error('Compatibility check failed: ' + (error instanceof Error ? error.stack ?? error.message : String(error)))
  if (driver) {
    await mkdir('test-results', { recursive: true })
    await writeFile('test-results/' + browser + '.png', await driver.takeScreenshot(), 'base64')
    console.error(await driver.executeScript('return document.body.innerText'))
  }
  throw error
} finally {
  try { await driver?.quit() } finally {
    if (server?.httpServer.listening) await server.close()
    await collector?.close()
    if (profile) await rm(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 })
  }
}
