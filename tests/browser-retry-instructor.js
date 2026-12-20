async root=>{
  const ctx=await root.context().browser().newContext({serviceWorkers:'block'})
  try {
    await ctx.addInitScript(()=>{
      let time=0,pending=[]
      window.requestAnimationFrame=fn=>pending.push(fn)
      window.advanceSchoolRetry=(ticks=1)=>{
        do {
          const n=Math.min(8,ticks)
          time+=n*1000/60+0.000001
          const work=pending; pending=[]
          work.forEach(fn=>fn(time))
          ticks-=n
        } while(ticks>0)
      }
    })
    const page=await ctx.newPage()
    const field=id=>page.locator('#'+id)
    const click=id=>field(id).evaluate(node=>node.click())
    const advance=n=>page.evaluate(n=>window.advanceSchoolRetry(n),n)
    const next=()=>page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await page.goto(root.url())
    await field('startup').waitFor({state:'hidden'})
    await field('exercise').selectOption('koivula-school-zone')
    await next()
    await click('primary')
    await advance(1)
    await page.keyboard.down('ArrowUp')
    await advance(450)
    await page.keyboard.up('ArrowUp')
    await field('review').waitFor()
    const retry=field('rule-events').locator('button[aria-describedby]')
    if(await retry.count()!==4) throw Error('Expected three speed zones and the school gate')
    await retry.last().evaluate(node=>node.click())
    if(!(await field('description').textContent()).includes('2,2 s')) throw Error('Wrong school handover')
    const remark=field('instructor-remark')
    const silent=async label=>{
      const text=await remark.textContent()
      if(text) throw Error(label+' · '+text)
    }
    await click('primary')
    await silent('Replayed the warning from the outer zone')
    await advance(1)
    await page.keyboard.down('ArrowUp')
    await advance(9)
    await silent('Warning before the new sign')
    await advance(1)
    const warning=await remark.textContent()
    if(!warning.includes('30 km/h') || warning.includes('40 km/h')) throw Error('Wrong new warning · '+warning)
    await page.keyboard.up('ArrowUp')
    await click('primary')
    await silent('Remark during pause')
    await click('primary')
    if(await remark.textContent()!==warning) throw Error('New warning lost on resume')
    await click('primary')
    await click('open-settings')
    await field('settings-language').selectOption('en')
    await page.locator('#settings form[method="dialog"] button').evaluate(node=>node.click())
    await click('primary')
    const translated=await remark.textContent()
    if(await remark.getAttribute('lang')!=='en'||!translated.includes('30 km/h')||translated.includes('40 km/h'))
      throw Error('Wrong translated warning · '+translated)
    await advance(1)
    const strip=field('road-caption'), line=strip.locator('.caption-text')
    const speaker=strip.locator('.speaker')
    const changeLevel=async (level,language)=>{
      await click('primary')
      await advance(1)
      if(await strip.isVisible()) throw Error('Caption visible during pause')
      await click('open-settings')
      await field('settings-language').selectOption(language)
      if(!await field('instructor-level').isVisible())
        await page.locator('#settings summary[data-media-text="instructor"]').evaluate(node=>node.click())
      await field('instructor-level').selectOption(level)
      await page.locator('#settings form[method="dialog"] button').evaluate(node=>node.click())
      await click('primary')
      await advance(1)
    }
    const activeWarning=async ()=>{
      const tip=await line.textContent()
      if(!await strip.isVisible() || await strip.getAttribute('lang')!=='en' || await speaker.textContent()!=='Instructor' ||
         !tip.includes('30 km/h') || !translated.endsWith(tip) || await remark.textContent()!==translated)
        throw Error('Missing translated instructor caption · '+await strip.textContent())
    }
    await activeWarning()
    for (const [level,language] of [['serious','en'],['off','sv']]) {
      await changeLevel(level,language)
      await silent('Filtered warning after resume')
      if(await strip.getAttribute('lang')!==language || !await strip.isVisible() ||
         await speaker.textContent()!==(language==='en'?'Guidance':'Anvisning') ||
         await line.textContent()!==await field('description').textContent())
        throw Error('Stale caption after choosing '+level+' · '+await strip.textContent())
      await changeLevel('all','en')
      await activeWarning()
    }
    await page.keyboard.down('ArrowUp')
    await advance(320)
    await page.keyboard.up('ArrowUp')
    await field('review').waitFor()
    await click('review')
    const tick=()=>field('timeline').inputValue()
    if(await tick()!=='132') throw Error('Wrong replay start after the school retry')
    await click('jump')
    if(await tick()!=='142') throw Error('Wrong first new school warning')
    return {start:132,firstNew:142,restoredAfterPause:true,translated:true,filteredCaptions:['serious','off']}
  } finally {await ctx.close()}
}
