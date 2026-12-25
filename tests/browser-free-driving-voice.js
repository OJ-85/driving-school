async root => {
  const ctx=await root.context().browser().newContext()
  try {
    await ctx.addInitScript(()=>{
      let time=0, pending=[]
      window.requestAnimationFrame=callback=>pending.push(callback)
      window.advanceFree=n=>{
        for(let i=0;i<n;i++) {
          time+=1000/60+0.000001
          const work=pending; pending=[]
          work.forEach(fn=>fn(time))
        }
      }
      window.freeSpeech=[]
      const start=AudioBufferSourceNode.prototype.start
      AudioBufferSourceNode.prototype.start=function(...args) {
        if (!this.loop) {
          const samples=this.buffer.getChannelData(0)
          if (samples.some(sample=>Math.abs(sample)>0.01)) window.freeSpeech.push(document.getElementById('description').textContent)
        }
        return start.apply(this,args)
      }
    })
    const page=await ctx.newPage(), requests=[]
    page.on('request',req=>{if(req.url().includes('.mp3')) requests.push(decodeURIComponent(req.url()))})
    const field=id=>page.locator('#'+id)
    const click=id=>field(id).evaluate(node=>node.click())
    const step=n=>page.evaluate(n=>window.advanceFree(n),n)
    const heard=async (count,street)=>{
      await page.waitForFunction(({count,street})=>window.freeSpeech.length===count && window.freeSpeech.at(-1).includes(street),{count,street},{polling:25})
    }
    await page.goto(root.url())
    await field('startup').waitFor({state:'hidden'})
    // Long fast-forwarded free drives: low graphics keeps the software renderer inside the time limit.
    await click('open-settings')
    await field('graphics-quality').selectOption('low')
    await page.locator('#settings form[method="dialog"] button').evaluate(node=>node.click())
    await click('free-mode')
    await field('free-destination').selectOption('1')
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await field('primary').focus()
    await page.keyboard.press('Enter')
    await step(3)
    await heard(1,'vasemmalle Torikadulle')
    const strip=field('road-caption'), line=strip.locator('.caption-text')
    if (!await strip.isVisible() || await line.innerText()!=='Käänny seuraavasta risteyksestä vasemmalle Torikadulle.') throw Error('Road caption does not match the first spoken turn')
    await step(150) // Let the car from the right clear the first junction.
    await page.keyboard.down('ArrowUp')
    await step(560)
    await page.keyboard.up('ArrowUp')
    await heard(2,'vasemmalle Kirjastokadulle')
    if (await line.textContent()!=='Käänny seuraavasta risteyksestä vasemmalle Kirjastokadulle.') throw Error('Road caption did not follow the reroute')
    if (!requests.some(url=>url.includes('left-Torikatu')) || !requests.some(url=>url.includes('left-Kirjastokatu'))) throw Error('Wrong street recording after the missed turn')
    await step(12)
    await click('primary')
    await click('leave')

    // Try both ways to silence guidance while keeping the route and drive available.
    await click('free-mode')
    await field('free-destination').selectOption('0')
    await click('primary')
    await step(6)
    await field('description').filter({hasText:'Nykyinen katu'}).waitFor()
    if (await strip.isVisible()) throw Error('Road caption showed guidance without a destination')
    await click('primary')
    await click('leave')
    await click('open-settings')
    await field('sound-navigation').evaluate(node=>{if(node.checked)node.click()})
    await page.locator('#settings form[method="dialog"] button').evaluate(node=>node.click())
    await click('free-mode')
    await field('free-destination').selectOption('2')
    await click('primary')
    await step(6)
    await field('description').filter({hasText:'oikealle Torikadulle'}).waitFor()
    if (!await strip.isVisible() || await line.innerText()!=='Käänny seuraavasta risteyksestä oikealle Torikadulle.') throw Error('Missing caption for muted guidance')
    await step(370)
    if (await strip.isVisible()) throw Error('A stationary car kept repeating the same turn caption')
    await click('primary')
    await step(1)
    if (await strip.isVisible()) throw Error('Caption stayed visible while paused')
    await click('primary')
    await step(6)
    if (!await strip.isVisible() || await line.innerText()!=='Käänny seuraavasta risteyksestä oikealle Torikadulle.')
      throw Error('Resuming did not restore the current muted turn caption')
    await step(370)
    if (await strip.isVisible()) throw Error('Resumed caption did not expire')
    if (await page.evaluate(()=>window.freeSpeech.length)!==2 || requests.length!==2) throw Error('Unexpected repeated or muted speech')
    return {decodedPrompts:2,rerouted:true,mutedCaptions:true,noDestination:true,resumedCaption:true}
  } finally { await ctx.close() }
}
