import assert from 'node:assert/strict'
import {replayBrowser} from './replay-browser.mjs'

export default async function snowbankCoaching(page,base) {
  const {by,text,ready,click,language,savedReplay,reload}=await replayBrowser(page)
  const keys={gas:'M',brake:'P',lookLeft:'O',lookRight:'Y'}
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
      for(const [name,letter] of Object.entries(keys))await by('binding-'+name).selectOption('Key'+letter)
    }
    await page.locator('#settings form[method=dialog] button').evaluate(n=>n.click())
  }
  async function start(){
    await by('exercise').selectOption('koivula-snowbank-yield')
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await click('primary')
    await page.evaluate(()=>window.advance())
  }
  async function drive(early){
    await start()
    const seen=await page.evaluate(({early,keys})=>{
      const el=id=>document.getElementById(id)
      const gl=document.querySelector('canvas').getContext('webgl2')
      const strip=el('road-caption'),action=strip.querySelector('.drive-action')
      const held=new Set(),pending=[],seen=new Set()
      function key(letter,on){
        if(held.has(letter)===on)return
        if(on)held.add(letter)
        else held.delete(letter)
        window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code:'Key'+letter,bubbles:true}))
      }
      let tap=0
      for(let i=0;i<500 && el('review').hidden;i++){
        const cue=action.textContent,desc=el('description').textContent
        if(!cue || strip.hidden || !desc.startsWith(cue))throw Error('Missing controls '+desc)
        if(desc.includes('blocks your view') && /car from|Watch traffic|\(O\)|\(Y\)/.test(desc))
          throw Error('Revealed traffic or a scan too early '+desc)
        for(const phrase of ['look left again','Tap the accelerator','(O)','(Y)','Keep the brake down','last car has passed'])
          if(desc.includes(phrase))seen.add(phrase)
        if(cue.includes('(M)') && !cue.includes('Tap') && !seen.has('last car has passed'))
          throw Error('Early restart '+desc)
        // Look too early once. On the second run, deliberately stop short
        // of visibility. Otherwise respond to the on-road keys 300 ms later.
        pending.push(cue)
        const delayed=pending.length>3 ? pending.shift() : ''
        tap=delayed.includes('Tap the accelerator') ? tap+1 : 0
        for(const [name,letter] of Object.entries(keys)){
          let on=delayed.includes('('+letter+')')
          if(name==='lookLeft' && i<3)on=true
          if(name==='brake' && early && i>=51 && i<71)on=true
          if(name==='gas' && tap>2)on=false
          key(letter,on)
        }
        window.advance(6)
        if(i%24===0)gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
      }
      for(const letter of held)key(letter,false)
      if(gl.isContextLost() || el('review').hidden)throw Error('Unfinished '+pending)
      return [...seen]
    },{early,keys})
    const details=JSON.stringify(seen)+' '+await text('feedback-body')
    for(const cue of ['look left again','(O)','(Y)','Keep the brake down','last car has passed'])
      assert.ok(seen.includes(cue),cue+' '+details)
    if(early)assert.ok(seen.includes('Tap the accelerator'),details)
    assert.equal(await by('rule-events').locator('li').count(),0,details)
    await click('review')
  }
  async function moments(early,swedish=false){
    const ticks={}
    for(const key of ['blocked','own-brake',...(early?['hiddenStop']:[]),'visible','right','left','openStop','entry']){
      const row=by('junction-guide').locator('button[data-moment="'+key+'"]')
      assert.equal(await row.count(),1,key)
      await row.evaluate(node=>{node.click();window.advance()})
      ticks[key]=Number(await by('timeline').inputValue())
      if(key==='hiddenStop' || key==='openStop'){
        assert.equal(await text('speed'),'0')
        assert.match(await text('shared-reading'),swedish?/Till korsningen/:/To junction/)
        if(key==='hiddenStop')assert.match(await text('junction-phase'),swedish?/skymde fortfarande/:/still hid/)
        else assert.match(await text('junction-phase'),swedish?/båda hållen/:/both directions/)
      }
    }
    assert.ok(ticks.blocked<ticks['own-brake'] && ticks['own-brake']<ticks.visible,JSON.stringify(ticks))
    if(early)assert.ok(ticks.hiddenStop<ticks.visible)
    assert.ok(ticks.visible<=ticks.openStop && ticks.openStop<ticks.entry)
    assert.ok(ticks.visible<ticks.right && ticks.right<ticks.left && ticks.left<ticks.entry)
    return ticks
  }

  await settings('all',true)
  await drive(false)
  const regular=await moments(false)
  await click('primary')
  await page.setViewportSize({width:390,height:844})
  await drive(true)
  const recovery=await moments(true)
  await click('primary')
  await language('sv')
  await savedReplay()
  assert.deepEqual(await moments(true,true),recovery)
  await reload()
  for(const level of ['serious','off']){
    await settings(level)
    await start()
    await page.evaluate(()=>{for(let i=0;i<62;i++)window.advance(6)})
    assert.equal(await by('road-caption').locator('.drive-action').textContent(),'')
    assert.match(await text('description'),/Check both ways and give way/)
    await click('primary')
    await click('leave')
  }
  return {regular,recovery}
}
