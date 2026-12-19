import assert from 'node:assert/strict'
import {once} from 'node:events'
import {existsSync,readFileSync,writeFileSync} from 'node:fs'
import {createServer} from 'node:http'
import {extname} from 'node:path'
import {chromium,firefox,webkit,type BrowserContext,type Page} from 'playwright'
import {readLocalPackage} from './package-local.ts'
import {measureStartup} from '../tests/browser-startup.mjs'

const types:Record<string,string>={
  '.webmanifest':'application/manifest+json','.js':'text/javascript','.css':'text/css',
  '.html':'text/html','.wasm':'application/wasm','.png':'image/png','.svg':'image/svg+xml',
  '.json':'application/json','.mp3':'audio/mpeg','.webp':'image/webp',
}
const prefix='/driving-school/'
const [mode,...options]=process.argv.slice(2)
const startup=mode==='--startup'
const guided=mode==='--path'
const rehearsal=mode==='--playtest'
const exam=mode==='--exam' || guided || rehearsal
const browserOption=options.find(option=>option.startsWith('--browser='))
const locale=options.find(option=>option.startsWith('--language='))
const language=locale?.slice('--language='.length) ?? 'fi'
const browsers=startup ? ['--browser=chrome','--browser=edge','--browser=firefox','--browser=webkit'] : ['--browser=chrome','--browser=edge']
if ((mode!==undefined && !exam && !startup) ||
    (browserOption && !browsers.includes(browserOption)) ||
    (locale && (!guided || !['fi','sv','en'].includes(language))) ||
    options.length!==Number(!!browserOption)+Number(!!locale))
  throw Error('Usage: npm run test:release, test:startup -- [--browser=chrome|edge|firefox|webkit], test:exam or test:playtest -- [--browser=chrome|edge] or test:path -- [--browser=chrome|edge] [--language=fi|sv|en]')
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

const executablePath=browserOption ? undefined : process.env.PLAYWRIGHT_CHROMIUM
const channel=browserOption==='--browser=chrome' ? 'chrome' : browserOption==='--browser=edge' ||
  (!executablePath && process.platform==='win32') ? 'msedge' : undefined
const browser=await (browserOption==='--browser=firefox' ? firefox.launch() :
  browserOption==='--browser=webkit' ? webkit.launch() : chromium.launch({
  executablePath,channel,
  args:exam ? ['--enable-gpu'] : ['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'],
}))
const errors:string[]=[]
try {
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const address=server.address()
  assert(address && typeof address!=='string')
  const base='http://127.0.0.1:'+address.port+prefix
  if(startup) await verifyStartup(base)
  else if(rehearsal || guided) {
    if(rehearsal) {
      const page=await browser.newPage()
      await page.goto(base)
      console.log('Facilitator rehearsal',await fixture('playtest')(page))
      await page.close()
    }
    await verifyPath(base)
  }
  else if(exam) await verifyExam(base)
  else await verifyRelease(base)
  assert.deepEqual(errors,[])
  assert.deepEqual([...missing],[])
  if(rehearsal) console.log('Automated rehearsal passed. Learner responses and independent completion still require the five-person playtest.')
} finally {
  await stop()
  await browser.close()
}

async function verifyStartup(base:string) {
  const name=browserOption?.slice('--browser='.length) ?? channel ?? 'chromium'
  const started=new Date().toISOString()
  const samples=[]
  console.log('Cold start from ZIP',name,browser.version(),'20 Mbit/s, 40 ms per response')
  for(const lang of ['fi','sv','en'] as const) {
    const sample={language:lang,...await measureStartup(browser,base,lang)}
    assert.deepEqual([...missing],[])
    samples.push(sample)
    console.log(JSON.stringify(sample))
  }
  const report={started,checksum,browser:name,version:browser.version(),prefix,samples}
  const file='output/startup-'+name+'-'+checksum.slice(0,16)+'-'+started.replace(/[:.]/g,'-')+'.json'
  writeFileSync(file,JSON.stringify(report,null,2)+'\n')
  console.log(file)
}

async function install(page:Page,base:string,language:'fi'|'en') {
  await page.goto(base)
  await page.locator('#startup').waitFor({state:'hidden'})
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller)
  await page.locator('#open-settings').click()
  await page.locator('#settings-language').selectOption(language)
  await page.locator('#offline-panel summary').click()
  await page.locator('#offline-save').click()
  const ready=language==='fi' ? 'Peli on valmis' : 'ready to play offline'
  await page.locator('#offline-status').filter({hasText:ready}).waitFor({timeout:120_000})
  assert.deepEqual([...missing],[])
  await stop()
  await page.context().setOffline(true)
  console.log('Offline pack ready. Local server stopped.')
}

async function verifyRelease(base:string) {
  const page=await browser.newPage()
  page.on('pageerror',error=>errors.push(error.message))
  await install(page,base,'en')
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
  console.log('Passed offline instructor page, acceleration, feedback and replay in browser',browser.version())
}

function fixture(name:string) {
  return new Function('return ('+readFileSync('tests/browser-'+name+'.js','utf8').trim()+')')()
}

async function verifyPath(base:string) {
  const page=await browser.newPage()
  await page.goto(base+'?seed=fixed')
  console.log('Guided path in',language,channel ?? 'Chromium',browser.version())
  // Use one fresh profile, with the same landing page as a first-time learner.
  // The exam fixture owns that profile and installs its clock after lesson 4.
  const result=await fixture('full-exam')(page,{
    language,
    prepare:async(context:BrowserContext)=>{
      context.on('page',learner=>learner.on('pageerror',error=>errors.push(error.message)))
      await context.addInitScript(()=>Object.defineProperty(navigator,'webdriver',{value:false}))
      console.log('Practice course',await fixture('handling-lessons')(page,{profile:context,language}))
    },
    completeLessons:async(learner:Page)=>{
      console.log('Residential lessons',await fixture('residential-lessons')(page,{returningLearner:learner,language}))
    },
  })
  console.log('Short exam',result)
}

async function verifyExam(base:string) {
  // Keep the CLI fixture runnable on its own. Install the offline pack in
  // its isolated learner profile before the test takes over the frame clock.
  const run=fixture('full-exam')
  const page=await browser.newPage()
  console.log('Short driving exam in',channel ?? 'Chromium',browser.version())
  for(const offline of [false,true]) {
    await page.goto(base+(offline ? '?seed=fixed' : '?seed=fixed&recommendation'))
    const result=await run(page,{prepare:async(context:BrowserContext)=>{
      context.on('page',learner=>learner.on('pageerror',error=>errors.push(error.message)))
      if(offline) {
        const installer=await context.newPage()
        await install(installer,base,'fi')
        await installer.close()
      }
    }})
    assert.equal(server.listening,!offline)
    console.log(offline ? 'Offline exams' : 'Practice recommendation',JSON.stringify(result))
  }
}
