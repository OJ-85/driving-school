// Run against a production preview with playwright-cli run-code.
async root => {
  const copy = {
    sv:{title:'Teknisk kontroll av bilen', topics:['Däck','Strålkastare','Kylvätska','Varningslampa för oljetryck'],
      readings:['bula','Två halvljusbilder','mellan markeringarna','slocknar'], hold:'Måste åtgärdas före körning',
      approve:'I kördugligt skick', held:'måste åtgärdas', error:'ett fel godkändes för körning', remedy:'Låt byta', observations:'Observationer och beslut vid kontrollen'},
    en:{title:'Vehicle condition check', topics:['Tyres','Headlights','Coolant','Oil pressure warning light'],
      readings:['bulge','Both dipped beams','between MIN','goes out'], hold:'Repair before driving',
      approve:'Fit for use', held:'repair required', error:'fault approved for driving', remedy:'Have the damaged tyre replaced', observations:'Observations and inspection decisions'},
  }
  for(const locale of ['sv','en']){
    const ctx=await root.context().browser().newContext({viewport:{width:390,height:844},serviceWorkers:'block'})
    try{
      await ctx.addInitScript(()=>{
        const draw=crypto.getRandomValues.bind(crypto)
        crypto.getRandomValues=a=>a instanceof Uint32Array && a.length===1 ? a.fill(4) : draw(a)
      })
      const page=await ctx.newPage(), labels=copy[locale]
      const text=(id,part)=>page.locator('#'+id).filter({hasText:part}).waitFor()
      const action=id=>page.locator('[data-cabin="'+id+'"]')
      const language=async code=>{
        await page.locator('#open-settings').click()
        await page.locator('#settings-language').selectOption(code)
        await page.locator('#settings form[method="dialog"] button').click()
      }
      await page.goto(root.url())
      await page.locator('#exercise').selectOption('course-technical-inspection')
      await language(locale)
      await text('title',labels.title)
      await page.locator('#primary').click()
      for(const id of ['door','seat-middle','belt']) await action(id).click()
      for(const key of ['Digit1','Digit2','Digit3']){
        await page.keyboard.down(key)
        await page.waitForTimeout(100)
        await page.keyboard.up(key)
      }
      const visual=page.locator('#inspection-closeup')
      let tyrePicture
      for(const [i,name] of labels.topics.entries()){
        await text('technical-topic',name)
        if(!await action('finish').isDisabled()) throw Error('Early finish')
        await action('inspect-component').click()
        await text('technical-reading',labels.readings[i])
        if(i===0) tyrePicture=await visual.evaluate(canvas=>canvas.toDataURL())
        if(i===1){
          const other=locale==='en'?'sv':'en'
          await language(other)
          await page.locator('#primary').click()
          await text('technical-reading',copy[other].readings[i])
          await text('technical-log',copy[other].readings[0])
          await language(locale)
          await page.locator('#primary').click()
          await text('technical-reading',labels.readings[i])
        }
        await page.getByRole('button',{name:i===0?labels.hold:labels.approve,exact:true}).click()
      }
      await action('finish').click()
      await text('feedback-body',labels.remedy)
      await page.locator('#review').click()
      const observations=page.getByLabel(labels.observations)
      const event=observations.locator('option').filter({hasText:labels.topics[0]+' · '+labels.held})
      const tick=await event.getAttribute('value')
      await observations.selectOption(tick)
      await text('technical-log',labels.readings[0])
      if(await page.locator('#timeline').inputValue()!==tick || !await action('finish').isDisabled()) throw Error('Wrong replay decision')
      if(await visual.evaluate(canvas=>canvas.toDataURL())!==tyrePicture) throw Error('Decision frame lost its tyre condition')
      await page.reload()
      await page.locator('#open-history').click()
      await page.locator('#history-replay').click()
      await page.getByLabel(labels.observations).selectOption(tick)
      await text('technical-log',labels.readings[0])
      if(await visual.evaluate(canvas=>canvas.toDataURL())!==tyrePicture) throw Error('Archived picture changed')
      await page.reload()
      await page.locator('#exam-mode').click()
      await page.locator('#primary').click()
      await action('inspect-component').click()
      await text('technical-reading',labels.readings[0])
      await visual.waitFor()
      if(await visual.evaluate(canvas=>canvas.toDataURL())!==tyrePicture) throw Error('Exam showed a different tyre condition')
      await page.locator('#ask-examiner').click()
      await text('description',locale==='en'?'Decide whether':'Bedöm')
      await page.locator('#primary').click()
      await page.getByRole('button',{name:labels.approve,exact:true}).click()
      await action('finish').click()
      await page.locator('#self-assessment').waitFor()
      for(const field of await page.locator('#self-assessment select').all()) await field.selectOption('4')
      await page.locator('#self-assessment button').click()
      await text('exam-runs',labels.error)
      const decision = page.locator('#exam-runs ul button').filter({hasText:labels.error})
      await decision.click()
      await page.getByLabel(labels.observations).waitFor()
      await text('rule-events',labels.error)
      const decisionTick = await page.locator('#timeline').inputValue()
      const marker = await page.locator('#observations option').filter({hasText:locale==='en'?'approved for use':'godkänd för körning'}).getAttribute('value')
      if (decisionTick !== marker) throw Error('Inspection replay did not open at the approval decision')
      await page.locator('#primary').click()
      if (!await decision.evaluate(node=>node === document.activeElement)) throw Error('Lost the selected inspection event')
    }finally{await ctx.close()}
  }
  return {languages:['sv','en'],practiceComponents:4,archivedDecision:true,failedExamReplay:true}
}
