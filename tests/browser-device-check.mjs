import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'

export default async function deviceCheck(page,base) {
  const by=id=>page.locator('#device-'+id)
  const requests=[]
  page.on('request',req=>requests.push(req.url()))
  await page.setViewportSize({width:1100,height:700})
  await page.addInitScript(()=>{
    localStorage.setItem('ajovuoro.briefing-language','en')
    localStorage.setItem('device-check-fixture','untouched')
    window.beforeCheck=JSON.stringify({...localStorage})
    const open=IDBFactory.prototype.open
    window.openedDatabases=[]
    IDBFactory.prototype.open=function(name,...args) {
      window.openedDatabases.push(name)
      return open.call(this,name,...args)
    }
  })
  await page.goto(base+'?benchmark=1')
  await by('start').waitFor()
  assert.equal(await by('start').textContent(),'Start test')
  await by('start').click()
  await page.locator('#mirror-right').waitFor({timeout:15000})
  await page.keyboard.press('Escape')
  await by('start').waitFor()
  assert.match(await by('result').textContent(),/interrupted/)
  assert.ok(await by('save').isHidden())
  await by('start').click()
  await page.locator('#mirror-right').waitFor()
  await page.setViewportSize({width:1250,height:740})
  await by('start').waitFor()
  assert.ok(await by('save').isHidden())
  await by('start').click()
  await page.locator('#mirror-right').waitFor()
  await by('info').waitFor({timeout:100000})
  assert.equal(await by('table').locator('tbody tr').count(),6,await by('result').innerText())
  const downloading=page.waitForEvent('download')
  await by('save').click()
  const file=await downloading
  const report=JSON.parse(await readFile(await file.path(),'utf8'))
  assert.match(file.suggestedFilename(),/^ajovuoro-.*\.json$/)
  assert.ok(report.browser && report.build)
  const windowsWebKit=await page.evaluate(()=>navigator.platform==='Win32' && navigator.vendor==='Apple Computer, Inc.')
  if(windowsWebKit) assert.match(report.browser,/^Windows WebKit\//)
  assert.equal(await by('system').innerText(),report.browser+' · '+report.samples[0].renderer)
  assert.equal(report.passed,!report.issues.length)
  assert.deepEqual(report.mirrorOrder,['mirror-left','mirror-center','mirror-right'])
  assert.deepEqual(report.samples.map(s=>s.exercise),['course-start-stop','koivula-school-zone','koivula-rural-tour'].flatMap(id=>[id,id]))
  for(const [index,sample] of report.samples.entries()) {
    assert.equal(sample.quality,index%2?'low':'standard')
    assert.deepEqual(sample.pixels,[1280,720])
    assert.equal(sample.seconds.length,5)
    assert.ok(sample.minimumKmh>0 && sample.metres>0 && sample.frames>0)
    assert.ok(sample.milliseconds>=5000 && sample.foreground && !sample.contextLost)
    assert.equal(sample.visibleMirrors,3)
    assert.equal(sample.mirrorUpdates.length,3)
    for(const n of sample.mirrorUpdates) assert.ok(n>0)
    assert.deepEqual(sample.mirrorSeconds.map(row=>row.length),[5,5,5])
    if(/swiftshader|llvmpipe/i.test(sample.renderer) || Math.min(...sample.seconds)<30) assert.ok(!report.passed)
    if(sample.exercise==='koivula-school-zone' && report.passed) assert.deepEqual(sample.schoolLimits,[40,30])
  }
  assert.ok(await page.evaluate(()=>JSON.stringify({...localStorage})===window.beforeCheck))
  assert.deepEqual(await page.evaluate(()=>window.openedDatabases),[])
  assert.ok(!requests.some(url=>url.includes('/api/') || url.includes('/assets/main-')))
  assert.ok(!JSON.stringify(report).includes('untouched'))
  return {browser:report.browser,passed:report.passed,issues:report.issues,
    slowest:report.samples.map(s=>Math.min(...s.seconds)),mirrors:report.samples.map(s=>s.mirrorUpdates)}
}
