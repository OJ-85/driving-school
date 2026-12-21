import assert from 'node:assert/strict'
import {replayBrowser} from './replay-browser.mjs'

// Two identical drives put the same findings in two reports and in the lesson plan.
export default async function progressReturn(page,base) {
  const {by,click,ready,language,reload}=await replayBrowser(page)
  const picker=by('history-drive')
  const events=by('saved-events').locator('button')
  const observations=by('plan-observations').locator('button')
  await page.goto(base+'?seed=fixed')
  await ready()
  await by('exercise').selectOption('koivula-right')
  for(let n=0;n<2;n++){
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await click('primary')
    await page.evaluate(()=>{
      window.advance()
      window.dispatchEvent(new KeyboardEvent('keydown',{code:'ArrowUp',bubbles:true}))
      for(let i=0;i<120 && document.getElementById('review').hidden;i++)window.advance(8)
      window.dispatchEvent(new KeyboardEvent('keyup',{code:'ArrowUp',bubbles:true}))
    })
    await by('review').waitFor()
    await page.waitForFunction(()=>document.getElementById('history-save-status').hidden,null,{polling:25})
  }
  await reload()

  async function visit(control,{removeRecording,removeReport,moveFocus=false}={}){
    await control.press('Enter')
    await by('replay-tools').waitFor()
    const tick=Number(await by('timeline').inputValue())
    if(removeRecording || removeReport)await page.evaluate(({removeRecording,removeReport})=>new Promise((resolve,reject)=>{
      const open=indexedDB.open('ajovuoro')
      open.onerror=()=>reject(open.error)
      open.onsuccess=()=>{
        const db=open.result,tx=db.transaction(['drive-reports','drive-replays'],'readwrite')
        tx.objectStore('drive-replays').delete(removeRecording ?? removeReport)
        if(removeReport)tx.objectStore('drive-reports').delete(removeReport)
        tx.oncomplete=()=>{db.close();resolve()}
        tx.onabort=()=>reject(tx.error)
      }
    }),{removeRecording,removeReport})
    if(moveFocus)await page.evaluate(()=>{
      // Move away as soon as the drive list loads, before translation reads the recording.
      const content=document.getElementById('history-content')
      new MutationObserver((_,observer)=>{
        if(content.hidden)return
        observer.disconnect()
        if(!document.getElementById('saved-events').childElementCount)
          document.getElementById('history-drive').focus()
      }).observe(content,{attributes:true,attributeFilter:['hidden']})
    })
    await by('primary').press('Enter')
    await by('history-content').waitFor()
    return tick
  }
  async function focused(control){
    await control.waitFor({timeout:4000})
    const state=await control.evaluate(el=>{
      window.advance()
      const box=el.getBoundingClientRect()
      const visible=y=>el.contains(document.elementFromPoint(box.left+box.width/2,y))
      return {focus:el===document.activeElement,top:visible(box.top+2),bottom:visible(box.bottom-2)}
    })
    assert.deepEqual(state,{focus:true,top:true,bottom:true},control+' '+JSON.stringify(state))
  }
  const results=[]
  for(const [locale,width] of [['fi',320],['sv',800],['en',390]]){
    await page.setViewportSize({width,height:520})
    await language(locale)
    await click('open-history')
    await events.first().waitFor()
    const [latest,older]=await picker.locator('option').evaluateAll(rows=>rows.map(row=>row.value))
    assert.ok(older && older!==latest)
    await picker.selectOption(older)
    await events.nth(1).waitFor({timeout:3000})
    const title=await events.nth(1).textContent()
    const tick=await visit(events.nth(1))
    await focused(events.nth(1))
    assert.equal(await picker.inputValue(),older)
    assert.equal(await events.nth(1).textContent(),title)
    await page.keyboard.press('Shift+Tab')
    await page.keyboard.press('Tab')
    await focused(events.nth(1))

    const summary=by('instructor-plans').locator('summary')
    if(!await by('instructor-plans').evaluate(el=>el.open))await summary.press('Enter')
    await by('plan-lesson').selectOption('5')
    await observations.nth(1).waitFor({timeout:3000})
    const planTick=await visit(observations.nth(1))
    await focused(observations.nth(1))
    assert.equal(await picker.inputValue(),latest)
    assert.equal(await by('plan-lesson').inputValue(),'5')
    assert.equal(planTick,tick)
    if(locale==='sv'){
      await visit(events.nth(1),{moveFocus:true})
      await events.nth(1).waitFor()
      await focused(picker)
    }
    if(locale==='en'){
      // Another tab removes the older example. The finding still exists but is no longer recurring.
      await visit(observations.nth(1),{removeReport:older})
      await focused(events.nth(1))
      assert.equal(await observations.count(),0)
      assert.equal(await picker.inputValue(),latest)
      await visit(events.nth(1),{removeRecording:latest})
      await focused(by('saved-events').locator('li').nth(1))
      assert.ok(await by('history-backup').isVisible())
      assert.ok(await by('history-replay').isHidden())
    }
    await page.keyboard.press('Escape')
    await by('history').waitFor({state:'hidden'})
    results.push({locale,width,tick,planTick})
  }
  return results
}
