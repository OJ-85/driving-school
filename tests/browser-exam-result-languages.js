// Run against a production preview with playwright-cli run-code.
async root => {
  const ctx=await root.context().browser().newContext({viewport:{width:390,height:844},serviceWorkers:'block'})
  try{
    await ctx.addInitScript(()=>{
      const draw=crypto.getRandomValues.bind(crypto)
      crypto.getRandomValues=a=>a instanceof Uint32Array && a.length===1 ? a.fill(60) : draw(a)
    })
    const page=await ctx.newPage()
    const field=id=>page.locator('#'+id)
    const has=(id,text)=>field(id).filter({hasText:text}).waitFor()
    const language=async code=>{
      await field('open-settings').click()
      await field('settings-language').selectOption(code)
      await page.locator('#settings form[method="dialog"] button').click()
    }
    const finishForms=async(id,answers)=>{
      const fields=field(id).locator('select')
      for(const [i,value] of answers.entries()) await fields.nth(i).selectOption(value)
      await field(id).locator('button').click()
    }

    await page.goto(root.url())
    await language('sv')
    await field('exam-mode').click()
    await field('exam-format').selectOption('full')
    await page.evaluate(() => {
      const put = IDBObjectStore.prototype.put
      window.restoreExamStorage = () => { IDBObjectStore.prototype.put = put }
      IDBObjectStore.prototype.put = function(value,...keys) {
        if (this.name === 'exam-replays' && Array.isArray(keys[0])) throw new DOMException('Simulated quota limit','QuotaExceededError')
        return put.call(this,value,...keys)
      }
    })
    await field('primary').click()
    for(const action of ['inspect-component','approve-component','finish']){
      await page.locator('[data-cabin="'+action+'"]').click()
    }
    await has('stage','Fullständigt körprov')
    await has('title','Bedöm din egen körning')
    if (await field('exam-evidence').isVisible() || await field('exam-next-practice').isVisible()) throw Error('Feedback revealed before reflection')
    await field('self-assessment').getByLabel('Fordonshantering',{exact:true}).selectOption('2')
    await language('en')
    if(await field('self-assessment').getByLabel('Vehicle handling',{exact:true}).inputValue()!=='2') throw Error('Language change discarded a rating')
    await finishForms('self-assessment',['2','unsure','4','5'])
    await has('title','Driving test failed')
    await has('description','You approved a faulty component for use.')
    await has('description','Route:')
    await has('exam-grades','Unable to assess')
    await has('exam-practice-packs','Incomplete pre-drive inspection')
    await has('exam-runs','fault approved for driving')
    await has('exam-evidence','What to practise')
    await has('exam-next-practice','Vehicle condition check')
    if (!await field('exam-evidence').locator('li span[lang="en"]').count()) throw Error('Missing inspection advice in English')
    await language('sv')
    await has('title','Underkänt körprov')
    await has('exam-grades','Kan inte bedöma')
    await has('exam-practice-packs','Ofullständig kontroll före start')
    await has('exam-next-practice','Teknisk kontroll av bilen')
    await field('open-history').click()
    await has('exam-history-title','Tidigare körprov')
    await has('exam-readiness','Godkända körprov i följd · 0/3')
    await has('history-exam-summary','Du godkände en defekt komponent')
    await has('history-exam-runs','Kontroll före körprovet')
    const storageState = () => page.evaluate(async () => {
      const db = await new Promise(resolve => { const r = indexedDB.open('ajovuoro'); r.onsuccess = () => resolve(r.result) })
      const tx = db.transaction(['exam-replays','exam-attempts'])
      const count = tx.objectStore('exam-replays').count(), attempts = tx.objectStore('exam-attempts').getAll()
      await new Promise(resolve => { tx.oncomplete = resolve })
      db.close()
      return {count:count.result,answered:!!attempts.result[0]?.answers}
    })
    const failed = await storageState()
    if (failed.count !== 0 || !failed.answered) throw Error('Partial stage archive or lost grades after quota failure')
    await field('saved-exam-run-0').click()
    await field('timeline').waitFor()
    await page.evaluate(() => window.restoreExamStorage())
    await field('primary').click()
    await page.waitForFunction(() => document.activeElement?.id === 'saved-exam-run-0')
    if ((await storageState()).count !== 2) throw Error('Recording was not recovered after storage became available')
    const advice = await field('exam-evidence').textContent()
    if (!advice.includes('Utvecklingsområden') || await field('history-exam-evidence').textContent() !== advice) throw Error('Exam history changed the evidence')
    await field('history-practice-packs').locator('button').click()
    if(await field('exercise-pack').inputValue()!=='inspection') throw Error('Wrong practice pack')
    await has('exercise-pack','Ofullständig kontroll före start')

    // Restore an unanswered attempt, an older short-format record and a three-pass streak.
    await page.evaluate(async()=>{
      const db=await new Promise((ok,fail)=>{
        const req=indexedDB.open('ajovuoro')
        req.onsuccess=()=>ok(req.result)
        req.onerror=()=>fail(req.error)
      })
      const tx=db.transaction('exam-attempts','readwrite'), store=tx.objectStore('exam-attempts')
      const req=store.getAll()
      req.onsuccess=()=>{
        const original=req.result[0]
        if(!original?.answers) throw Error('Missing completed live test')
        const base={...original,reason:null,practicePacks:[],route:undefined,kind:undefined,evidence:undefined,practiceId:undefined}
        for(let i=1;i<=3;i++) store.put({...base,id:'pass-'+i,endedAt:original.endedAt+i})
        store.put({...base,id:'unanswered',endedAt:original.endedAt+4,answers:undefined})
        store.put({...base,id:'old',endedAt:1,reason:'Vanha arvio',route:{seed:4,description:'Alkuperäinen reitti'}})
      }
      await new Promise((ok,fail)=>{tx.oncomplete=ok;tx.onabort=()=>fail(tx.error)})
      db.close()
    })
    await page.reload()
    await language('en')
    await field('open-history').click()
    await has('exam-readiness','Complete your outstanding self-assessment')
    if(await field('history-exam-detail').isVisible()) throw Error('Result revealed before reflection')
    if(await field('history-exam-replay-status').textContent()) throw Error('Recording status revealed before reflection')
    await has('history-exam','Short driving test · Self-assessment pending')
    await finishForms('history-reflection',['unsure','3','4','5'])
    await has('exam-readiness','3/3 · Target reached')
    await has('history-exam-summary','You completed the whole driving test.')
    await has('history-exam-grades','Unable to assess')
    await field('history-exam').selectOption('old')
    await has('history-exam-summary','Vanha arvio')
    await has('history-exam-replay-status','This browser has no recording')
    if (await field('history-exam-stages').isVisible()) throw Error('Legacy exam acquired a replay')
    if (await field('history-exam-evidence').isVisible()) throw Error('Legacy exam acquired evidence')
    await has('history-exam-summary','Alkuperäinen reitti')
    if(await field('history-exam-summary').locator('span[lang="fi"]').count()!==2) throw Error('Legacy evidence lost its language')
    return {fullTest:true,switchedWithRatings:true,practicePack:true,archivedReflection:true,streak:3,legacyEvidence:true}
  }finally{await ctx.close()}
}
