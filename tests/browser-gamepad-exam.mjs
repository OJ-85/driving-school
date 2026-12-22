import assert from 'node:assert/strict'
import {replayBrowser} from './replay-browser.mjs'

// A real two-stage attempt with several findings. Only the controller, random
// exam selection and animation clock are simulated.
export default async function gamepadExam(page,base) {
  const {by,text,ready,click,language,reload}=await replayBrowser(page)
  await page.addInitScript(()=>{
    const draw=crypto.getRandomValues.bind(crypto)
    crypto.getRandomValues=a=>a instanceof Uint32Array && a.length===1 ? a.fill(0) : draw(a)
    const pad={index:0,id:'Exam controller',mapping:'standard',connected:true,axes:[0,0,0,0],
      buttons:Array.from({length:17},()=>({pressed:false,value:0}))}
    window.pad=pad
    Object.defineProperty(navigator,'getGamepads',{value:()=>[pad.connected ? pad : null]})
  })
  const press=(...keys)=>page.evaluate(keys=>{
    for(const n of keys) window.pad.buttons[n]={pressed:true,value:1}
    window.advance()
    window.advance()
    for(const n of keys) window.pad.buttons[n]={pressed:false,value:0}
    window.advance()
  },keys)
  const focus=()=>page.evaluate(()=>document.activeElement.id)
  async function selectReportButton(id) {
    await press(1)
    const buttons=await page.locator('#exam-report button:visible').evaluateAll(nodes=>nodes.map(node=>node.id))
    assert.ok(buttons.includes(id),buttons.join(','))
    for (const button of buttons) {
      await press(13)
      assert.equal(await focus(),button,'Report navigation must follow the visible buttons in order')
      if(button===id) break
    }
    await visible(by(id))
  }
  const mode=()=>by('drive-panel').getAttribute('data-mode')
  const rating=i=>'self-assessment-rating-'+i
  const values=()=>page.locator('#self-assessment select').evaluateAll(nodes=>nodes.map(node=>node.value))
  const visible=async target=>assert.ok(await target.evaluate(node=>{
    const rect=node.getBoundingClientRect()
    return [rect.top+2,rect.bottom-2].every(y=>node.contains(document.elementFromPoint(rect.left+rect.width/2,y)))
  }),await target.textContent())
  const start=async()=>{
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await press(0)
    assert.equal(await mode(),'drive')
  }
  await page.setViewportSize({width:1120,height:720})
  await page.goto(base)
  await ready()
  await press()
  await press(4)
  assert.equal(await by('exam-mode').getAttribute('aria-pressed'),'true')
  await start()
  await press(5)
  await press(4,2)
  await press(0)
  assert.equal(await mode(),'ready')
  await start()
  await page.evaluate(()=>{
    window.pad.buttons[7]={pressed:true,value:1}
    for(let i=0;i<200 && document.getElementById('self-assessment').hidden;i++)window.advance(8)
    window.pad.buttons[7]={pressed:false,value:0}
    window.advance()
  })
  assert.equal(await mode(),'self-assessment')
  assert.match(await text('gamepad-exam'),/vaihda arviota/)
  await visible(by('gamepad-exam'))
  await press(0)
  await press(0)
  assert.equal(await focus(),rating(0))
  await press(15,13)
  await press(15,0)
  assert.deepEqual(await values(),['','','',''])
  await press(15)
  await press(15)
  await press(0)
  await press(14)
  assert.deepEqual(await values(),['2','unsure','',''])
  await press(1)
  assert.equal(await focus(),rating(0))
  await press(12)
  assert.equal(await focus(),rating(0))
  await by('open-settings').focus()
  await click('open-settings')
  await press(15)
  await by('settings-language').selectOption('sv')
  await page.locator('#settings form[method=dialog] button').evaluate(node=>node.click())
  assert.match(await text('gamepad-exam'),/ändra bedömning/)
  assert.deepEqual(await values(),['2','unsure','',''])
  await page.setViewportSize({width:320,height:680})
  await press(0)
  assert.equal(await focus(),rating(2))
  await press(13)
  await press(14)
  await press(14)
  if(process.env.ROUTE_SCREENSHOTS) await page.screenshot({path:'output/gamepad-ratings.png'})
  await press(0)
  await visible(by('self-assessment').locator('button'))
  await press(0)
  assert.equal(await focus(),rating(2))
  assert.ok(await by('exam-report').isHidden())
  await press(15)
  await page.evaluate(()=>{window.pad.connected=false;window.advance()})
  assert.ok(await by('gamepad-exam').isHidden())
  await page.evaluate(()=>{
    window.pad.connected=true
    window.pad.buttons[15].pressed=true
    window.advance()
    window.pad.buttons[15].pressed=false
    window.advance()
  })
  assert.deepEqual(await values(),['2','unsure','1','5'])
  await by('open-settings').focus()
  await language('en')
  assert.match(await text('gamepad-exam'),/change rating/)
  await press(0)
  await visible(by('self-assessment').locator('button'))
  await press(0)
  assert.equal(await mode(),'result')
  const expected=['2','Unable to assess','1','5']
  const own=id=>by(id).locator('tr td:first-of-type').allTextContents()
  assert.deepEqual(await own('exam-grades'),expected)
  assert.match(await text('gamepad-exam'),/first replay/)
  await visible(by('gamepad-exam'))
  assert.equal(await page.locator('#exam-runs > li').count(),2)
  if(process.env.ROUTE_SCREENSHOTS) await page.screenshot({path:'output/gamepad-report.png'})
  const top=()=>by('exam-report').evaluate(node=>node.getBoundingClientRect().top)
  const original=await top()
  await press(15)
  assert.ok(await top()<original)
  await press(14)
  await press(1)
  await visible(by('gamepad-exam'))
  await press(2)
  assert.equal(await mode(),'replay')
  assert.ok(await by('gamepad-exam').isHidden())
  await press(1)
  assert.equal(await focus(),'exam-run-0')
  await visible(by('exam-run-0'))
  await selectReportButton('exam-evidence-replay-1')
  await press(0)
  assert.equal(await mode(),'replay')
  const tick=Number(await by('timeline').inputValue())
  assert.ok(tick>0)
  await press(0)
  assert.equal(await focus(),'exam-evidence-replay-1')
  await visible(by('exam-evidence-replay-1'))
  await page.setViewportSize({width:1120,height:720})
  await press(1)
  await press(12)
  assert.equal(await focus(),'primary')
  await press(12)
  await visible(page.locator('#exam-practice-packs button:focus'))
  await selectReportButton('exam-evidence-practice-2')
  await press(0)
  assert.equal(await by('exercise').inputValue(),'koivula-school-zone')
  assert.ok(await by('gamepad-exam').isHidden())
  await reload()
  await click('open-history')
  await by('history-exam-grades').waitFor()
  assert.deepEqual(await own('history-exam-grades'),expected)
  return {stages:2,ratings:expected,tick,practice:'koivula-school-zone',saved:true}
}
