import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer, get } from 'node:http'
import { setTimeout as delay } from 'node:timers/promises'

// Give the page, the service worker and its cache fills one shared 20 Mbit/s link.
// Count what the host actually sends, including headers and closed connections.
async function meteredOrigin(upstream) {
  const sockets = new Set(), paths = new Set()
  let nextDelivery = 0
  const server = createServer((request, response) => {
    paths.add(request.url)
    const fetch = get(upstream + request.url, {headers:request.headers}, async incoming => {
      try {
        await delay(40)
        response.writeHead(incoming.statusCode, incoming.headers)
        for await (const buffer of incoming) {
          for (let offset = 0; offset < buffer.length && !response.destroyed; offset += 16384) {
            const chunk = buffer.subarray(offset, offset + 16384)
            nextDelivery = Math.max(performance.now(), nextDelivery) + chunk.length / 2500
            await delay(Math.max(0, nextDelivery - performance.now()))
            if (!response.destroyed) response.write(chunk)
          }
          if (response.destroyed) break
        }
        response.end()
      } catch { response.destroy() }
    })
    fetch.on('error', () => response.destroy())
    response.on('close', () => fetch.destroy())
  })
  server.on('connection', socket => sockets.add(socket))
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  return {
    url:'http://127.0.0.1:' + server.address().port, paths,
    bytes:() => [...sockets].reduce((total, socket) => total + socket.bytesWritten, 0),
    close:() => new Promise(resolve => {
      server.close(resolve)
      server.closeAllConnections()
    }),
  }
}

const actions = {
  fi: ['Aloita tehtävä','Aloita harjoitus'],
  sv: ['Starta uppgiften','Starta övningen'],
  en: ['Start task','Start exercise'],
}

/** @param {import('playwright').Browser} browser
 * @param {string} base
 * @param {keyof typeof actions} language
 */
export async function measureStartup(browser, base, language) {
  const {origin,pathname} = new URL(base)
  async function measure(lesson) {
    const context = await browser.newContext()
    const network = await meteredOrigin(origin)
    const errors = []
    try {
      // New learners land on Lesson 1. Automated browsers normally land in the scenario list.
      if (lesson) await context.addInitScript(() => Object.defineProperty(navigator,'webdriver',{get:() => false}))
      if (language !== 'fi') await context.addInitScript(lang => localStorage.setItem('ajovuoro.briefing-language',lang),language)
      const page = await context.newPage()
      page.on('pageerror',error => errors.push(error.message))
      await page.goto(network.url + pathname, {waitUntil:'commit'})
      await page.getByRole('button',{name:actions[language][lesson ? 0 : 1],exact:true}).click()
      if (lesson) {
        await page.locator('[data-cabin="door"]').click()
        await page.locator('[data-cabin="door"][aria-pressed="true"]').waitFor()
      } else {
        await page.keyboard.down('ArrowUp')
        await page.waitForFunction(() => Number(document.getElementById('speed').textContent) > 0)
        await page.keyboard.up('ArrowUp')
      }
      const milliseconds = await page.evaluate(() => performance.now())
      const bytes = network.bytes()
      assert.equal(await page.locator('html').getAttribute('lang'),language)
      const worker = network.url + pathname + 'game-cache.js'
      await page.waitForFunction(url => navigator.serviceWorker?.controller?.scriptURL === url,worker,{timeout:5000})
      const paths = [...network.paths].filter(p => p.startsWith(pathname)).map(p => p.slice(pathname.length))
      assert.ok(paths.includes('game-cache.js'), 'Missing service worker transfer')
      assert.ok(paths.some(path => /^assets\/main-[\w-]+\.js$/.test(path)), 'Missing game bundle transfer')
      assert.ok(!paths.some(path => /^assets\/theory-(practice|exam)-/.test(path)), 'Driving downloaded theory')
      assert.deepEqual(errors,[])
      assert.ok(milliseconds > 0 && milliseconds < 15000 && bytes > 0 && bytes <= 10000000,
        JSON.stringify({language,lesson,milliseconds,bytes}))
      return {milliseconds:Math.round(milliseconds), bytes}
    } finally { await context.close(); await network.close() }
  }
  return {firstLesson:await measure(true), firstDrive:await measure(false)}
}

export default async function checkStartup(root, base) {
  return measureStartup(root.context().browser(),base,'fi')
}
