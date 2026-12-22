import assert from 'node:assert/strict'
import {replayBrowser} from './replay-browser.mjs'

export default async function practiceFindings(root,base) {
  const context=await root.context().browser().newContext({hasTouch:true})
  try {return await drive(await context.newPage(),base)}
  finally {await context.close()}
}

async function drive(page,base) {
  const {by,text,ready,click,language}=await replayBrowser(page)
  await page.addInitScript(()=>{
    const pad={index:0,id:'Feedback pad',mapping:'standard',connected:true,axes:[0,0,0,0],
      buttons:Array.from({length:17},()=>({pressed:false,value:0}))}
    window.pad=pad
    Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]})
  })
  const press=key=>page.evaluate(n=>{
    window.pad.buttons[n]={pressed:true,value:1}
    window.advance()
    window.advance()
    window.pad.buttons[n]={pressed:false,value:0}
    window.advance()
  },key)
  const focus=()=>page.evaluate(()=>document.activeElement.id)
  const mode=()=>by('drive-panel').getAttribute('data-mode')
  const row=by('rule-event-2')
  const selected=by('rule-events').locator('[aria-current=true]')
  const visible=async target=>assert.ok(await target.evaluate(node=>{
    const rect=node.getBoundingClientRect()
    return [rect.top+2,rect.bottom-2].every(y=>node.contains(document.elementFromPoint(rect.left+rect.width/2,y)))
  }),await target.textContent())

  await page.goto(base+'?seed=fixed')
  await ready()
  await by('exercise').selectOption('koivula-departure')
  await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
  const finish=async()=>{
    await page.keyboard.down('ArrowUp')
    await page.evaluate(()=>{for(let i=0;i<180 && document.getElementById('review').hidden;i++)window.advance(8)})
    await page.keyboard.up('ArrowUp')
    assert.equal(await mode(),'result')
  }
  await page.evaluate(()=>window.advance())
  await click('primary')
  await page.evaluate(()=>window.advance())
  await finish()

  let tick
  for(const [locale,width,hint] of [['fi',1280,'valitse palautteesta'],['sv',800,'välj i responsen'],['en',320,'select feedback']]){
    await page.setViewportSize({width,height:720})
    await language(locale)
    await page.evaluate(()=>window.advance())
    assert.ok((await text('gamepad-result')).includes(hint),await text('gamepad-result'))
    const title=await row.textContent()
    assert.equal(await row.getAttribute('title'),await text('review'))
    await press(12)
    assert.ok(await by('rule-events').locator('li:last-child button:last-child').evaluate(node=>node===document.activeElement))
    await press(1)
    assert.equal(await focus(),'title')
    for(let i=0;i<10 && await focus()!=='rule-event-2';i++) await press(13)
    assert.equal(await focus(),'rule-event-2')
    // A native dialog close is queued. Deliver it after the first pad
    // selection to check that the focused replay action survives.
    await by('settings').evaluate(node=>node.dispatchEvent(new Event('close')))
    assert.equal(await focus(),'rule-event-2','Closing settings lost the selected finding in '+locale)
    await visible(row)
    if(process.env.ROUTE_SCREENSHOTS) await page.screenshot({path:'output/pad-finding-'+locale+'.png'})
    if(locale==='en'){
      const box=await row.boundingBox()
      await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2)
    } else await press(0)
    assert.equal(await mode(),'replay',locale+' feedback activation, focus on '+await focus())
    await by('settings').evaluate(node=>node.dispatchEvent(new Event('close')))
    tick??=await by('timeline').inputValue()
    assert.ok(Number(tick)>0)
    assert.equal(await by('timeline').inputValue(),tick)
    assert.equal(await selected.textContent(),title)
    assert.equal(await text('moment-status'),title)
    await press(5)
    assert.ok(await by('feedback').isHidden())
    assert.equal(await text('moment-status'),'')
    assert.equal(await by('junction-checks').locator('[data-moment="lastShoulder"]').count(),1)
    await press(5)
    assert.equal(await by('timeline').inputValue(),tick)
    assert.equal(await selected.textContent(),title)
    assert.equal(await text('moment-status'),title)
    await press(3)
    await press(13)
    await press(13)
    assert.equal(await by('timeline').inputValue(),tick)
    assert.equal(await selected.textContent(),title)
    await press(1)
    assert.equal(await mode(),'result')
    assert.equal(await focus(),'rule-event-2')
    await visible(row)
    assert.equal(await selected.count(),0)
  }
  // An action scrolled under the road view must be revealed before it can fire.
  await press(13)
  const retry=by('rule-events').locator('[aria-describedby="rule-event-2"]')
  assert.ok(await retry.evaluate(node=>node===document.activeElement))
  await by('title').evaluate(node=>node.scrollIntoView({block:'center',behavior:'instant'}))
  await press(0)
  assert.equal(await mode(),'result')
  await visible(retry)
  await press(0)
  assert.equal(await mode(),'paused')
  assert.ok((await text('description')).includes((await row.textContent()).split(' · ')[1]),await text('description'))
  await press(0)
  await finish()
  await press(13)
  assert.equal(await focus(),'suggested-practice')
  const task=await by('suggested-practice').getAttribute('data-exercise')
  await press(0)
  assert.equal(await mode(),'ready')
  assert.equal(await by('exercise').inputValue(),task)
  return {languages:3,tick,returnFocus:true,touch:true,gamepadRetry:true,task}
}
