import assert from 'node:assert/strict'
import {clipClock} from './clip-clock.mjs'
import {checkContrast} from './accessibility.mjs'
import catalog from '../src/content/hazard-clips.json' with {type:'json'}

export default async function hazardPad(page,base) {
  page.setDefaultTimeout(7500)
  const advance=await clipClock(page)
  await page.addInitScript(()=>{
    const device=(index,id,mapping,connected)=>({index,id,mapping,connected,axes:[0,0,0,0],
      buttons:Array.from({length:17},()=>({pressed:false,value:0}))})
    window.pad=device(0,'Gamepad','standard',true)
    window.wheel=device(1,'Wheel','',false)
    Object.defineProperty(navigator,'getGamepads',{value:()=>[window.pad,window.wheel].map(d=>d.connected?d:null)})
    const axis=(channel,end=1)=>({device:'Wheel',kind:'axis',rest:0,channel,end})
    localStorage.setItem('ajovuoro.wheel-calibration',JSON.stringify({version:1,
      left:axis(0,-1),right:1,gas:axis(1),brake:axis(2),buttons:{spotHazard:2,pause:4,drive:0}}))
    window.button=(n,down,wheel=false)=>{
      const device=wheel?window.wheel:window.pad
      device.buttons[n]={pressed:down,value:Number(down)}
      window.stepClip(1)
    }
  })
  const press=(n,wheel=false)=>page.evaluate(([n,wheel])=>{
    window.button(n,true,wheel)
    window.button(n,false,wheel)
  },[n,wheel])
  const by=id=>page.locator('#'+id)
  const clip=id=>by('clip-'+id)
  const click=id=>by(id).evaluate(node=>node.click())
  const focus=()=>page.evaluate(()=>document.activeElement.id)
  const tick=async()=>Number(await clip('seek').inputValue())
  const readable=async id=>{
    const result=await clip(id).evaluate(el=>{
      const box=el.getBoundingClientRect()
      return {visible:[box.top+2,box.bottom-2].every(y=>el.contains(document.elementFromPoint(box.x+box.width/2,y))),
        top:box.top,bottom:box.bottom,cockpit:document.getElementById('viewport').getBoundingClientRect().bottom}
    })
    if(!result.visible && process.env.ROUTE_SCREENSHOTS)await page.screenshot({timeout:30000,path:'output/clip-pad-failure.png'})
    assert.ok(result.visible,id+' obscured by the sticky cockpit or outside the screen '+JSON.stringify(result))
  }
  const scroll=async ticks=>page.evaluate(ticks=>{
    const before=scrollY
    window.pad.axes[1]=Math.sign(ticks)
    window.stepClip(Math.abs(ticks))
    window.pad.axes[1]=0
    return scrollY-before
  },ticks)
  const ready=()=>page.waitForFunction(()=>!document.getElementById('clip-start').disabled,null,{polling:25})
  const target=catalog.find(c=>c.id==='metsatie-1')
  const onset=target.onset-target.start, deadline=target.deadline-target.start
  await page.setViewportSize({width:320,height:780})
  await page.goto(base+'?seed=fixed')
  await page.waitForFunction(()=>!document.documentElement.dataset.startup,null,{polling:25})
  await advance(2)
  const exercise=await by('exercise').inputValue()
  // Enter through the same controller picker as a driving exercise.
  for(let i=0;i<24 && await focus()!=='open-clips';i++){
    if(await focus()==='tools-summary' && !await by('tools-menu').evaluate(node=>node.open))await press(2)
    await press(13)
  }
  assert.equal(await focus(),'open-clips')
  await press(2)
  await ready()
  assert.equal(await focus(),'clip-select')
  for(const [lang,prompt,frame,result] of [
    ['fi','Valitse klippi',onset-1,'Havainto ennen vaaran kehittymistä'],
    ['sv','Välj klipp',deadline+1,'Du upptäckte faran för sent'],
    ['en','Choose clip',deadline,'You spotted the hazard in time'],
  ]){
    if(lang!=='fi'){
      await click('open-settings')
      await by('settings-language').selectOption(lang)
      await page.locator('#settings form[method=dialog] button').evaluate(n=>n.click())
      await press(2)
      await ready()
    }
    assert.ok((await clip('pad').textContent()).includes(prompt))
    assert.equal(await clip('pad-mark').innerText(),'↓')
    await checkContrast(clip('pad'),true)
    if(lang==='fi'){
      await press(15)
      await press(15)
    }
    await ready()
    assert.equal(await clip('select').inputValue(),target.id)
    await readable('select')
    await readable('instructions')
    assert.ok(await scroll(8)>50)
    await readable('pad')
    if(process.env.ROUTE_SCREENSHOTS){
      await page.screenshot({timeout:30000,path:'output/clip-pad-'+lang+'.png'})
    }
    await press(0)
    assert.equal(await focus(),'clip-react')
    await readable('react')
    await readable('pause')
    assert.match(await clip('react').textContent(),/↓ \/ F/)
    await advance(12)
    await press(9)
    assert.ok(await clip('react').isDisabled())
    await advance(25)
    await press(13)
    await press(9)
    assert.ok(await clip('react').isEnabled())
    await advance(frame-14)
    await press(13)
    await press(13)
    await advance(500)
    assert.equal(await clip('result').innerText(),result)
    assert.equal(await focus(),'clip-result')
    await readable('result')
    await readable('pad-feedback')
    assert.ok(await scroll(20)>150)
    await readable('timing')
    assert.ok(await scroll(-20)<-150)
    assert.ok(await clip('pad-feedback').isVisible())
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    await press(13)
    assert.equal(await tick(),frame)
    await readable('seek')
    await press(4)
    assert.equal(await tick(),onset)
    await press(14)
    assert.equal(await tick(),onset-1)
    await press(5)
    assert.equal(await tick(),deadline)
    await press(15)
    assert.equal(await tick(),deadline+1)
    await press(2)
    await advance(12)
    await press(2)
    const paused=await tick()
    await advance(24)
    assert.equal(await tick(),paused)
    await press(2)
    await advance(20)
    assert.ok((await tick())>paused)
    await press(12)
    assert.equal(await focus(),'clip-result')
    if(lang!=='en'){
      await press(1)
      assert.equal(await focus(),'open-clips')
      assert.equal(await by('exercise').inputValue(),exercise)
    }
  }
  assert.match(await clip('progress').textContent(),/1\//)
  await press(0)
  await advance(6)
  await page.evaluate(()=>{window.pad.connected=false;window.stepClip(4)})
  assert.ok(await clip('react').isDisabled())
  assert.ok(await clip('pad').isHidden())
  assert.ok(await clip('pad-mark').isHidden())
  // Reconnect with the mark button held. It must not count as a response.
  await page.evaluate(()=>{window.pad.connected=true;window.button(13,true)})
  await page.keyboard.press('Escape')
  await advance(500)
  assert.equal(await clip('result').innerText(),'No response recorded')
  assert.ok(await clip('response').isHidden())
  await page.evaluate(()=>window.button(13,false))
  await press(2)
  await advance(12)
  await page.evaluate(()=>{window.pad.connected=false;window.wheel.connected=true;window.stepClip(2)})
  const stopped=await tick()
  await advance(15)
  assert.equal(await tick(),stopped)
  await click('clip-start')
  await advance(7)
  assert.match(await clip('react').textContent(),/Button 3 \/ F/)
  assert.match(await clip('pause').textContent(),/Button 5/)
  await press(4,true)
  await advance(35)
  await press(0,true)
  assert.ok(await clip('react').isDisabled())
  await press(4,true)
  await advance(onset-8)
  await press(2,true)
  await advance(500)
  assert.equal(await clip('result').innerText(),'You spotted the hazard in time')
  await click('clip-response')
  assert.equal(await tick(),onset)
  await page.evaluate(()=>{window.wheel.connected=false;window.pad.connected=true;window.stepClip(2)})
  await press(3)
  await ready()
  assert.notEqual(await clip('select').inputValue(),target.id)
  await press(1)
  assert.equal(await focus(),'open-clips')
  assert.equal(await by('exercise').inputValue(),exercise)
  return {languages:3,onset,deadline,disconnect:true,heldIgnored:true,wheel:true}
}
