// Exercise the four observations in both serviceable and faulty cars using mobile controls.
async root => {
  const evidence = new Map()
  for (const [seed,condition] of [[0,'sound'],[60,'fault']]) {
    const ctx = await root.context().browser().newContext({viewport:{width:390,height:844},serviceWorkers:'block'})
    try {
      await ctx.addInitScript(seed=>{
        const original=crypto.getRandomValues.bind(crypto)
        crypto.getRandomValues=values=>values instanceof Uint32Array && values.length===1 ? values.fill(seed) : original(values)
      },seed)
      const page=await ctx.newPage()
      const action=id=>page.locator('[data-cabin="'+id+'"]')
      const detail=page.locator('#inspection-closeup')
      await page.goto(root.url())
      await page.getByLabel('Valitse harjoitus').selectOption('course-technical-inspection')
      await page.locator('#primary').click()
      for(const [index,topic] of ['tyres','lights','coolant','oil'].entries()) {
        await action('inspect-component').waitFor()
        if(!await detail.isHidden()) throw Error('Condition visible before inspection')
        await action('inspect-component').click()
        await detail.waitFor()
        const text=await page.locator('#technical-reading').innerText()
        if(!text.includes((condition==='fault' ? ['pullistuma','pimeä','alapuolella','edelleen'] : ['ehjät','kaksi','välissä','sammuu'])[index])) throw Error('Wrong reading for '+topic)
        const picture=await detail.evaluate(canvas=>canvas.toDataURL())
        if(condition==='sound') evidence.set(topic,picture)
        else if(picture===evidence.get(topic)) throw Error('Fault not shown for '+topic)
        const size=await detail.boundingBox()
        if(!size || size.width<240 || size.x+size.width>391) throw Error('Close-up does not fit the screen')
        await detail.screenshot({path:'test-results/inspection-'+topic+'-'+condition+'.png'})
        await action(condition==='fault'?'hold-component':'approve-component').click()
      }
      await page.locator('#technical-topic').filter({hasText:'Tekninen tarkastus tehty'}).waitFor()
      if(!await detail.isHidden()) throw Error('Stale observation after last decision')
    } finally { await ctx.close() }
  }
  return {components:evidence.size,conditions:2,mobile:true}
}
