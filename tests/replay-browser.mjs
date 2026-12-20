import assert from 'node:assert/strict'

// Force the previous close handlers to run after reopening but before IndexedDB resolves.
export async function reopenProgress(page) {
  await page.locator('#history[open]').evaluate(dialog=>new Promise(resolve=>{
    dialog.addEventListener('close',()=>{
      document.getElementById('open-history').click()
      resolve()
    },{capture:true,once:true})
    dialog.close()
  }))
  await page.locator('#history[open]').waitFor({timeout:5000})
}

export async function storeExam(page,attempt,stages) {
  await page.evaluate(async ({attempt,stages})=>{
    const db=await new Promise((ok,fail)=>{
      const open=indexedDB.open('ajovuoro')
      open.onsuccess=()=>ok(open.result)
      open.onerror=()=>fail(open.error)
    })
    const tx=db.transaction(['exam-attempts','exam-replays'],'readwrite')
    tx.objectStore('exam-attempts').put(attempt)
    const replays=tx.objectStore('exam-replays')
    replays.put(stages.map(stage=>stage.summary),attempt.id)
    stages.forEach((stage,i)=>replays.put(stage.replay,[attempt.id,i]))
    await new Promise((ok,fail)=>{tx.oncomplete=ok;tx.onabort=()=>fail(tx.error)})
    db.close()
  },{attempt,stages})
}

export async function resizeOverhead(page,width,height) {
  await page.setViewportSize({width,height})
  // Allow the canvas ResizeObserver to update the projection on our manual clock.
  await page.waitForFunction(()=>{
    window.advance()
    const svg=document.querySelector('#junction-paths svg')
    const box=svg.viewBox.baseVal
    return svg.clientWidth>0 && Math.abs(box.width/box.height-svg.clientWidth/svg.clientHeight)<.005
  },null,{polling:25})
}

export async function overheadMargins(page,width,height,north,south) {
  await resizeOverhead(page,width,height)
  return page.evaluate(([north,south])=>{
    const svg=document.querySelector('#junction-paths svg')
    const rect=svg.getBoundingClientRect(),box=svg.viewBox.baseVal
    const project=z=>rect.top+(z-box.y)*rect.height/box.height
    const caption=document.querySelector('#junction-caption').getBoundingClientRect()
    return {above:project(north)-caption.bottom,below:rect.bottom-project(south),span:box.height}
  },[north,south])
}

export async function replayBrowser(page) {
  await page.setViewportSize({width:800,height:620})
  await page.addInitScript(()=>{
    let time=0,pending=[]
    window.requestAnimationFrame=fn=>pending.push(fn)
    window.advance=(ticks=1)=>{
      time+=ticks*(1000/60+0.000001)
      const callbacks=pending
      pending=[]
      callbacks.forEach(fn=>fn(time))
    }
  })
  const by=id=>page.locator('#'+id)
  const click=id=>by(id).evaluate(node=>node.click())
  const text=id=>by(id).textContent()
  const ready=()=>page.waitForFunction(()=>!document.documentElement.dataset.startup,null,{polling:25})
  async function language(value) {
    await click('open-settings')
    await by('settings-language').selectOption(value)
    await page.locator('#settings form[method=dialog] button').evaluate(node=>node.click())
  }
  async function seek(label,expected) {
    const option=by('observations').locator('option').filter({hasText:label})
    assert.equal(await option.count(),1,await text('observations'))
    const tick=await option.getAttribute('value')
    await by('observations').selectOption(tick)
    await page.evaluate(()=>window.advance())
    assert.equal(await by('timeline').inputValue(),tick)
    assert.match(await text('timestamp'),expected)
    return Number(tick)
  }
  async function reload() {
    await page.waitForFunction(()=>document.getElementById('history-save-status').hidden,null,{polling:25})
    await page.reload()
    await ready()
  }
  async function savedReplay() {
    await reload()
    await click('open-history')
    // History reads IndexedDB before it selects a drive. A DOM click skips visibility checks.
    await by('history-replay').waitFor()
    await click('history-replay')
    await by('replay-tools').waitFor()
  }
  return {by,click,text,ready,language,seek,reload,savedReplay}
}
