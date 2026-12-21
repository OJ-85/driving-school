import assert from 'node:assert/strict'
import {replayBrowser} from './replay-browser.mjs'

export default async function launchCoaching(page,base) {
  const {by,text,ready,click,reload,savedReplay}=await replayBrowser(page)
  const keys={gas:'M',brake:'P',clutchDown:'O',clutchLift:'Y',drive:'N',neutral:'W',restart:'S',parkingBrake:'J',second:'F',third:'B'}
  await page.setViewportSize({width:390,height:844})
  await page.goto(base+'?seed=fixed')
  await ready()
  async function start(exercise,level) {
    await click('open-settings')
    await by('settings-language').selectOption('en')
    if(exercise==='launch')await by('graphics-quality').selectOption('low')
    await page.locator('summary[data-media-text="instructor"]').evaluate(n=>{if(!n.parentElement.open)n.click()})
    await by('instructor-level').selectOption(level)
    if(exercise==='launch'){
      await page.locator('#keyboard-panel summary').evaluate(n=>{if(!n.parentElement.open)n.click()})
      for(const [name,letter] of Object.entries(keys))await by('binding-'+name).selectOption('Key'+letter)
    }
    await page.locator('#settings form[method=dialog] button').evaluate(n=>n.click())
    await by('exercise').selectOption('course-manual-'+exercise)
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await click('primary')
    await page.evaluate(()=>window.advance())
  }
  for(const exercise of ['launch','hill-start','gear-changes']){
    await start(exercise,'all')
    const seen=await page.evaluate(({exercise,keys})=>{
      const el=id=>document.getElementById(id)
      const gl=document.querySelector('canvas').getContext('webgl2')
      const strip=el('road-caption'),action=strip.querySelector('.drive-action')
      const held=new Set(),pending=[],seen=[]
      function key(letter,on) {
        if(held.has(letter)===on)return
        if(on)held.add(letter)
        else held.delete(letter)
        window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code:'Key'+letter,bubbles:true}))
      }
      let stall=exercise==='launch'
      for(let i=0;i<400 && el('review').hidden;i++){
        const hint=el('description').textContent,cue=action.textContent
        const box=action.getBoundingClientRect()
        if(strip.hidden || !cue || !hint.startsWith(cue) || !box.height || box.left<0 || box.right>innerWidth || box.bottom>innerHeight)
          throw Error('Missing or clipped controls '+hint)
        if(seen.at(-1)!==cue)seen.push(cue)
        // Drop the clutch once on level ground, then follow only the displayed controls.
        if(stall && cue.includes('Tap to lift')){
          stall=false
          pending.length=0
          const slider=el('clutch-pedal')
          slider.value='0'
          slider.dispatchEvent(new Event('input'))
          window.advance()
          continue
        }
        pending.push(cue)
        const delayed=pending.length>2 ? pending.shift() : ''
        for(const letter of Object.values(keys)){
          const pause=letter===keys.clutchLift && delayed.includes('Tap to lift') && held.has(letter)
          key(letter,!pause && delayed.includes('('+letter+')'))
        }
        window.advance(6)
        if(i%24===0)gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
      }
      for(const letter of held)key(letter,false)
      if(gl.isContextLost() || el('review').hidden)throw Error('Unfinished '+[...seen]+' '+el('description').textContent)
      return [...seen]
    },{exercise,keys})
    const actions=seen.join(' ')
    for(const action of ['Clutch down (O)','Select first (N)','Hold the gas (M)','Tap to lift the clutch (Y)',
      'Keep the clutch here','Lift the clutch fully (Y)','Brake (P)','Select neutral (W)'])
      assert.ok(actions.includes(action),actions)
    if(exercise==='hill-start'){
      assert.match(actions,/Release the parking brake \(J\).*Set the parking brake \(J\)/)
      assert.match(await text('feedback-tip'),/Maximum rollback: 0[.,]?0* m. Engine stalls: 0/)
    }else if(exercise==='launch'){
      assert.ok(actions.includes('Start the engine (S)'))
      assert.match(await text('feedback-body'),/Engine stalls during the drive: 1/)
    }else{
      assert.deepEqual(seen.filter(x=>/^Select /.test(x)),[
        'Select first (N)','Select second (F)','Select third (B)','Select second (F)','Select neutral (W)'])
      assert.match(actions,/Select third .*Brake \(P\).*Select second .*Brake \(P\).*Select neutral/)
      assert.equal(await text('feedback-title'),'Objective achieved')
      assert.match(await text('feedback-body'),/slowed down before shifting back to second/)
      await savedReplay()
      const options=by('observations').locator('option').filter({hasText:'engaged while moving'})
      assert.equal(await options.count(),4,await text('observations'))
      for(const [index,gear] of ['1','2','3','2'].entries()){
        await by('observations').selectOption(await options.nth(index).getAttribute('value'))
        await page.evaluate(()=>window.advance())
        assert.equal(await text('gear'),gear)
        assert.ok(Number(await by('clutch-pedal').inputValue())<=5)
        assert.ok(Number(await text('speed'))>0)
      }
    }
    await reload()
  }
  for(const exercise of ['hill-start','gear-changes'])for(const level of ['serious','off']){
    await start(exercise,level)
    assert.equal(await by('road-caption').locator('.drive-action').textContent(),'')
    await click('primary')
    await click('leave')
  }
  return {launch:'restarted',hill:'secured',savedGears:[1,2,3,2],keys}
}
