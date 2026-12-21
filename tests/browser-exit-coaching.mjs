import assert from 'node:assert/strict'
import {replayBrowser} from './replay-browser.mjs'

const locales={
  fi:['Vasen sivupeili (M)','Vasemman olan yli (L)','Odota ja katso uudelleen'],
  sv:['Vänster sidospegel (M)','Över vänster axel (L)','Vänta och titta igen'],
  en:['Left side mirror (M)','Over the left shoulder (L)','Wait and check again'],
}

export default async function exitCoaching(page,base) {
  const {by,text,ready,click,savedReplay,seek}=await replayBrowser(page)
  await page.setViewportSize({width:390,height:844})
  const action=by('road-caption').locator('.drive-action')
  const button=id=>page.locator('[data-cabin="'+id+'"]')
  const advance=(n=1)=>page.evaluate(n=>{for(let i=0;i<n;i++)window.advance(6)},n)
  async function start(lang,level='all'){
    await page.goto(base)
    await ready()
    await click('open-settings')
    await by('settings-language').selectOption(lang)
    await page.locator('#settings summary[data-media-text="instructor"]').evaluate(n=>{if(!n.parentElement.open)n.click()})
    await by('instructor-level').selectOption(level)
    await page.locator('#keyboard-panel summary').evaluate(n=>{if(!n.parentElement.open)n.click()})
    for(const [name,letter] of [['parkingBrake','P'],['mirror-left','M'],['shoulder-left','L']])
      await by('binding-'+name).selectOption('Key'+letter)
    await page.locator('#settings form[method=dialog] button').evaluate(n=>n.click())
    await by('exercise').selectOption('course-safe-exit')
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await click('primary')
    await advance()
  }
  async function react(expected){
    assert.equal(await action.textContent(),expected)
    assert.ok((await text('description')).startsWith(expected))
    assert.ok(await action.isVisible())
    const box=await action.boundingBox()
    assert.ok(box.width>0 && box.x>=0 && box.x+box.width<=390)
    const panel=await by('description').boundingBox()
    assert.ok([box,panel].some(b=>b.y>=0 && b.y+b.height<=844),expected+' '+JSON.stringify([box,panel]))
    await advance(4)
  }
  async function press(id){
    await react(await button(id).textContent())
    await button(id).press('Enter')
    await advance()
  }
  async function look(key,label,wait){
    await react(label)
    await page.keyboard.down(key)
    await advance()
    if(wait){
      await react(wait+' · '+label)
      await action.evaluate((node,label)=>{
        for(let i=0;i<60 && node.textContent.endsWith(label);i++)window.advance(6)
      },label)
      await advance(4)
    }
    await page.keyboard.up(key)
    await advance()
  }
  const replays=[]
  for(const [lang,[mirror,shoulder,wait]] of Object.entries(locales)){
    await start(lang)
    await react(await button('parking-brake').textContent()+' (P)')
    assert.equal(await by('description').getAttribute('role'),'status')
    await page.keyboard.press('p')
    await advance()
    await press('stop-engine')
    await look('m',mirror,wait)
    await look('l',shoulder,wait)
    await look('m',mirror)
    await look('l',shoulder)
    await press('open-driver-door')
    await press('leave-vehicle')
    assert.equal(await text('rule-events'),'')
    await savedReplay()
    const marks=[]
    for(const id of ['bike','mirror-left','shoulder-left','door','left']){
      const marker=by('junction-guide').locator('[data-moment="'+id+'"]')
      await marker.evaluate(node=>{node.click();window.advance()})
      assert.equal(await marker.getAttribute('aria-current'),'time')
      marks.push(Number(await by('timeline').inputValue()))
    }
    assert.ok(marks.every((tick,i)=>!i || tick>marks[i-1]),marks.join(','))
    if(lang==='en'){
      const brake=await seek('Parking brake applied',/Parking brake applied/)
      const engine=await seek('Engine off',/Engine off/)
      assert.ok(brake<engine && engine<marks[0])
    }
    replays.push({lang,marks})
  }
  for(const level of ['serious','off']){
    await start('en',level)
    assert.equal(await action.textContent(),'')
    assert.equal(await by('description').getAttribute('role'),null)
  }
  return replays
}
