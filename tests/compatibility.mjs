import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Builder, Browser, By, Key, Select, until } from 'selenium-webdriver'
import chrome from 'selenium-webdriver/chrome.js'
import edge from 'selenium-webdriver/edge.js'
import firefox from 'selenium-webdriver/firefox.js'
import { preview } from 'vite'

const browsers = { chrome: Browser.CHROME, edge: Browser.EDGE, firefox: Browser.FIREFOX, safari: Browser.SAFARI }
const browser = process.argv[2]
assert.ok(Object.hasOwn(browsers, browser), 'Choose chrome, edge, firefox or safari')

const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
let driver, profile
try {
  const builder = new Builder().forBrowser(browsers[browser])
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
  console.log(name, caps.getBrowserVersion(), caps.getPlatform())

  const byId = id => driver.findElement(By.id(id))
  const visible = async locator => {
    const element = await driver.wait(until.elementLocated(locator), 45000)
    await driver.wait(until.elementIsVisible(element), 45000)
    return element
  }
  const click = async id => (await visible(By.id(id))).click()
  const seekPass = async () => {
    const event = await visible(By.xpath("//ul[@id='rule-events']//button[contains(., 'Pysähtynyt auto ohitettiin')]"))
    await event.click()
    const tick = Number(await byId('timeline').getAttribute('value'))
    assert.ok(tick > 0, 'Expected a recorded failure-to-stop event')
    return tick
  }

  await driver.get('http://127.0.0.1:' + server.httpServer.address().port)
  await driver.wait(() => driver.executeScript("return !document.documentElement.hasAttribute('data-startup')"), 45000)
  const glVersion = await driver.executeScript(() => {
    const gl = document.querySelector('canvas').getContext('webgl2')
    return gl && !gl.isContextLost() && document.getElementById('scene-error').hidden && gl.getParameter(gl.VERSION)
  })
  assert.ok(glVersion, 'The game could not render its WebGL 2 scene')
  await new Select(await byId('exercise')).selectByValue('koivula-stopped-at-crossing')
  await driver.wait(until.elementIsEnabled(await byId('primary')), 45000)
  await click('primary')
  await driver.actions().keyDown(Key.ARROW_UP).perform()
  await visible(By.id('mirrors'))
  await visible(By.id('review'))
  await driver.actions().keyUp(Key.ARROW_UP).perform()
  assert.match(await byId('rule-events').getText(), /Pysähtynyt auto ohitettiin/)
  await click('review')
  const tick = await seekPass()
  await click('camera')
  await visible(By.id('mirrors'))
  await click('primary')

  // Wait for the history dialog to finish persisting this attempt before reloading.
  await click('open-history')
  await visible(By.id('history-replay'))
  await driver.navigate().refresh()
  await click('open-history')
  await click('history-replay')
  await driver.wait(async () => (await byId('stage').getProperty('textContent')) === 'Tallennettu uusinta', 45000)
  assert.equal(await seekPass(), tick, 'Archived replay changed the event frame')
  console.log(glVersion + ' · crosswalk, cockpit, feedback and IndexedDB replay verified at tick ' + tick)
} catch (error) {
  if (driver) {
    await mkdir('test-results', { recursive: true })
    await writeFile('test-results/' + browser + '.png', await driver.takeScreenshot(), 'base64')
    console.error(await driver.executeScript('return document.body.innerText'))
  }
  throw error
} finally {
  try { await driver?.quit() } finally {
    await server.close()
    if (profile) await rm(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 })
  }
}
