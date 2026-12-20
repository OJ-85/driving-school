// Drive with real keyboard input, using only the visible Finnish lesson cues.
async root => {
  const page=await root.context().browser().newPage()
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  try {
    page.setDefaultTimeout(15000)
    // Use real key events, but give the learner a repeatable half second
    // between seeing the brake cue and releasing the accelerator.
    await page.addInitScript(()=>{
      let time=0,pending=[]
      window.requestAnimationFrame=fn=>pending.push(fn)
      window.advancePractice=(ticks=1)=>{
        time+=ticks*(1000/60+0.000001)
        const callbacks=pending
        pending=[]
        callbacks.forEach(fn=>fn(time))
      }
    })
    await page.goto(root.url())
    await page.waitForFunction(()=>!document.documentElement.dataset.startup,null,{polling:25})
    await page.getByLabel('Valitse harjoitus').selectOption({ label: 'Liikkeellelähtö ja peruutus' })
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    const click=button=>button.evaluate(node=>node.click())
    await click(page.getByRole('button', { name: 'Aloita harjoitus' }))
    const frame=()=>page.evaluate(()=>window.advancePractice())
    await frame()
    const gear = page.locator('#gear')
    const cue = hasText => page.evaluate(expected=>{
      const description=document.getElementById('description')
      for(let i=0;i<180;i++){
        if(description.textContent.includes(expected)) return
        window.advancePractice(4)
      }
      throw Error('Expected '+expected+' during '+description.textContent)
    },hasText)
    const driveToStop = async () => {
      await page.keyboard.up('ArrowDown')
      await page.keyboard.down('ArrowUp')
      await cue('Jarruta nyt')
      await page.evaluate(()=>{for(const ticks of [8,8,8,6]) window.advancePractice(ticks)})
      await page.keyboard.up('ArrowUp')
      await page.keyboard.down('ArrowDown')
    }
    const shift = async (key, value) => {
      await page.keyboard.down(key)
      await frame()
      await page.keyboard.up(key)
      await gear.filter({ hasText: value }).waitFor()
    }
    await page.keyboard.down('ArrowDown')
    await shift('8', 'D')
    await driveToStop()
    await cue('peilistä')
    await page.keyboard.down('2')
    await cue('olan yli')
    await page.keyboard.up('2')
    await page.keyboard.down('e')
    await cue('valitse R')
    await page.keyboard.up('e')
    await shift('6', 'R')
    await driveToStop()
    await cue('siniseen ruutuun ja valitse')
    await page.keyboard.down('5')
    await frame()
    await page.keyboard.up('5')
    await page.keyboard.up('ArrowDown')
    await page.getByRole('heading', { name: 'Rata suoritettu' }).waitFor()
    if ((await page.locator('#rule-events').textContent()).trim()) throw Error('Unexpected penalty after checking before reversing')
    await click(page.getByRole('button', { name: 'Katso uusinta' }))
    const observations=page.locator('#observations')
    await observations.selectOption(await observations.locator('option').filter({hasText:'Taustapeili'}).first().getAttribute('value'))
    await frame()
    await gear.filter({ hasText: 'D' }).waitFor()
    await page.locator('#mirror-center.selected').waitFor()
    const jump = async name => {
      await click(page.locator('#junction-guide [data-moment^="'+name+'-"]').first())
      await frame()
      return Number(await page.locator('#timeline').inputValue())
    }
    const mirror=Number(await page.locator('#timeline').inputValue())
    const shoulder=await jump('shoulder-right')
    await page.locator('#timestamp').filter({hasText:'Oikean olan yli'}).waitFor()
    const reverse=await jump('gear')
    await click(page.getByRole('button',{name:'Vaihda ohjaamoon'}))
    await frame()
    await gear.filter({ hasText: 'R' }).waitFor()
    if(!(mirror<shoulder && shoulder<reverse)) throw Error('Checks out of order before reverse')
    await click(page.getByRole('button', { name: 'Palaa palautteeseen' }))
    await page.getByLabel('Valitse harjoitus').selectOption({ label: 'Tasa-arvoinen risteys' })
    await page.getByRole('heading', { name: 'Tasa-arvoinen risteys' }).waitFor()
    if(errors.length) throw Error(errors.join(' | '))
    return {mirror,shoulder,reverse,parked:true,returned:true}
  } finally { await page.close() }
}
