import assert from 'node:assert/strict'
import {once} from 'node:events'
import {existsSync} from 'node:fs'
import {createServer} from 'node:http'
import {extname} from 'node:path'
import {chromium} from 'playwright'
import {readLocalPackage} from './package-local.ts'

const types:Record<string,string>={
  '.webmanifest':'application/manifest+json','.js':'text/javascript','.css':'text/css',
  '.html':'text/html','.wasm':'application/wasm','.png':'image/png','.svg':'image/svg+xml',
  '.json':'application/json','.mp3':'audio/mpeg','.webp':'image/webp',
}
const prefix='/driving-school/'
if(!existsSync('dist/game-cache.js')) throw Error('Missing build. Run npm run release:local first.')
const {path,files,checksum}=readLocalPackage('dist','output')
console.log(path,'·',Object.keys(files).length,'files · SHA-256',checksum)

// Only serve in-memory ZIP entries. A request outside the deployment prefix
// reveals a root-relative reference that a normal development server can hide.
const missing=new Set<string>()
const server=createServer((req,res)=>{
  const url=req.url?.split('?')[0] ?? ''
  let name=''
  if(url.startsWith(prefix)) {
    try { name=decodeURIComponent(url.slice(prefix.length)) || 'index.html' }
    catch { res.writeHead(400).end(); return }
  }
  if(!Object.hasOwn(files,name)) {
    if(url!=='/favicon.ico') missing.add(url)
    res.writeHead(404).end()
    return
  }
  res.writeHead(200,{'Content-Type':types[extname(name)] ?? 'application/octet-stream'})
  res.end(files[name])
})
async function stop() {
  if(!server.listening) return
  const closed=once(server,'close')
  server.close()
  server.closeAllConnections()
  await closed
}

const executablePath=process.env.PLAYWRIGHT_CHROMIUM
const browser=await chromium.launch({
  executablePath,channel:!executablePath && process.platform==='win32' ? 'msedge' : undefined,
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'],
})
try {
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const address=server.address()
  assert(address && typeof address!=='string')
  const base='http://127.0.0.1:'+address.port+prefix
  const context=await browser.newContext()
  const page=await context.newPage()
  const errors:string[]=[]
  page.on('pageerror',error=>errors.push(error.message))
  await page.goto(base)
  await page.locator('#startup').waitFor({state:'hidden'})
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller)
  await page.locator('#open-settings').click()
  await page.locator('#settings-language').selectOption('en')
  await page.locator('#offline-panel summary').click()
  await page.locator('#offline-save').click()
  await page.locator('#offline-status').filter({hasText:'ready to play offline'}).waitFor({timeout:120_000})
  assert.deepEqual([...missing],[])
  await stop()
  await context.setOffline(true)
  console.log('Offline pack ready. Local server stopped.')

  await page.goto(base+'opettaja.html?lang=en')
  await page.locator('#report-help').waitFor()
  await page.goto(base+'?local-zip')
  await page.locator('#startup').waitFor({state:'hidden'})
  await page.locator('#free-mode').click()
  await page.locator('#free-destination').selectOption('0')
  await page.locator('#primary').click()
  await page.locator('#speed').waitFor()
  await page.keyboard.down('ArrowUp')
  await page.waitForFunction(()=>Number(document.getElementById('speed')?.textContent)>2)
  await page.keyboard.up('ArrowUp')
  await page.locator('#free-finish').click()
  await page.locator('#feedback-title').filter({hasText:'Free driving feedback'}).waitFor()
  await page.locator('#review').click()
  await page.locator('#timeline').waitFor()
  assert(Number(await page.locator('#timeline').getAttribute('max'))>0)
  assert.deepEqual(errors,[])
  console.log('Passed offline instructor page, acceleration, feedback and replay in browser',browser.version())
} finally {
  await stop()
  await browser.close()
}
