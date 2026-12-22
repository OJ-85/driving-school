import assert from 'node:assert/strict'
import {replayBrowser} from './replay-browser.mjs'

export default async function attentionControls(page,base) {
  const {by,text,ready,click,language,savedReplay}=await replayBrowser(page)
  await page.addInitScript(()=>{
    const pad={index:0,mapping:'standard',id:'Attention gamepad',connected:true,axes:[0,0,0,0],
      buttons:Array.from({length:17},()=>({pressed:false,value:0}))}
    Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]})
    window.down=value=>{pad.buttons[13]={pressed:value,value:Number(value)}}
    window.runTicks=n=>{
      while(n>0){
        const step=Math.min(n,6)
        window.advance(step)
        n-=step
      }
    }
  })
  await page.goto(base+'?seed=fixed')
  await ready()
  await click('open-settings')
  await by('settings-language').selectOption('en')
  await by('graphics-quality').selectOption('low')
  await page.locator('#keyboard-panel summary').evaluate(n=>{if(!n.parentElement.open)n.click()})
  for(const [action,code] of Object.entries({spotHazard:'KeyY','spotHazard-2':'KeyO',brake:'Space',gas:'KeyM'}))
    await by('binding-'+action).selectOption(code)
  await page.locator('#settings form[method=dialog] button').evaluate(n=>n.click())
  const run=ticks=>page.evaluate(n=>window.runTicks(n),ticks)
  const focus=()=>page.evaluate(()=>document.activeElement?.id)
  const pad=value=>page.evaluate(value=>{window.down(value);window.advance()},value)
  const panel=by('attention-panel')
  async function start(kind){
    await by('exercise').selectOption('peltotie-'+kind)
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await click('primary')
    await run(1)
  }
  async function offered(shortcut='(Y)'){
    await run(156)
    assert.equal(await focus(),'attention-dismiss')
    assert.match(await text('attention-dismiss'),/\(Y \/ (D-pad down|ristiohjain alas|styrkorset nedåt)\)/)
    assert.ok((await text('description')).includes(shortcut),await text('description'))
    assert.equal(await text('description'),await by('road-caption').locator('.caption-text').textContent())
  }
  async function measure(){
    const layout=await panel.evaluate(el=>{
      const viewport=document.getElementById('viewport').getBoundingClientRect()
      const caption=document.getElementById('road-caption').getBoundingClientRect()
      const box=el.getBoundingClientRect()
      const buttons=[...el.querySelectorAll('button:not([hidden])')]
      return {inside:box.top>=viewport.top-1 && box.bottom<=viewport.bottom+1 && box.left>=viewport.left-1 && box.right<=viewport.right+1,
        overlap:box.bottom>caption.top && box.top<caption.bottom && box.left<caption.right && box.right>caption.left,
        usable:buttons.every(button=>{
          const rect=button.getBoundingClientRect()
          return button.contains(document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2))
        })}
    })
    return layout
  }
  async function checkLayout(){
    let sizes=0
    for(const [width,height] of [[1280,720],[390,844],[320,680],[320,568],[1024,600],[800,620]]){
      await page.setViewportSize({width,height})
      await run(1)
      const result=await measure()
      assert.ok(result.inside && result.usable && !result.overlap,width+'x'+height+' '+JSON.stringify(result)+' '+await text('attention-cue'))
      sizes++
    }
    return sizes
  }
  async function read(){
    await page.keyboard.press('Tab')
    assert.equal(await focus(),'attention-engage')
    await page.keyboard.down('Enter')
    await run(3)
    assert.equal(await focus(),'attention-dismiss')
    await page.keyboard.down('Enter')
    await page.keyboard.up('Enter')
    await run(2)
    assert.match(await text('description'),/(Look back at the road|Palauta katse tielle|Lyft blicken mot vägen igen) \(Y\)/)
    assert.equal(await by('attention-engage').isHidden(),true)
  }
  async function returned(){
    await run(2)
    assert.ok(await panel.isHidden())
    assert.equal(await focus(),'viewport')
    assert.doesNotMatch(await text('description'),/\(Y\)/)
  }
  async function finish(){
    await page.evaluate(()=>{
      const el=id=>document.getElementById(id)
      const gl=document.querySelector('canvas').getContext('webgl2')
      const held=new Set()
      function key(code,on){
        if(held.has(code)===on)return
        if(on)held.add(code)
        else held.delete(code)
        window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
      }
      for(let i=0;i<420 && el('review').hidden;i++){
        const hint=el('description').textContent
        key('Space',/\((LT|Space|Mellanslag|Välilyönti)\)/.test(hint))
        key('KeyM',/\((RT|M)\)/.test(hint))
        window.advance(6)
        if(i%20===0)gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
      }
      for(const code of held)key(code,false)
      if(el('review').hidden||gl.isContextLost())throw Error('Unfinished attention exercise')
    })
  }
  async function jump(prefix){
    const row=by('junction-guide').locator('button[data-moment^="'+prefix+'"]')
    assert.equal(await row.count(),1,prefix)
    await row.evaluate(node=>{node.click();window.advance()})
    return Number(await by('timeline').inputValue())
  }
  // An early, held press must not silently dismiss an incoming message.
  await start('phone')
  await pad(true)
  await offered('(↓)')
  assert.match(await text('description'),/Leave the message for later/)
  const layout=[await checkLayout()]
  await pad(false)
  await page.keyboard.press('f')
  // Space is the brake in this layout. A focused button must not eat the key.
  await page.keyboard.down('Space')
  await run(2)
  await page.keyboard.up('Space')
  assert.ok(await panel.isVisible())
  await read()
  layout.push(await checkLayout())
  await page.keyboard.press('o')
  await returned()
  await page.keyboard.press('r')
  await run(1)
  await offered()
  await pad(true)
  await pad(false)
  await returned()
  await finish()
  assert.equal(await text('feedback-title'),'You kept your attention on traffic',await text('rule-events'))
  assert.equal(await by('rule-events').locator('li').count(),0)
  await click('review')
  const deferred=await jump('deferred')
  assert.ok(deferred>150 && deferred<240)
  assert.equal(await by('junction-guide').locator('[data-moment="ignored"]').count(),0)
  await click('primary')
  // The unanswered offer and the automatic return must release focus too.
  for(const locale of ['fi','sv']){
    await language(locale)
    await start(locale==='fi'?'passenger':'phone')
    await offered()
    layout.push(await checkLayout())
    if(locale==='sv'){
      await read()
      layout.push(await checkLayout())
    }
    await run(locale==='fi'?300:240)
    await returned()
    await finish()
    await click('review')
    if(locale==='fi'){
      assert.equal(await jump('ignored'),450)
      assert.match(await text('junction-guide'),/Pyyntö jäi vastaamatta/)
      assert.equal(await by('junction-guide').locator('[data-moment="deferred"]').count(),0)
    }else{
      assert.equal(await jump('returned')-await jump('engaged'),240)
      assert.match(await text('junction-guide'),/Lästiden tog slut automatiskt/)
    }
    await click('primary')
  }
  await language('en')
  await start('passenger')
  await offered()
  assert.match(await text('description'),/Ask to see the card/)
  layout.push(await checkLayout())
  await page.keyboard.press('y')
  await returned()
  await page.keyboard.press('r')
  await run(1)
  await offered()
  await read()
  layout.push(await checkLayout())
  await run(50)
  await pad(true)
  await pad(false)
  await returned()
  await finish()
  assert.equal(await by('rule-events').locator('li').count(),1,await text('rule-events'))
  async function moments(){
    const engaged=await jump('engaged')
    const returned=await jump('returned')
    assert.ok(returned>engaged && returned<240)
    assert.equal(await jump('lead-brake'),240)
    assert.ok(await jump('brake-')>240)
    return [engaged,returned]
  }
  await click('review')
  const live=await moments()
  await click('primary')
  await language('sv')
  await savedReplay()
  assert.deepEqual(await moments(),live)
  return {deferred,live,layouts:layout.reduce((n,count)=>n+count,0)}
}
