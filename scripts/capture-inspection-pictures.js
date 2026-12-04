// Run against the simulator with playwright-cli. Capture the canvas at its native resolution.
async root => {
  const files=[]
  for(const language of ['fi','sv','en']){
    for(const [seed,condition] of [[0,'sound'],[60,'fault']]){
      const ctx=await root.context().browser().newContext({viewport:{width:980,height:850},serviceWorkers:'block'})
      try {
        await ctx.addInitScript(seed=>{
          const draw=crypto.getRandomValues.bind(crypto)
          crypto.getRandomValues=values=>values instanceof Uint32Array && values.length===1 ? values.fill(seed) : draw(values)
        },seed)
        const page=await ctx.newPage(), action=id=>page.locator('[data-cabin="'+id+'"]')
        await page.goto(root.url())
        await page.locator('#exercise').selectOption('course-technical-inspection')
        if(language!=='fi'){
          await page.locator('#open-settings').click()
          await page.locator('#settings-language').selectOption(language)
          await page.locator('#settings form[method="dialog"] button').click()
        }
        await page.locator('#primary').click()
        for(const topic of ['tyres','lights','coolant','oil']){
          await action('inspect-component').click()
          const canvas=page.locator('#inspection-closeup')
          await canvas.waitFor()
          if(language==='fi' || topic==='tyres' || topic==='oil'){
            const suffix=language==='fi'?'':'-'+language
            const filename='kuva-inspection-'+topic+'-'+condition+suffix+'.webp'
            const download=page.waitForEvent('download')
            await canvas.evaluate((node,name)=>{
              const link=document.createElement('a')
              link.href=node.toDataURL('image/webp',0.93)
              link.download=name
              link.click()
            },filename)
            await (await download).saveAs('src/art/theory/'+filename)
            files.push(filename)
          }
          await action(condition==='fault'?'hold-component':'approve-component').click()
        }
      } finally {await ctx.close()}
    }
  }
  return files
}
