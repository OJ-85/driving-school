async root => {
  const context=await root.context().browser().newContext({viewport:{width:1000,height:760}})
  try {
    await context.addInitScript(()=>{
      let queue=[], time=0
      window.requestAnimationFrame=fn=>queue.push(fn)
      window.framesForDrive=count=>{
        // Simulate at 60 Hz with up to six physics steps per rendered frame.
        while (count>0) {
          const steps=Math.min(count,6)
          count-=steps
          time+=steps*1000/60+0.000001
          const current=queue
          queue=[]
          current.forEach(fn=>fn(time))
        }
      }
    })
    const page=await context.newPage()
    page.setDefaultTimeout(20000)
    const ready=()=>page.waitForFunction(()=>!document.documentElement.dataset.startup,null,{polling:25})
    const click=id=>page.locator('#'+id).evaluate(el=>el.click())
    const frames=n=>page.evaluate(n=>window.framesForDrive(n),n)
    const result=async title=>{
      if (await page.locator('#feedback-title').innerText()!==title) throw Error('Unexpected outcome: '+await page.locator('#feedback-title').innerText())
      await page.waitForFunction(()=>document.getElementById('history-save-status').hidden,null,{polling:25})
    }
    await page.goto(root.url())
    await ready()
    await click('open-kallio-map')
    await click('open-kallio-drive')
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    if (await page.locator('#exercise').inputValue()!=='helsinki-kallio-v1-church-approach') throw Error('Map did not select the exercise')
    await click('primary')
    await frames(2)
    if (!await page.locator('#kallio-drive-credit').isVisible() || await page.locator('#district-city').innerText()!=='Helsinki') throw Error('Missing Helsinki drive attribution')
    await page.keyboard.down('ArrowUp')
    await frames(220)
    await page.keyboard.up('ArrowUp')
    await frames(367)
    await page.keyboard.down('ArrowDown')
    await frames(65)
    await page.keyboard.up('ArrowDown')
    await result('Pysähdyit ruutuun')
    await click('primary')
    await frames(2)
    await page.keyboard.down('ArrowUp')
    await page.keyboard.down('d')
    await frames(220)
    await page.keyboard.up('d')
    await page.keyboard.up('ArrowUp')
    await result('Osuma reunakiveen')
    await click('review')
    await click('jump')
    const tick=Number(await page.locator('#timeline').inputValue())
    if (!tick || tick!==Number(await page.locator('#timeline').getAttribute('max'))) throw Error('Wrong collision frame')
    await page.reload()
    await ready()
    await click('open-history')
    const savedContact=page.locator('#saved-events button').filter({hasText:'Osuma reunakiveen'})
    await savedContact.waitFor()
    await savedContact.evaluate(button=>button.click())
    await page.waitForFunction(()=>document.getElementById('drive-panel').dataset.mode==='replay',null,{polling:25})
    if (Number(await page.locator('#timeline').inputValue())!==tick || !await page.locator('#kallio-drive-credit').isVisible()) throw Error('Archived Helsinki collision did not restore')
    return {cleanStop:true,archivedContactTick:tick}
  } finally { await context.close() }
}
