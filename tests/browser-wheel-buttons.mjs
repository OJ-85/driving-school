import assert from 'node:assert/strict'
import {checkContrast} from './accessibility.mjs'

export default async function wheelButtons(page,base) {
  page.setDefaultTimeout(10500)
  await page.setViewportSize({width:320,height:680})
  await page.addInitScript(()=>{
    const key='ajovuoro.wheel-calibration'
    const device='Example wheel'
    if(!sessionStorage.getItem('prepared')) {
      // Existing profiles have no button assignments. Button 1 is the brake.
      localStorage.setItem(key,JSON.stringify({version:1,
        left:{device,kind:'axis',channel:0,rest:0,end:-1},right:1,
        gas:{device,kind:'axis',channel:1,rest:1,end:-1},
        brake:{device,kind:'button',channel:0,rest:0,end:1}}))
      sessionStorage.setItem('prepared','1')
    }
    const index=sessionStorage.getItem('reload') ? 2 : 0
    const buttons=Array.from({length:9},()=>({pressed:false,value:0}))
    window.rig={index,id:device,mapping:'',connected:true,axes:[0,1],buttons}
    Object.defineProperty(navigator,'getGamepads',{value:()=>Array.from({length:3},(_,n)=>n===index ? window.rig : null)})
  })
  const by=id=>page.locator('#'+id)
  const buttons=async (...down)=>page.evaluate(async indices=>{
    window.rig.buttons.forEach((b,n)=>{b.pressed=indices.includes(n);b.value=Number(b.pressed)})
    for(let i=0;i<3;i++)await new Promise(requestAnimationFrame)
  },down)
  const open=async()=>{
    await by('open-settings').click()
    if(!await by('wheel-panel').evaluate(node=>node.open)) await by('wheel-panel summary').click()
    await by('wheel-action').waitFor()
  }
  const action=by('wheel-action'),assign=by('wheel-assign'),status=by('wheel-button-status')
  const rows=by('wheel-assignments').locator('li')
  const arm=async key=>{
    await action.selectOption(key)
    await assign.press('Enter')
    await buttons()
    assert.ok(await action.isDisabled())
  }
  const set=async (key,index)=>{
    await arm(key)
    await buttons(index)
    assert.ok(await action.isEnabled())
    assert.equal(await by('wheel-assignments').locator('.pressed').count(),1)
    await buttons()
  }
  await page.goto(base)
  await open()
  assert.equal(await rows.count(),0)
  await buttons(1)
  await assign.press('Enter')
  await buttons(1)
  assert.ok(await action.isDisabled(),'An already held button must be released')
  await buttons()
  await buttons(0)
  assert.match(await status.textContent(),/polkimena/)
  await buttons()
  await buttons(1,2)
  assert.equal(await rows.count(),0)
  await buttons()
  await buttons(1)
  await buttons()
  await arm('drive')
  await buttons(1)
  assert.match(await status.textContent(),/Vasen vilkku/)
  assert.equal(await rows.count(),1)
  await set('drive',2)
  await set('mirror-left',3)
  await set('horn',4)
  await set('pause',5)
  await set('shoulder-right',6)
  await set('signalRight',7)
  await by('wheel-clear').press('Enter')
  assert.ok(await assign.evaluate(node=>node===document.activeElement))
  await arm('neutral')
  await assign.press('Enter')
  await buttons(7)
  assert.equal(await rows.count(),6)
  await buttons()
  for(const [locale,heading,left] of [['fi','Ratin painikkeet','Vasen vilkku'],['sv','Knappar på ratten','Vänster blinkers'],['en','Wheel buttons','Left indicator']]){
    await by('settings-language').selectOption(locale)
    assert.equal(await by('wheel-buttons-title').textContent(),heading)
    assert.ok((await rows.first().textContent()).includes(left))
    assert.ok(await by('settings').evaluate(node=>node.scrollWidth<=node.clientWidth+1))
    await checkContrast(rows.first().locator('strong'),true)
    await checkContrast(assign,true)
    if(process.env.ROUTE_SCREENSHOTS){
      await by('wheel-buttons').evaluate(node=>node.scrollIntoView({block:'start'}))
      await page.screenshot({path:'output/wheel-buttons-'+locale+'.png'})
    }
  }
  await page.evaluate(()=>sessionStorage.setItem('reload','1'))
  await page.reload()
  await open()
  assert.equal(await rows.count(),6)
  assert.deepEqual(await rows.locator('strong').allTextContents(),[2,3,4,5,6,7].map(n=>'Button '+n))
  await page.locator('#settings form[method=dialog] button').click()
  await page.setViewportSize({width:1280,height:900})
  await by('exercise').selectOption('course-start-stop')
  await by('primary').click()
  await by('gear').waitFor()
  await buttons(0,2)
  await by('gear').filter({hasText:'D'}).waitFor()
  await buttons(0,1,3,4)
  await by('gaze').filter({hasText:'Left side mirror'}).waitFor()
  await buttons(0,1,3,6)
  await buttons(0,1,3)
  await buttons(0,5)
  await by('primary').filter({hasText:'Resume driving'}).waitFor()
  await buttons(0)
  await buttons(0,5)
  await by('primary').filter({hasText:'Pause'}).waitFor()
  await buttons(0)
  await page.evaluate(()=>{window.rig.connected=false})
  await by('primary').filter({hasText:'Resume driving'}).waitFor()
  await by('open-issue').click()
  await by('issue-description').fill('Wheel input verification')
  const download=page.waitForEvent('download')
  await by('download-issue').click()
  const stream=await (await download).createReadStream()
  let content=''
  stream.setEncoding('utf8')
  for await(const chunk of stream)content+=chunk
  const inputs=JSON.parse(content).replay.runs.map(run=>run.input)
  assert.ok(inputs.some(i=>i.selectGear==='D' && i.brake===1))
  assert.equal(inputs.filter(i=>i.signal==='left').length,1)
  assert.ok(inputs.some(i=>i.check==='mirror-left' && i.horn))
  assert.ok(inputs.some(i=>i.check==='shoulder-right' && !i.horn))
  assert.ok(!content.includes('Example wheel'))
  // With only two pedals, a separate pair of buttons operates the clutch.
  await page.reload()
  await open()
  await set('clutchDown',7)
  await set('clutchLift',8)
  await page.locator('#settings form[method=dialog] button').click()
  await by('exercise').selectOption('course-manual-launch')
  await by('primary').click()
  await by('clutch-pedal').waitFor()
  await buttons(7)
  await buttons(7,2)
  await by('gear').filter({hasText:'1'}).waitFor()
  assert.equal(await by('clutch-pedal').inputValue(),'100')
  await buttons(8)
  await page.waitForFunction(()=>Number(document.getElementById('clutch-pedal').value)<100)
  await buttons(7)
  assert.equal(await by('clutch-pedal').inputValue(),'100')
  return {assignments:8,locales:3,pedalConflict:true,reindexed:true,recorded:true,manual:true}
}
