import assert from 'node:assert/strict'
import {existsSync,readFileSync,writeFileSync} from 'node:fs'
import {packageServer,prefix} from './package-server.ts'
import {chromium,firefox,webkit,type BrowserContext,type Page,type Response} from 'playwright'
import {readLocalPackage} from './package-local.ts'
import {playtestRound} from './playtest.ts'
import {playtestSheet} from './playtest-sheet.ts'
import {verifyExercises} from '../tests/browser-mvp.mjs'
import {measureStartup} from '../tests/browser-startup.mjs'
import {smokeOptions} from './smoke-options.mjs'

const [mode,...options]=process.argv.slice(2)
const mvp=mode==='--mvp'
const startup=mode==='--startup'
const release=mode==='--release' || mode===undefined
const guided=mode==='--path'
const rehearsal=mode==='--playtest'
const full=mode==='--full-exam'
const exam=mode==='--exam' || full || guided || rehearsal
const browserOption=options.find(option=>option.startsWith('--browser='))
const locale=options.find(option=>option.startsWith('--language='))
const language=locale?.slice('--language='.length) ?? 'fi'
if ((!release && !exam && !startup && !mvp) ||
    (browserOption && !startup && !release && !['--browser=chrome','--browser=edge'].includes(browserOption)) ||
    (locale && ((!exam && !mvp) || rehearsal)) ||
    (language!=='fi' && language!=='sv' && language!=='en') ||
    options.length!==Number(!!browserOption)+Number(!!locale))
  throw Error('Usage: npm run test:release or test:startup -- [--browser=chromium|chrome|edge|firefox|webkit], test:playtest -- [--browser=chrome|edge] or test:mvp, test:path, test:exam or test:full-exam -- [--browser=chrome|edge] [--language=fi|sv|en]')
const {engine,launch}=smokeOptions(browserOption ? [browserOption] : [],{fallbackToEdge:process.platform==='win32'})
const name=launch?.channel==='msedge' ? 'edge' : engine
const webkitWindows=engine==='webkit' && process.platform==='win32'
if(!existsSync('dist/game-cache.js')) throw Error('Missing build. Run npm run release:local first.')
const {path,files,checksum}=readLocalPackage('dist','output')
console.log(path,'·',Object.keys(files).length,'files · SHA-256',checksum)

const missing=new Set<string>()
const {server,listen,stop}=packageServer(files,missing)

const browser=await (engine==='firefox' ? firefox.launch() : engine==='webkit' ? webkit.launch() :
  chromium.launch(exam || mvp ? {...launch,args:['--enable-gpu']} : launch))
const errors:string[]=[]
try {
  if(rehearsal) await verifyPlaytest()
  else {
    const base=await listen()
    if(mvp) await verifyMvp(base,language)
    else if(startup) await verifyStartup(base)
    else if(guided) await verifyPath(base)
    else if(exam) await verifyExam(base,language)
    else await verifyRelease(base)
  }
  assert.deepEqual(errors,[])
  assert.deepEqual([...missing],[])
  if(rehearsal) console.log('Automated rehearsal passed. Learner responses and independent completion still require the five-person playtest.')
} finally {
  await stop()
  await browser.close()
}

async function verifyStartup(base:string) {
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

async function install(page:Page,base:string,language:'fi'|'sv'|'en') {
  await page.goto(base)
  await page.locator('#startup').waitFor({state:'hidden'})
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller)
  await page.locator('#open-settings').click()
  await page.locator('#settings-language').selectOption(language)
  await page.locator('#offline-panel summary').click()
  await page.locator('#offline-save').click()
  const ready={fi:'Peli on valmis',sv:'Spelet är klart att användas utan internet',en:'ready to play offline'}[language]
  await page.locator('#offline-status').filter({hasText:ready}).waitFor({timeout:120_000})
  assert.deepEqual([...missing],[])
  await stop()
  // Windows WebKit rejects offline navigation before dispatching to the
  // service worker. Keep the origin down and block all other HTTP origins.
  if(webkitWindows) {
    const origin=new URL(base).origin
    await page.context().route(url=>/^https?:$/.test(url.protocol) && url.origin!==origin,route=>route.abort())
    console.log('Windows WebKit: stopped origin, external requests blocked, requiring service worker navigation')
  } else await page.context().setOffline(true)
  console.log('Offline pack ready. Local server stopped.')
}

async function verifyMvp(base:string,language:'fi'|'sv'|'en') {
  const started=new Date().toISOString()
  const page=await browser.newPage({deviceScaleFactor:0.5})
  page.on('pageerror',error=>errors.push(error.message))
  await install(page,base,language)
  assert.equal(server.listening,false)
  page.setDefaultTimeout(10_000)
  const samples=await verifyExercises(page,base,language)
  assert.equal(new Set(samples.map(sample=>sample.id)).size,12)
  assert.deepEqual(errors,[])
  assert.deepEqual([...missing],[])
  const report={started,checksum,browser:name,version:browser.version(),prefix,language,samples}
  const file='output/mvp-'+language+'-'+name+'-'+checksum.slice(0,16)+'-'+started.replace(/[:.]/g,'-')+'.json'
  writeFileSync(file,JSON.stringify(report,null,2)+'\n')
  console.log(file)
}

async function verifyRelease(base:string) {
  const started=new Date().toISOString()
  console.log('Offline check from ZIP',name,browser.version())
  const page=await browser.newPage()
  page.on('pageerror',error=>errors.push(error.message))
  await install(page,base,'en')
  assert.equal(server.listening,false)
  const cachedPages:string[]=[]
  function checkPage(response:Response|null) {
    assert(response && response.ok(),'Offline navigation failed')
    if(webkitWindows) assert(response.fromServiceWorker(),'Expected a service worker response for '+response.url())
    if(response.fromServiceWorker()) cachedPages.push(response.url().slice(base.length))
  }
  checkPage(await page.goto(base+'opettaja.html?lang=en'))
  await page.locator('#report-help').waitFor()
  checkPage(await page.goto(base+'?local-zip'))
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
  const timeline=page.locator('#timeline')
  const ticks=Number(await timeline.getAttribute('max'))
  assert(ticks>0)
  await page.locator('#history-save-status').waitFor({state:'hidden'})
  checkPage(await page.reload())
  await page.locator('#open-history').click()
  await page.locator('#history-replay').click()
  await timeline.waitFor()
  assert.equal(Number(await timeline.getAttribute('max')),ticks)
  await timeline.press('Home')
  assert.equal(await timeline.inputValue(),'0')
  await page.locator('#play').click()
  await page.waitForFunction(()=>Number(document.querySelector<HTMLInputElement>('#timeline')?.value)>0)
  assert.deepEqual(errors,[])
  assert.deepEqual([...missing],[])
  const file='output/offline-'+name+'-'+checksum.slice(0,16)+'-'+started.replace(/[:.]/g,'-')+'.json'
  const report={started,checksum,browser:name,version:browser.version(),prefix,ticks,
    serverStopped:!server.listening,offlineEmulation:!webkitWindows,cachedPages}
  writeFileSync(file,JSON.stringify(report,null,2)+'\n')
  console.log('Passed offline instructor page, acceleration, feedback and saved replay after reload in',name,browser.version())
  console.log(file)
}

function fixture(name:string) {
  return new Function('return ('+readFileSync('tests/browser-'+name+'.js','utf8').trim()+')')()
}

async function verifyPlaytest() {
  const round=await playtestRound(files,0,missing)
  try {
    const page=await browser.newPage()
    page.on('pageerror',error=>errors.push(error.message))
    await page.setContent(playtestSheet(round.links,checksum,''))
    const urls=await page.locator('section:first-child a').evaluateAll(nodes=>nodes.map(node=>node.getAttribute('href')!))
    assert.deepEqual(urls,round.links.flatMap(learner=>[learner.junction,learner.path]))
    assert.equal(new Set(urls.map(url=>new URL(url).origin)).size,10)
    console.log('Facilitator rehearsal',await fixture('playtest')(page,urls[0],urls.slice(1)))
    console.log('The first drive was absent from the other nine histories and restored at its original link.')
    await page.close()
    await verifyPath(round.links[0].path)
  } finally { await round.stop() }
}

async function verifyPath(base:string) {
  const page=await browser.newPage()
  await page.goto(base+'?seed=fixed')
  console.log('Guided path in',language,name,browser.version())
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

async function verifyExam(base:string,language:'fi'|'sv'|'en') {
  // Keep the CLI fixture runnable on its own. Install the offline pack in
  // its isolated learner profile before the test takes over the frame clock.
  const run=fixture(full?'45-minute-exam':'full-exam')
  const controls=full ? (await (await import('./keyboard-exam.ts')).keyboardExam()).controls : undefined
  const started=new Date().toISOString()
  const page=await browser.newPage()
  page.on('pageerror',error=>errors.push(error.message))
  console.log(full?'Full driving exam in':'Short driving exam in',language,name,browser.version())
  async function check(offline:boolean) {
    await page.goto(base+(offline ? '?seed=fixed' : '?seed=fixed&recommendation'))
    const result=await run(page,{language,controls,prepare:async(context:BrowserContext)=>{
      context.on('page',learner=>learner.on('pageerror',error=>errors.push(error.message)))
      if(offline) {
        const installer=await context.newPage()
        await install(installer,base,language)
        assert.equal(await installer.evaluate(()=>navigator.onLine),false)
        await installer.close()
      }
    }})
    assert.equal(server.listening,!offline)
    console.log(offline ? 'Offline exams' : 'Practice recommendation',JSON.stringify(result))
    return result
  }
  const recommendation=full ? undefined : await check(false)
  const offline=await check(true)
  assert.deepEqual(errors,[])
  assert.deepEqual([...missing],[])
  const report={started,checksum,browser:name,version:browser.version(),prefix,language,recommendation,offline}
  const file='output/'+(full?'full-exam-':'exam-')+language+'-'+name+'-'+checksum.slice(0,16)+'-'+started.replace(/[:.]/g,'-')+'.json'
  writeFileSync(file,JSON.stringify(report,null,2)+'\n')
  console.log(file)
}
