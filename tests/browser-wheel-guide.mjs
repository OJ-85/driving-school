import assert from 'node:assert/strict'
import {replayBrowser} from './replay-browser.mjs'
import {checkContrast} from './accessibility.mjs'

export default async function wheelGuide(page,base) {
  page.setDefaultTimeout(7500)
  const {by,text,ready,click,language,reload,savedReplay}=await replayBrowser(page)
  await page.addInitScript(()=>{
    const wheel={index:0,id:'Wheel',mapping:'',connected:true,axes:[0,0,0],
      buttons:Array.from({length:11},()=>({pressed:false,value:0}))}
    const clutch={index:1,id:'Clutch',mapping:'',connected:true,axes:[0],buttons:[]}
    window.wheel=wheel
    window.clutch=clutch
    Object.defineProperty(navigator,'getGamepads',{value:()=>[wheel.connected?wheel:null,clutch.connected?clutch:null]})
    const axis=(channel,end=1,device=wheel.id)=>({device,kind:'axis',rest:0,channel,end})
    localStorage.setItem('ajovuoro.wheel-calibration',JSON.stringify({version:1,
      left:axis(0,-1),right:1,gas:axis(1),brake:axis(2),clutch:axis(0,1,clutch.id),
      buttons:{drive:0,neutral:1,clutchDown:2,clutchLift:3,second:4,third:5,restart:6,'mirror-left':7,'shoulder-right':8,pause:9,frontFog:10}}))
  })
  await page.setViewportSize({width:320,height:780})
  await page.goto(base+'?seed=fixed')
  await ready()
  await click('open-settings')
  await by('keyboard-panel summary').evaluate(n=>{if(!n.parentElement.open)n.click()})
  await by('binding-drive').selectOption('KeyN')
  await by('binding-clutchDown').selectOption('KeyO')
  await page.locator('#settings form[method=dialog] button').evaluate(n=>n.click())
  const help=by('wheel-guide'), action=by('road-caption .drive-action')
  const advance=()=>page.evaluate(()=>window.advance(3))
  const start=async id=>{
    await by('exercise').selectOption(id)
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await click('primary')
    await advance()
    await advance()
  }
  for(const [lang,pedal,button] of [['fi','Kytkinpoljin','Painike'],['sv','Kopplingspedal','Knapp'],['en','Clutch pedal','Button']]){
    await language(lang)
    await advance()
    await help.waitFor()
    if(!await help.evaluate(node=>node.open)) await help.locator('summary').press('Enter')
    assert.ok((await help.textContent()).includes(pedal))
    assert.equal(await help.locator('dd').filter({hasText:pedal+' / '+button+' 3 · O'}).count(),1)
    assert.equal(await help.locator('dd').filter({hasText:button+' 1 · N'}).count(),1)
    assert.ok(await help.evaluate(el=>el.scrollWidth<=el.clientWidth))
    await checkContrast(help.locator('dd').first(),true)
    if(process.env.ROUTE_SCREENSHOTS){
      await help.evaluate(node=>node.scrollIntoView({block:'start'}))
      await page.screenshot({path:'output/wheel-guide-'+lang+'.png'})
    }
    await start('course-manual-launch')
    assert.ok((await action.textContent()).includes(pedal),await text('description'))
    await page.evaluate(()=>{window.clutch.connected=false;window.advance(3)})
    assert.ok((await action.textContent()).includes(button+' 3'),await text('description'))
    assert.ok(!(await help.textContent()).includes(pedal))
    await page.evaluate(()=>{window.wheel.connected=false;window.advance(3)})
    assert.equal(await by('drive-panel').getAttribute('data-mode'),'paused')
    assert.ok(await help.isHidden())
    await click('primary')
    await advance()
    assert.ok((await action.textContent()).includes('(O)'),await text('description'))
    await reload()
  }

  await page.setViewportSize({width:390,height:844})
  await advance()
  await by('exercise').selectOption('koivula-pedestrian-fog')
  assert.match(await text('control-note'),/\(Button 11\).*\(J\)/)
  // A reconnected device may expose fewer channels than the saved profile.
  await page.evaluate(()=>{window.wheel.buttons.pop();window.advance()})
  assert.match(await text('control-note'),/\(G\).*\(J\)/)
  await start('koivula-departure')
  // Departure starts in Drive. One mirror is keyboard-only and the other is mapped.
  assert.match(await text('description'),/\(2\).*\(Button 8\)/)
  await page.evaluate(()=>{
    window.wheel.buttons[7].pressed=true
    for(let i=0;i<5;i++)window.advance(6)
  })
  assert.match(await text('description'),/\(Q\)/)
  await reload()
  await advance()
  await start('course-manual-gear-changes')
  // Only react to the visible instructions. The pedal remains wherever the driver left it.
  const seen=await page.evaluate(()=>{
    const el=id=>document.getElementById(id)
    const control=el('road-caption').querySelector('.drive-action')
    const held=[],seen=[]
    for(let i=0;i<450 && el('review').hidden;i++){
      const cue=control.textContent,box=control.getBoundingClientRect()
      if(!cue || !box.height || box.left<0 || box.right>innerWidth || box.bottom>innerHeight || !el('description').textContent.startsWith(cue))
        throw Error('Clipped wheel cue '+cue)
      if(seen.at(-1)!==cue)seen.push(cue)
      held.push(cue)
      const delayed=held.length>2 ? held.shift() : ''
      window.wheel.buttons.forEach((b,i)=>{b.pressed=delayed.includes('(Button '+(i+1)+')');b.value=Number(b.pressed)})
      window.wheel.axes[1]=Number(delayed.includes('(Accelerator pedal)'))
      window.wheel.axes[2]=Number(delayed.includes('(Brake pedal)'))
      if(delayed.includes('Clutch down'))window.clutch.axes[0]=1
      if(delayed.includes('Raise the clutch slowly'))window.clutch.axes[0]=Math.max(.45,window.clutch.axes[0]-.1)
      if(delayed.includes('Lift the clutch fully'))window.clutch.axes[0]=0
      window.advance(6)
    }
    if(el('review').hidden)throw Error('Incomplete wheel drive '+seen.join(' / '))
    return seen
  })
  assert.deepEqual(seen.filter(x=>x.startsWith('Select ')),[
    'Select first (Button 1)','Select second (Button 5)','Select third (Button 6)','Select second (Button 5)','Select neutral (Button 2)'])
  assert.ok(seen.some(x=>x.includes('Raise the clutch slowly')))
  assert.ok(seen.some(x=>x.includes('Brake (Brake pedal)')))
  assert.ok(!seen.some(x=>x.includes('Tap')))
  assert.equal(await text('feedback-title'),'Objective achieved',await text('feedback-body'))
  await savedReplay()
  const gears=by('observations').locator('option').filter({hasText:'engaged while moving'})
  assert.equal(await gears.count(),4)
  for(const [index,gear] of ['1','2','3','2'].entries()){
    await by('observations').selectOption(await gears.nth(index).getAttribute('value'))
    await advance()
    assert.equal(await text('gear'),gear)
  }
  return {languages:3,disconnect:true,keyboardFallback:true,shifts:4,archived:true}
}
