import assert from 'node:assert/strict'
import catalog from '../src/content/hazard-clips.json' with {type:'json'}

export async function openDue(page,question,prompt){
  const field=id=>page.locator('#'+id)
  const click=id=>field(id).evaluate(node=>node.click())
  await page.evaluate(id=>new Promise((resolve,reject)=>{
    const open=indexedDB.open('ajovuoro')
    open.onerror=()=>reject(open.error)
    open.onsuccess=()=>{
      const db=open.result, tx=db.transaction('theory-reviews','readwrite')
      tx.objectStore('theory-reviews').put({id,step:0,dueDay:0})
      tx.oncomplete=()=>{db.close();resolve()}
      tx.onabort=()=>reject(tx.error)
    }
  }),question)
  await click('open-theory')
  await field('theory-form').waitFor()
  for(let i=0;i<3;i++){
    if((await field('theory-question').innerText()).startsWith(prompt)) break
    assert.ok(i<2,question+' missing from practice')
    await field('theory-answers').locator('input').first().evaluate(node=>node.click())
    await click('theory-submit')
    await click('theory-next')
  }
}

// Enter a recommended drive from each due question and inspect the local run details.
export default async function practice(page,base) {
  const cases=[
    ['riski-juna-oikealta','Miksi kuljettaja jarruttaa','ratatie-oikealta'],
    ['riski-junan-pera','Junan keula on ohittanut','ratatie-vaunut'],
    ['riski-pysakilta','Mitä pysäkillä seisovan bussin','torikatu-pysakilta'],
    ['riski-risteys','Mikä aiheuttaa välittömän törmäysvaaran','koivukatu-1'],
  ]
  await page.addInitScript(()=>{
    // Make ordinary randomized railway attempts distinguishable from either recording.
    const random=crypto.getRandomValues.bind(crypto)
    crypto.getRandomValues=array=>array instanceof Uint32Array && array.length===1 ? array.fill(4321) : random(array)
  })
  const field=id=>page.locator('#'+id)
  const click=id=>field(id).evaluate(node=>node.click())
  const checkSeed=async (id,seed)=>{
    await click('open-issue')
    const details=await field('issue-context').textContent()
    assert.ok(details.split('\n').includes('Skenaario: '+id),details)
    assert.ok(details.split('\n').includes('Siemen: '+seed),details)
    await page.keyboard.press('Escape')
  }
  for(const [question,prompt,clipId] of cases){
    const clip=catalog.find(c=>c.id===clipId)
    await page.goto(base)
    await page.waitForFunction(()=>!document.documentElement.hasAttribute('data-startup'))
    if(clipId==='koivukatu-1'){
      await field('traffic-density').evaluate(node=>{
        node.value='busy'
        node.dispatchEvent(new Event('change'))
      })
    }
    await openDue(page,question,prompt)
    assert.ok(await field('theory-clip').isHidden())
    await field('theory-answers').locator('input[value="1"]').evaluate(node=>node.click())
    await click('theory-submit')
    await field('theory-drive').waitFor()
    await field('theory-clip').waitFor()
    const feedback=await field('theory-feedback').innerText()
    assert.match(feedback,/Lakiviite tarkistettu 19\.12\.2026/)
    if(question==='riski-pysakilta') assert.match(feedback,/enintään 60 km\/h/)
    await click('theory-clip')
    assert.equal(await field('clip-select').inputValue(),clipId)
    assert.equal(await field('clip-leave').innerText(),'Palaa teoriakysymykseen')
    await click('clip-leave')
    await field('theory-clip').waitFor()
    assert.equal(await field('theory-feedback').innerText(),feedback)
    assert.equal(await page.evaluate(()=>document.activeElement.id),'theory-verdict')
    assert.ok(await field('theory-answers').locator('input[value="1"]').isChecked())
    assert.ok(await field('theory-answers').locator('input').first().isDisabled())
    await click('theory-drive')
    assert.equal(await field('exercise').inputValue(),clip.scenarioId)
    if(clipId==='koivukatu-1') assert.equal(await field('traffic-density').inputValue(),'')
    await page.waitForFunction(()=>!document.getElementById('primary').disabled)
    await click('primary')
    await click('primary')
    assert.equal(await field('drive-panel').getAttribute('data-mode'),'paused')
    await checkSeed(clip.scenarioId,clip.seed)
    await click('leave')
    if(clip.scenarioId==='koivula-railway-train') await checkSeed(clip.scenarioId,4321)
    await click('open-theory')
    assert.ok((await field('theory-question').innerText()).startsWith(prompt))
    assert.ok(await field('theory-feedback').isVisible())
    await click('theory-leave')
  }
  return {questions:cases.length}
}
