import assert from 'node:assert/strict'
import {replayBrowser} from './replay-browser.mjs'

export default async function stoppingBay(page,base) {
  const {by,text,click,language,ready,savedReplay,reload}=await replayBrowser(page)
  await page.setViewportSize({width:1140,height:840})
  await page.goto(base)
  await ready()
  await language('en')
  async function drive(overshoot) {
    await by('exercise').selectOption('course-start-stop')
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await click('primary')
    const prompts=await page.evaluate(late=>{
      const get=id=>document.getElementById(id)
      const held=new Set(),messages=[]
      function key(code,on) {
        if(held.has(code)===on) return
        if(on) held.add(code)
        else held.delete(code)
        window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
      }
      function shift(code) {
        key('ArrowUp',false)
        key('ArrowDown',true)
        key(code,true)
        window.advance()
        key(code,false)
      }
      shift('Digit8')
      for(let i=0;i<150 && get('review').hidden;i++) {
        const cue=get('description').textContent
        if(messages.at(-1)!==cue) messages.push(cue)
        if(cue.includes('select R')) {
          for(const code of ['Digit2','KeyE']) {
            key(code,true)
            window.advance()
            key(code,false)
          }
          shift('Digit6')
        }else if(cue.includes('select D')) shift('Digit8')
        else {
          const brake=cue.includes('Brake now') && (!late || i>=39)
          key('ArrowDown',brake)
          key('ArrowUp',!brake)
          window.advance(8)
        }
      }
      for(const code of held) key(code,false)
      if(get('review').hidden) throw Error('Stop unfinished. '+get('description').textContent)
      return messages.join(' ')
    },overshoot)
    assert.match(prompts,/Brake now/)
    if(overshoot) assert.match(prompts,/far edge.*select R.*Reverse slowly.*select D/)
    assert.equal(await text('rule-events'),'')
    await click('review')
  }
  const markers=key=>by('junction-moments').locator('[data-moment^="'+key+'-"]')
  async function jump(key,index=0) {
    const button=markers(key).nth(index)
    await button.evaluate(node=>node.click())
    await page.evaluate(()=>window.advance())
    assert.equal(await button.getAttribute('aria-current'),'time')
    return Number(await by('timeline').inputValue())
  }
  await drive(false)
  assert.equal(await markers('brake').count(),1)
  await click('camera')
  const brake=await jump('brake')
  assert.equal(await text('camera'),'Switch to driver view')
  assert.equal(await by('stop-origin').getAttribute('display'),'inline')
  const inside=await jump('inside'),stop=await jump('stop')
  assert.ok(brake<inside && inside<stop)
  assert.match(await by('stop-trace').getAttribute('d'),/^M.+ L/)
  const reading=await text('shared-reading')
  assert.match(reading,/Whole car inside the bay\nSince braking began · 6\.\d\d m/)
  if(process.env.ROUTE_SCREENSHOTS) await page.screenshot({path:'output/stopping-bay.png'})
  await jump('move')
  assert.equal(await by('stop-origin').getAttribute('display'),'none')
  assert.equal(await by('stop-trace').getAttribute('d'),'')
  await click('primary')
  await language('sv')
  await savedReplay()
  assert.equal(await jump('stop'),stop)
  assert.match(await text('shared-reading'),/Hela bilen i rutan\nSedan inbromsningen började · 6,\d\d m/)
  await language('en')
  await reload()
  await drive(true)
  const past=await jump('past'),long=await jump('stop')
  assert.match(await text('shared-reading'),/Beyond the far edge/)
  const back=await jump('move',1)
  assert.doesNotMatch(await text('shared-reading'),/Since braking/)
  const corrected=await jump('stop',1)
  assert.match(await text('shared-reading'),/Whole car inside the bay/)
  const finish=await jump('target')
  assert.equal(finish,Number(await by('timeline').getAttribute('max')))
  assert.match(await text('timestamp'),/D selected · Stopped in the target bay/)
  assert.ok(past<long && long<back && back<corrected && corrected<finish)
  return {brake,inside,stop,reading,past,long,back,corrected,finish}
}
