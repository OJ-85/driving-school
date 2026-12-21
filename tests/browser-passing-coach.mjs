import assert from 'node:assert/strict'
import {replayBrowser} from './replay-browser.mjs'
import overtaking from '../src/content/overtaking.json' with {type:'json'}

export default async function passingCoach(page,base) {
  const {by,text,ready,click,savedReplay}=await replayBrowser(page)
  await page.goto(base+'?seed=fixed')
  await ready()
  await click('open-settings')
  await by('settings-language').selectOption('en')
  await by('graphics-quality').selectOption('low')
  await page.locator('#keyboard-panel summary').evaluate(n=>{if(!n.parentElement.open)n.click()})
  const keys={gas:'M',brake:'P',signalLeft:'N',signalRight:'T','mirror-left':'Y','shoulder-left':'O',
    'mirror-right':'U',steerLeft:'J',steerRight:'L'}
  for(const [action,key] of Object.entries(keys))await by('binding-'+action).selectOption('Key'+key)
  await page.locator('#settings form[method=dialog] button').evaluate(n=>n.click())
  const drives=[]
  for(const name of ['pass','choice']) {
    await by('exercise').selectOption(overtaking.scenarios[name].id)
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await click('primary')
    const result=await page.evaluate(keys=>{
      const el=id=>document.getElementById(id)
      window.advance()
      const gl=document.querySelector('canvas').getContext('webgl2')
      const held=new Set(),seen=new Set()
      function key(code,on){
        if(held.has(code)===on)return
        if(on)held.add(code)
        else held.delete(code)
        window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
      }
      let last='',peak=0
      for(let i=0;i<420 && el('review').hidden;i++){
        const hint=el('description').textContent
        const caption=el('road-caption')
        if(caption.hidden||caption.querySelector('.caption-text').textContent!==hint)throw Error('Missing caption '+hint)
        if(hint.includes('Continue in your lane'))seen.add('home')
        if(/Rear gap \d+ \/ \d+ m/.test(hint))seen.add('rear')
        peak=Math.max(peak,Number(el('speed').textContent))
        for(const [action,letter] of Object.entries(keys)){
          // Choose to pass at the first opportunity. From here on operate
          // only controls displayed in the previous caption.
          const choose=action==='mirror-left' && last.includes('Judge the gap') && !seen.has(action)
          const on=choose||last.includes('('+letter)
          if(on)seen.add(action)
          key('Key'+letter,on)
        }
        last=hint
        window.advance(6)
        if(i%24===0)gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
      }
      for(const code of held)key(code,false)
      if(gl.isContextLost()||el('review').hidden)throw Error('Unfinished pass '+last)
      return {peak,seen:[...seen]}
    },keys)
    assert.equal(await text('feedback-title'),'Safe overtake',name+' '+JSON.stringify(result)+' '+await text('rule-events'))
    assert.equal(await by('rule-events').locator('li').count(),0)
    assert.ok(result.peak>70 && result.peak<=80)
    for(const action of ['mirror-left','shoulder-left','signalLeft','steerLeft','steerRight','gas','rear','mirror-right','signalRight','home'])
      assert.ok(result.seen.includes(action),action+' '+result.seen)
    drives.push([name,result.peak])
  }
  async function moments(){
    const ticks=[]
    for(const prefix of ['outbound','back-','returning','alongside-2']){
      const row=by('junction-guide').locator('button[data-moment^="'+prefix+'"]')
      assert.equal(await row.count(),1,prefix)
      await row.evaluate(node=>{node.click();window.advance()})
      const tick=Number(await by('timeline').inputValue())
      assert.ok(tick>(ticks.at(-1)??0))
      if(prefix==='returning')assert.match(await text('shared-reading'),/Gap to car behind/)
      ticks.push(tick)
    }
    return ticks
  }
  await click('review')
  const live=await moments()
  await click('primary')
  await savedReplay()
  assert.deepEqual(await moments(),live)
  return {drives,live}
}
