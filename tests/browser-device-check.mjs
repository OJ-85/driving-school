import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'

export default async function deviceCheck(page,base) {
  return checkDeviceReport(page,base,'standard')
}

export async function checkDeviceReport(page,base,test) {
  const exam=test==='exam',count=exam?2:6,seconds=exam?20:5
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
  assert.ok(await page.locator('#device-choice input[value=standard]').isChecked())
  if(exam) await by('exam').check()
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
  assert.equal(await by('exam').isChecked(),exam)
  await by('start').click()
  await page.locator('#mirror-right').waitFor()
  await page.waitForFunction(count=>document.querySelector('#device-step').textContent.startsWith('1 / '+count),count)
  if(exam) assert.match(await by('step').textContent(),/Koivukatu · Standard mirrors/)
  await by('info').waitFor({timeout:100000})
  const rows=by('table').locator('tbody tr')
  assert.equal(await rows.count(),count,await by('result').innerText())
  assert.ok((await by('step').textContent()).startsWith(count+' / '+count))
  const downloading=page.waitForEvent('download')
  await by('save').click()
  const file=await downloading
  const report=JSON.parse(await readFile(await file.path(),'utf8'))
  assert.equal(report.test,test)
  assert.match(file.suggestedFilename(),/^ajovuoro-.*\.json$/)
  assert.ok(report.browser && report.build)
  const windowsWebKit=await page.evaluate(()=>navigator.platform==='Win32' && navigator.vendor==='Apple Computer, Inc.')
  if(windowsWebKit) assert.match(report.browser,/^Windows WebKit\//)
  assert.equal(await by('system').innerText(),report.browser+' · '+report.samples[0].renderer)
  assert.equal(report.passed,!report.issues.length)
  assert.equal(report.findings.length,report.issues.length)
  const status=await by('result').innerText()
  const failed=report.findings.filter(issue=>issue.code!=='gpu')
  if(failed.length) assert.ok(status.includes('missed the target'),status)
  if(report.findings.some(issue=>issue.code==='gpu')) assert.match(status,/integrated graphics/i)
  if(/swiftshader|llvmpipe/i.test(report.samples[0].renderer)) assert.match(status,/software rendering/i)
  await by('details').locator('summary').click()
  const first=report.samples.findIndex(sample=>failed.some(f=>f.exercise===sample.exercise && f.quality===sample.quality))
  assert.equal(await by('sample').inputValue(),String(Math.max(0,first)))
  assert.deepEqual(report.mirrorOrder,['mirror-left','mirror-center','mirror-right'])
  const exercises=exam?['koivula-exam-route']:['course-start-stop','koivula-school-zone','koivula-rural-tour']
  assert.deepEqual(report.samples.map(s=>s.exercise),exercises.flatMap(id=>[id,id]))
  if(exam && report.passed) assert.match(await by('result').textContent(),/Koivukatu met the target/)
  for(const [index,sample] of report.samples.entries()) {
    const outcome=await rows.nth(index).locator('td').first().innerText()
    const problems=failed.filter(f=>f.exercise===sample.exercise && f.quality===sample.quality)
    assert.equal(outcome==='In range',!problems.length)
    if(Math.min(...sample.seconds)<30) assert.match(outcome,/Below 30 fps/)
    if(problems.some(f=>f.code==='mirrors')) assert.match(outcome,/mirror/)
    if(sample.exam?.metOncoming===false) assert.match(outcome,/oncoming car/)
    await by('sample').selectOption(String(index))
    const actual=await by('details').locator('tbody tr').evaluateAll(rows=>rows.map(row=>
      [...row.cells].map(cell=>Number(cell.textContent))))
    assert.deepEqual(actual,sample.seconds.map((n,i)=>[i+1,n,...sample.mirrorSeconds.map(m=>m[i])]))
    assert.equal(sample.quality,index%2?'low':'standard')
    assert.deepEqual(sample.pixels,[1280,720])
    assert.equal(sample.seconds.length,seconds)
    assert.ok(sample.minimumKmh>0 && sample.metres>0 && sample.frames>0)
    assert.ok(sample.milliseconds>=seconds*1000 && sample.foreground && !sample.contextLost)
    assert.equal(sample.visibleMirrors,3)
    assert.equal(sample.mirrorUpdates.length,3)
    for(const n of sample.mirrorUpdates) assert.ok(n>0)
    assert.deepEqual(sample.mirrorSeconds.map(row=>row.length),[seconds,seconds,seconds])
    if(exam) {
      const {active,street,stage,from,to,metOncoming}=sample.exam
      assert.deepEqual([active,street,stage],[true,'Koivukatu','2/2'])
      assert.ok(from>=8 && from<10 && to-from===sample.metres)
      assert.ok((await rows.nth(index).innerText()).includes(street+' · '+from+'–'+to+' m'))
      assert.equal(typeof metOncoming,'boolean')
      if(report.passed) assert.ok(metOncoming)
      if(to<80 || !metOncoming) {
        assert.ok(!report.passed)
        assert.ok(report.issues.some(issue=>issue.includes(sample.quality+' · Incomplete Koivukatu')))
      }
    } else assert.equal(sample.exam,undefined)
    if(/swiftshader|llvmpipe/i.test(sample.renderer) || Math.min(...sample.seconds)<30) assert.ok(!report.passed)
    if(sample.exercise==='koivula-school-zone' && report.passed) assert.deepEqual(sample.schoolLimits,[40,30])
  }
  await by('details').locator('summary').click()
  assert.ok(await page.evaluate(()=>JSON.stringify({...localStorage})===window.beforeCheck))
  assert.deepEqual(await page.evaluate(()=>window.openedDatabases),[])
  assert.ok(!requests.some(url=>url.includes('/api/') || url.includes('/assets/main-')))
  assert.ok(!JSON.stringify(report).includes('untouched'))
  return {browser:report.browser,passed:report.passed,issues:report.issues,
    slowest:report.samples.map(s=>Math.min(...s.seconds)),mirrors:report.samples.map(s=>s.mirrorUpdates)}
}
