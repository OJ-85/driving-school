import assert from 'node:assert/strict'
import catalog from '../src/content/hazard-clips.json' with {type:'json'}

export default async function hazardProgress(page,base) {
  await page.setViewportSize({width:390,height:844})
  await page.addInitScript(()=>{
    let time=0, queue=[]
    window.requestAnimationFrame=fn=>queue.push(fn)
    window.stepClip=ticks=>{
      for(let i=0;i<ticks;i+=8){
        time+=Math.min(8,ticks-i)*1000/60+.000001
        const batch=queue
        queue=[]
        batch.forEach(fn=>fn(time))
      }
    }
  })
  const field=id=>page.locator('#'+id)
  const click=id=>field(id).evaluate(node=>node.click())
  const advance=ticks=>page.evaluate(n=>window.stepClip(n),ticks)
  const ready=()=>page.waitForFunction(()=>!document.documentElement.hasAttribute('data-startup'),null,{polling:25})
  const waitForClip=()=>page.waitForFunction(()=>!document.getElementById('clip-start').disabled,null,{polling:25})
  const changeLanguage=async language=>{
    await click('open-settings')
    await field('settings-language').evaluate((node,value)=>{
      node.value=value
      node.dispatchEvent(new Event('change',{bubbles:true}))
    },language)
    await page.locator('#settings form[method="dialog"] button').evaluate(node=>node.click())
  }
  const expectCount=async count=>{
    await field('history-clips-count').filter({hasText:count+'/'+catalog.length}).waitFor()
    assert.equal(await field('history-clips-bar').getAttribute('value'),String(count))
  }
  await page.goto(base+'?seed=fixed')
  await ready()
  await click('open-history')
  await expectCount(0)
  assert.ok(await field('history-content').isHidden())
  assert.match(await field('history-clip').innerText(),/Koulukatu päivällä/)
  await page.keyboard.press('Escape')

  // Miss the yield at Koivukatu. The school is first in the catalog, but this junction should win.
  await field('history').waitFor({state:'hidden'})
  await field('exercise').evaluate(el=>{
    el.value='koivula-right'
    el.dispatchEvent(new Event('change',{bubbles:true}))
  })
  await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
  await click('primary')
  assert.equal(await field('drive-panel').getAttribute('data-mode'),'drive','Start '+await field('title').textContent())
  await page.keyboard.down('ArrowUp')
  await advance(600)
  await page.keyboard.up('ArrowUp')
  assert.equal(await field('drive-panel').getAttribute('data-mode'),'result','After crossing '+await field('title').textContent())
  await click('open-history')
  await expectCount(0)
  const report=await field('history-drive').inputValue()
  assert.ok(report)
  assert.match(await field('history-clip').innerText(),/Koivukadun risteys/)
  assert.match(await field('history-clips-goal').innerText(),/heikointa/)
  await click('history-clip')
  await waitForClip()
  assert.equal(await field('clip-select').inputValue(),'koivukatu-1')
  assert.equal(await field('clip-leave').innerText(),'Palaa edistymiseen')
  await click('clip-start')
  await click('clip-pause')
  assert.ok(await field('clip-next').isHidden())
  await advance(1)
  await click('clip-pause')
  await advance(130)
  await click('clip-react')
  await advance(180)
  assert.match(await field('clip-result').innerText(),/ajoissa/)
  await field('clip-next').focus()
  await page.keyboard.press('Enter')
  await waitForClip()
  assert.equal(await field('clip-select').inputValue(),'metsatie-1')
  assert.ok(await field('clip-feedback').isHidden())
  assert.equal(await page.evaluate(()=>document.activeElement.id),'clip-select')
  await click('clip-leave')
  await expectCount(1)
  assert.equal(await field('history-drive').inputValue(),report)
  assert.equal(await page.evaluate(()=>document.activeElement.id),'history-clips-title')
  assert.match(await field('history-clip').innerText(),/Koulukatu päivällä/)
  assert.doesNotMatch(await field('history-clips-goal').innerText(),/heikointa/)
  await page.keyboard.press('Escape')
  assert.equal(await field('drive-panel').getAttribute('data-mode'),'result','Lost original drive after returning')
  await click('leave')

  await page.reload()
  await ready()
  for (const [language,title,back] of [['sv','Koulukatu på dagen','Tillbaka till framstegen'],['en','Koulukatu by day','Back to progress']]) {
    await changeLanguage(language)
    await click('open-history')
    await expectCount(1)
    assert.ok((await field('history-clip').innerText()).includes(title))
    await click('history-clip')
    await waitForClip()
    assert.equal(await field('clip-leave').innerText(),back)
    assert.equal(await field('clip-select').inputValue(),'koulukatu-1')
    await click('clip-next')
    assert.equal(await field('clip-select').inputValue(),'metsatie-1')
    await click('clip-leave')
    await expectCount(1)
    await page.keyboard.press('Escape')
  }
  // Fill the rest of the disposable profile with the same keys used by device sync.
  await page.evaluate(ids=>new Promise((resolve,reject)=>{
    const req=indexedDB.open('ajovuoro')
    req.onerror=()=>reject(req.error)
    req.onsuccess=()=>{
      const tx=req.result.transaction('passed-tasks','readwrite')
      for(const id of ids) tx.objectStore('passed-tasks').put(true,'riskiklippi/'+id)
      tx.oncomplete=()=>{req.result.close();resolve()}
      tx.onabort=()=>reject(tx.error)
    }
  }),catalog.slice(2).map(clip=>clip.id))
  await click('open-history')
  await expectCount(catalog.length-1)
  await click('history-clip')
  await waitForClip()
  await field('clip-progress').filter({hasText:'49/50'}).waitFor()
  assert.ok(await field('clip-next').isHidden())
  await click('clip-start')
  await click('clip-pause')
  await advance(1)
  await click('clip-pause')
  await advance(160)
  await click('clip-react')
  await advance(200)
  await click('clip-leave')
  await expectCount(catalog.length)
  assert.ok(await field('history-clip').isHidden())
  assert.match(await field('history-clips-goal').innerText(),/every clip/)
  await page.keyboard.press('Escape')
  await click('open-clips')
  assert.equal(await field('clip-leave').innerText(),'Back to exercises')
  await click('clip-leave')
  assert.ok(await field('history').isHidden())
  return {clips:catalog.length,languages:3}
}
