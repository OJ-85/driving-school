import assert from 'node:assert/strict'
import {replayBrowser} from './replay-browser.mjs'

export default async function launchCoaching(page,base) {
  const {by,text,ready,click,reload}=await replayBrowser(page)
  const keys={gas:'M',brake:'P',clutchDown:'O',clutchLift:'Y',drive:'N',neutral:'W',restart:'S',parkingBrake:'J'}
  await page.setViewportSize({width:390,height:844})
  await page.goto(base+'?seed=fixed')
  await ready()
  async function start(hill,level) {
    await click('open-settings')
    await by('settings-language').selectOption('en')
    if(!hill && level==='all')await by('graphics-quality').selectOption('low')
    await page.locator('summary[data-media-text="instructor"]').evaluate(n=>{if(!n.parentElement.open)n.click()})
    await by('instructor-level').selectOption(level)
    if(!hill && level==='all'){
      await page.locator('#keyboard-panel summary').evaluate(n=>{if(!n.parentElement.open)n.click()})
      for(const [name,letter] of Object.entries(keys))await by('binding-'+name).selectOption('Key'+letter)
    }
    await page.locator('#settings form[method=dialog] button').evaluate(n=>n.click())
    await by('exercise').selectOption(hill?'course-manual-hill-start':'course-manual-launch')
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await click('primary')
    await page.evaluate(()=>window.advance())
  }
  for(const hill of [false,true]){
    await start(hill,'all')
    const seen=await page.evaluate(({hill,keys})=>{
      const el=id=>document.getElementById(id)
      const gl=document.querySelector('canvas').getContext('webgl2')
      const strip=el('road-caption'),action=strip.querySelector('.drive-action')
      const held=new Set(),pending=[],seen=new Set()
      function key(letter,on) {
        if(held.has(letter)===on)return
        if(on)held.add(letter)
        else held.delete(letter)
        window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code:'Key'+letter,bubbles:true}))
      }
      let stall=!hill
      for(let i=0;i<320 && el('review').hidden;i++){
        const hint=el('description').textContent,cue=action.textContent
        const box=action.getBoundingClientRect()
        if(strip.hidden || !cue || !hint.startsWith(cue) || !box.height || box.left<0 || box.right>innerWidth || box.bottom>innerHeight)
          throw Error('Missing or clipped controls '+hint)
        seen.add(cue)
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
    },{hill,keys})
    const actions=seen.join(' ')
    for(const action of ['Clutch down (O)','Select first (N)','Hold the gas (M)','Tap to lift the clutch (Y)',
      'Keep the clutch here','Lift the clutch fully (Y)','Brake (P)','Select neutral (W)',...(hill ?
      ['Release the parking brake (J)','Set the parking brake (J)']:['Start the engine (S)'])])
      assert.ok(actions.includes(action),actions)
    if(hill)assert.match(await text('feedback-tip'),/Maximum rollback: 0[.,]?0* m. Engine stalls: 0/)
    else assert.match(await text('feedback-body'),/Engine stalls during the drive: 1/)
    await reload()
  }
  for(const level of ['serious','off']){
    await start(true,level)
    assert.equal(await by('road-caption').locator('.drive-action').textContent(),'')
    await click('primary')
    await click('leave')
  }
  return {launch:'restarted',hill:'secured',keys}
}
