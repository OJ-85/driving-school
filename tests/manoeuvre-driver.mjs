import {replayBrowser} from './replay-browser.mjs'

export async function driveManoeuvre(page,base,exercise,keys) {
  const browser=await replayBrowser(page)
  const {by,ready,click}=browser
  await page.setViewportSize({width:390,height:844})
  await page.goto(base+'?seed=fixed')
  await ready()
  async function start(level){
    await click('open-settings')
    await by('settings-language').selectOption('en')
    if(level==='all')await by('graphics-quality').selectOption('low')
    await page.locator('summary[data-media-text="instructor"]').evaluate(n=>{if(!n.parentElement.open)n.click()})
    await by('instructor-level').selectOption(level)
    if(level==='all'){
      await page.locator('#keyboard-panel summary').evaluate(n=>{if(!n.parentElement.open)n.click()})
      for(const [name,letter] of Object.entries(keys))await by('binding-'+name).selectOption('Key'+letter)
    }
    await page.locator('#settings form[method=dialog] button').evaluate(n=>n.click())
    await by('exercise').selectOption(exercise)
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await click('primary')
    await page.evaluate(()=>window.advance())
  }
  await start('all')
  const actions=await page.evaluate(keys=>{
    const el=id=>document.getElementById(id)
    const gl=document.querySelector('canvas').getContext('webgl2')
    const strip=el('road-caption'),action=strip.querySelector('.drive-action')
    const held=new Set(),pending=[],seen=[]
    function key(letter,on){
      if(held.has(letter)===on)return
      if(on)held.add(letter)
      else held.delete(letter)
      window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code:'Key'+letter,bubbles:true}))
    }
    for(let i=0;i<400 && el('review').hidden;i++){
      const cue=action.textContent,box=action.getBoundingClientRect()
      if(strip.hidden || !cue || !el('description').textContent.startsWith(cue) ||
        !box.height || box.top<0 || box.left<0 || box.right>innerWidth || box.bottom>innerHeight)
        throw Error('Missing or clipped controls '+el('description').textContent)
      if(seen.at(-1)!==cue)seen.push(cue)
      // Read every 100 ms and react 400 ms later. No speedometer or state shortcuts.
      pending.push(cue)
      const delayed=pending.length>4 ? pending.shift() : ''
      for(const letter of Object.values(keys))key(letter,delayed.includes('('+letter+')'))
      window.advance(6)
      if(i%24===0)gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
    }
    for(const letter of held)key(letter,false)
    if(gl.isContextLost() || el('review').hidden)throw Error('Manoeuvre unfinished '+pending)
    return seen
  },keys)
  return {...browser,start,actions}
}
