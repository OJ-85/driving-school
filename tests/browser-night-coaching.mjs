import assert from 'node:assert/strict'
import {replayBrowser} from './replay-browser.mjs'

export default async function nightCoaching(page,base) {
  const {by,text,ready,click,language,savedReplay,reload}=await replayBrowser(page)
  const keys={gas:'M',brake:'P',headlights:'O',spotHazard:'Y'}
  await page.goto(base+'?seed=fixed')
  await ready()
  async function settings(level,remap=false){
    await click('open-settings')
    await by('settings-language').selectOption('en')
    if(remap)await by('graphics-quality').selectOption('low')
    await page.locator('summary[data-media-text="instructor"]').evaluate(n=>{if(!n.parentElement.open)n.click()})
    await by('instructor-level').selectOption(level)
    if(remap){
      await page.locator('#keyboard-panel summary').evaluate(n=>{if(!n.parentElement.open)n.click()})
      for(const [action,letter] of Object.entries(keys))await by('binding-'+action).selectOption('Key'+letter)
      await by('binding-frontFog').selectOption('KeyL')
    }
    await page.locator('#settings form[method=dialog] button').evaluate(n=>n.click())
  }
  async function start(id){
    await by('exercise').selectOption('metsatie-'+id)
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await click('primary')
    await page.evaluate(()=>window.advance())
  }
  await settings('all',true)
  async function drive(animal){
    await start(animal?'moose':'night-meeting')
    if(process.env.NIGHT_SCREENSHOTS)await page.screenshot({path:'output/coaching-'+(animal?'animal':'night')+'.png'})
    const result=await page.evaluate(({animal,keys})=>{
      const el=id=>document.getElementById(id)
      const gl=document.querySelector('canvas').getContext('webgl2')
      const strip=el('road-caption'),action=strip.querySelector('.drive-action')
      const held=new Set(),pending=[],seen=new Set(),beams=[]
      function key(letter,on){
        if(held.has(letter)===on)return
        if(on)held.add(letter)
        else held.delete(letter)
        window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code:'Key'+letter,bubbles:true}))
      }
      let report=animal?25:Infinity
      for(let i=0;i<600 && el('review').hidden;i++){
        const cue=action.textContent,desc=el('description').textContent
        if(!cue || strip.hidden || !desc.startsWith(cue))throw Error('Missing live controls '+desc)
        const beam=el('beam').textContent
        if(beam!==beams.at(-1)){
          beams.push(beam)
          if(beams.length===3)report=i+15
        }
        if(i<=report && !cue.includes('(Y)'))throw Error('Lost sighting key '+desc)
        if(i>report && cue.includes('(Y)'))throw Error('Sighting not registered '+desc)
        for(const phrase of ['Dip your headlights','Keep dipped','Switch to main beam','Brake to a stop','Hold the brake','(M)','(P)'])
          if(cue.includes(phrase))seen.add(phrase)
        if(i%20===0){
          const box=action.getBoundingClientRect()
          if(!box.height || box.left<0 || box.right>innerWidth || box.top<0 ||
            box.bottom>document.querySelector('.instrument').getBoundingClientRect().top)
            throw Error('Clipped controls '+cue)
          const caption=strip.getBoundingClientRect()
          for(const node of document.querySelectorAll('.mirror,.mirror span')){
            const r=node.getBoundingClientRect()
            if(r.left<caption.right && r.right>caption.left && r.top<caption.bottom && r.bottom>caption.top)
              throw Error('Caption covers a mirror '+cue)
          }
        }
        // Respond to the visible lights and pedals 300 ms later. A separate
        // observer tries too early and reports again after returning to main beam.
        pending.push(cue)
        const delayed=pending.length>3 ? pending.shift() : ''
        for(const [name,letter] of Object.entries(keys)){
          const on=name==='spotHazard' ? i===report || (!animal && i===1) : delayed.includes('('+letter+')')
          key(letter,on)
        }
        window.advance(6)
        if(i%24===0)gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
      }
      for(const letter of held)key(letter,false)
      if(gl.isContextLost() || el('review').hidden)throw Error('Unfinished '+pending)
      return {seen:[...seen],beams}
    },{keys,animal})
    assert.equal(await text('feedback-title'),animal?'Animal passed safely':'Oncoming traffic passed safely in the dark')
    assert.deepEqual(result.beams,animal?['Main beam']:['Main beam','Dipped headlights','Main beam'])
    for(const cue of animal?['Brake to a stop','Hold the brake','(P)','(M)']:['Dip your headlights','Keep dipped','Switch to main beam','(M)'])
      assert.ok(result.seen.includes(cue),cue)
    await click('review')
  }
  async function moments(prefixes){
    const ticks=[]
    for(const [i,prefix] of prefixes.entries()){
      const buttons=by('junction-guide').locator('button[data-moment^="'+prefix+'"]')
      const button=buttons.nth(prefixes.slice(0,i).filter(p=>p===prefix).length)
      await button.evaluate(node=>{node.click();window.advance()})
      ticks.push(Number(await by('timeline').inputValue()))
    }
    for(let i=1;i<ticks.length;i++)assert.ok(ticks[i]>ticks[i-1],String(ticks))
    return ticks
  }
  await drive(false)
  const meeting=['rejected-','beam-','glare-zone','met','beam-','spotted']
  const live=await moments(meeting)
  await click('primary')
  await language('sv')
  await savedReplay()
  assert.deepEqual(await moments(meeting),live)
  await reload()
  await language('en')
  await page.setViewportSize({width:390,height:844})
  await drive(true)
  const animal=await moments(['spotted','brake-','moved','cleared'])
  await click('primary')
  await reload()
  for(const level of ['all','serious','off']){
    await settings(level)
    await start('night-meeting')
    await page.keyboard.press('j')
    await page.evaluate(()=>window.advance())
    if(level==='all')assert.match(await text('instructor-remark'),/Switch off the rear fog light \(J\)/)
    else assert.equal(await text('instructor-remark'),'')
    await page.keyboard.press('l')
    await page.evaluate(()=>window.advance())
    if(level==='all')assert.match(await text('instructor-remark'),/front and rear fog lights \(L, J\)/)
    else assert.equal(await text('instructor-remark'),'')
    await page.keyboard.down('m')
    await page.evaluate(()=>{for(let i=0;i<60;i++)window.advance(6)})
    await page.keyboard.up('m')
    if(level!=='all'){
      assert.equal(await by('road-caption').locator('.drive-action').textContent(),'')
      assert.doesNotMatch(await text('description'),/Dip your headlights/)
    }
    if(level==='off')assert.equal(await text('instructor-remark'),'')
    else assert.match(await text('instructor-remark'),/dazzled an oncoming driver/)
    await click('primary')
    await click('leave')
  }
  return {meeting:live,animal}
}
