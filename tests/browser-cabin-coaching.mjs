import assert from 'node:assert/strict'
import {replayBrowser} from './replay-browser.mjs'

const labels={
  fi:['Istuinkorkeus','Vasen sivupeili (Välilyönti)','Taustapeili (M)','Oikea sivupeili (L)','Istuinkorkeus muuttui.'],
  sv:['Sitthöjd','Vänster sidospegel (Mellanslag)','Innerbackspegel (M)','Höger sidospegel (L)','Sitthöjden ändrades.'],
  en:['Seat height','Left side mirror (Space)','Interior mirror (M)','Right side mirror (L)','The seat height changed.'],
}

export default async function cabinCoaching(page,base) {
  const {by,text,ready,click,savedReplay}=await replayBrowser(page)
  await page.setViewportSize({width:390,height:844})
  const action=by('road-caption').locator('.drive-action')
  const button=id=>page.locator('[data-cabin="'+id+'"]')
  const step=()=>page.evaluate(()=>window.advance())
  async function press(id){
    await button(id).press('Enter')
    await step()
  }
  async function look(key){
    await page.keyboard.down(key)
    await step()
    await page.keyboard.up(key)
    await step()
  }
  async function expectAction(value){
    const cue=await action.textContent()
    assert.equal(cue,value)
    assert.ok((await text('description')).startsWith(cue))
    assert.equal(await by('description').getAttribute('role'),'status')
    assert.ok(await action.isVisible())
    const box=await action.boundingBox()
    assert.ok(box.width>0 && box.x>=0 && box.x+box.width<=390)
  }
  async function start(lang,level='all',exercise='course-inspection'){
    await page.goto(base)
    await ready()
    await click('open-settings')
    await by('settings-language').selectOption(lang)
    await page.locator('#settings summary[data-media-text="instructor"]').evaluate(n=>{if(!n.parentElement.open)n.click()})
    await by('instructor-level').selectOption(level)
    await page.locator('#keyboard-panel summary').evaluate(n=>{if(!n.parentElement.open)n.click()})
    for(const [mirror,code] of [['left','Space'],['center','KeyM'],['right','KeyL']])
      await by('binding-mirror-'+mirror).selectOption(code)
    await page.locator('#settings form[method=dialog] button').evaluate(n=>n.click())
    await by('exercise').selectOption(exercise)
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await click('primary')
    await step()
  }
  const replays=[]
  for(const [lang,[seat,left,center,right,reset]] of Object.entries(labels)){
    await start(lang)
    await look('Space')
    const heights=await Promise.all(['low','middle','high'].map(height=>button('seat-'+height).textContent()))
    await expectAction(seat+' · '+heights.join(' / '))
    await press('seat-low')
    await expectAction(await button('door').textContent())
    await press('door')
    await expectAction(await button('belt').textContent())
    await press('belt')
    await expectAction(left)
    await look('Space')
    await expectAction(center)
    await press('seat-low')
    await expectAction(center)
    await press('seat-high')
    await expectAction(left)
    for(const id of ['description','cabin-mirrors'])assert.ok((await text(id)).includes(reset))
    await look('Space')
    await expectAction(center)
    await look('m')
    await expectAction(right)
    await look('l')
    await expectAction(await button('finish').textContent())
    assert.ok(!(await text('cabin-mirrors')).includes(reset))
    await press('finish')
    assert.equal(await by('description').getAttribute('role'),null)
    assert.equal(await text('rule-events'),'')
    await savedReplay()
    async function jump(key,count){
      await by('junction-guide').locator('[data-moment="'+key+'"]').evaluate(n=>{n.click();window.advance()})
      assert.ok((await text('shared-reading')).includes(count+'/3'))
      return Number(await by('timeline').inputValue())
    }
    const change=await jump('seat',0)
    assert.ok((await text('junction-phase')).includes(reset))
    const a=await jump('mirror-left',1),b=await jump('mirror-center',2),c=await jump('mirror-right',3)
    assert.ok(change<a && a<b && b<c)
    replays.push({lang,change,a,b,c})
  }
  for(const level of ['serious','off']){
    await start('en',level)
    await press('seat-high')
    assert.equal(await by('description').getAttribute('role'),null)
    assert.equal(await action.textContent(),'')
    assert.doesNotMatch(await text('description'),/Adjust the seat/)
  }
  await start('en','all','course-technical-inspection')
  assert.equal(await by('description').getAttribute('role'),null)
  assert.equal(await action.textContent(),'')
  return replays
}
