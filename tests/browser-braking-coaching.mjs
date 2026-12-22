import assert from 'node:assert/strict'
import {replayBrowser} from './replay-browser.mjs'

export default async function brakingCoaching(page,base) {
  const {by,text,ready,click,language,seek,savedReplay,reload}=await replayBrowser(page)
  await page.addInitScript(()=>{
    const pad={index:0,id:'Practice controller',mapping:'standard',connected:true,axes:[0,0,0,0],
      buttons:Array.from({length:17},()=>({pressed:false,value:0}))}
    Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]})
    window.trigger=value=>{pad.buttons[6]={pressed:value>=.5,value}}
  })
  await page.setViewportSize({width:390,height:844})
  await page.goto(base+'?seed=fixed')
  await ready()
  async function settings(level){
    await click('open-settings')
    await by('settings-language').selectOption('en')
    if(level==='all')await by('graphics-quality').selectOption('low')
    await page.locator('summary[data-media-text="instructor"]').evaluate(n=>{if(!n.parentElement.open)n.click()})
    await by('instructor-level').selectOption(level)
    if(level==='all'){
      await page.locator('#keyboard-panel summary').evaluate(n=>{if(!n.parentElement.open)n.click()})
      await by('binding-brake').selectOption('KeyP')
    }
    await page.locator('#settings form[method=dialog] button').evaluate(n=>n.click())
  }
  async function start(){
    await by('exercise').selectOption('course-braking-snow')
    await by('entry-speed').selectOption('50')
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await click('primary')
    await page.evaluate(()=>window.advance())
  }
  await settings('all')
  await start()
  const cues=await page.evaluate(()=>{
    const el=id=>document.getElementById(id)
    const strip=el('road-caption'),action=strip.querySelector('.drive-action')
    const cues=[]
    function sample(label='LT'){
      const hint=el('description').textContent,box=action.getBoundingClientRect()
      if(strip.hidden || !hint.startsWith(action.textContent) || !action.textContent.includes('('+label+')') ||
         !box.height || box.left<0 || box.right>innerWidth || box.bottom>innerHeight ||
         !hint.endsWith(strip.querySelector('.caption-text').textContent))throw Error('Missing action or distance '+hint)
      cues.push(hint)
    }
    window.advance(6)
    sample()
    for(const pressure of [.45,1,0]){
      window.trigger(pressure)
      window.advance()
      sample()
      window.advance(5)
    }
    window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyP',bubbles:true}))
    window.advance()
    sample('P')
    for(let i=0;i<120 && el('review').hidden;i++)window.advance(6)
    window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyP',bubbles:true}))
    if(el('review').hidden)throw Error('Failed to finish '+el('description').textContent)
    return cues
  })
  assert.match(cues[0],/^Press the brake fully .*Before braking/)
  for(const [i,action] of ['Press the brake harder','Hold the brake down','Press the brake fully again','Hold the brake down'].entries()){
    assert.ok(cues[i+1].startsWith(action),cues[i+1])
    assert.match(cues[i+1],/Braking distance/)
  }
  await click('review')
  async function moments(labels){
    const ticks=[]
    for(const label of labels)ticks.push(await seek(label,new RegExp(label)))
    return ticks
  }
  const live=await moments(['Brake partly pressed','Brake fully pressed','You released the brake','Car stopped'])
  assert.deepEqual(live.slice(0,3),[7,13,19])
  assert.match(await by('observations').locator('option[value="25"]').textContent(),/Braking started/)
  await click('primary')
  await language('sv')
  await savedReplay()
  const saved=await moments(['Bromsen delvis nedtryckt','Bromsen helt nedtryckt','Du släppte bromsen','Bilen stannade'])
  assert.deepEqual(saved,live)
  await reload()
  for(const level of ['serious','off']){
    await settings(level)
    await start()
    await page.evaluate(()=>{window.trigger(.5);window.advance(6);window.trigger(0);window.advance()})
    assert.equal(await by('road-caption').locator('.drive-action').textContent(),'')
    assert.doesNotMatch(await text('description'),/Hold the brake|Press the brake/)
    assert.match(await text('description'),/Braking distance/)
    await click('primary')
    await click('leave')
  }
  return {live,saved}
}
