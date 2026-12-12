import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer, get } from 'node:http'
import { setTimeout as delay } from 'node:timers/promises'

// Give the page, the service worker and its cache fills one shared 20 Mbit/s link.
// The upstream production preview negotiates compression with the browser as usual.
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

export default async function checkStartup(root, base) {
  async function measure(lesson) {
    const context = await root.context().browser().newContext()
    const network = await meteredOrigin(new URL(base).origin)
    try {
      // New learners land on Lesson 1. Automated browsers normally land in the scenario list.
      if (lesson) await context.addInitScript(() => Object.defineProperty(navigator,'webdriver',{get:() => false}))
      const page = await context.newPage()
      await page.goto(network.url, {waitUntil:'commit'})
      if (lesson) {
        await page.getByRole('button',{name:'Aloita tehtävä',exact:true}).click()
        await page.locator('[data-cabin="door"]').click()
        await page.locator('[data-cabin="door"][aria-pressed="true"]').waitFor()
      } else {
        await page.getByRole('button',{name:'Aloita harjoitus',exact:true}).click()
        await page.keyboard.down('ArrowUp')
        await page.waitForFunction(() => Number(document.getElementById('speed').textContent) > 0)
        await page.keyboard.up('ArrowUp')
      }
      const milliseconds = await page.evaluate(() => Math.round(performance.now()))
      const bytes = network.bytes()
      assert.ok(network.paths.has('/game-cache.js') && await page.evaluate(() => !!navigator.serviceWorker.controller),
        'Expected this fresh visit to install and activate the service worker')
      assert.ok([...network.paths].some(path => /^\/assets\/main-[\w-]+\.js$/.test(path)), 'Missing game bundle transfer')
      assert.ok(![...network.paths].some(path => /^\/assets\/theory-(practice|exam)-/.test(path)), 'Driving downloaded theory')
      assert.ok(milliseconds < 15000 && bytes <= 10000000, JSON.stringify({lesson,milliseconds,bytes}))
      return {milliseconds, bytes}
    } finally { await context.close(); await network.close() }
  }
  return {firstLesson:await measure(true), firstDrive:await measure(false)}
}
