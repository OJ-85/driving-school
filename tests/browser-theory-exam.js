async root => {
  const ctx=await root.context().browser().newContext({viewport:{width:390,height:844},serviceWorkers:'block'})
  try {
    await ctx.addInitScript(()=>{Math.random=()=>.41})
    const page=await ctx.newPage(), errors=[]
    page.on('pageerror',err=>errors.push(err.message))
    const click=id=>page.locator('#'+id).click()
    const picker=page.locator('#te-jump')
    const jump=async n=>{
      await picker.selectOption(String(n))
      await click('te-go')
    }
    const ready=()=>page.waitForFunction(()=>!document.documentElement.dataset.startup)
    const assert=(ok,message)=>{if(!ok) throw Error(message)}
    await page.clock.setFixedTime(new Date('2026-12-01T10:00:00Z'))
    await page.goto(root.url())
    await ready()
    await click('open-theory-exam')
    await click('te-start')
    const one=await page.locator('#te-title').innerText()
    const choices=page.locator('#te-answers input')
    await choices.first().check()
    await choices.nth(1).check()
    const selected=await page.locator('#te-answers input:checked').inputValue()
    await click('te-next'); await click('te-prev')
    assert(await page.locator('#te-answers input:checked').inputValue()===selected,'Revision lost')
    const saved=()=>page.evaluate(()=>JSON.parse(sessionStorage.getItem('ajovuoro.theory-exam.v1')))
    const before=await saved()
    await picker.focus()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowDown')
    assert(await picker.inputValue()==='2' && await picker.evaluate(n=>n===document.activeElement),'Arrow keys left the question list')
    assert(await page.locator('#te-title').innerText()===one && (await saved()).index===0,'Browsing changed the current question')
    await page.keyboard.press('Tab')
    assert(await page.locator('#te-go').evaluate(n=>n===document.activeElement),'Open question missing from tab order')
    await page.keyboard.press('Enter')
    assert(await page.locator('#te-title').evaluate(n=>n===document.activeElement) && (await saved()).index===2,'Destination question did not receive focus')
    assert((await saved()).deadline===before.deadline,'Navigation reset the timer')
    await page.keyboard.press('Tab')
    assert(await choices.first().evaluate(n=>n===document.activeElement),'Answer group unreachable from the question')
    await page.keyboard.press('ArrowDown')
    assert(await choices.nth(1).isChecked(),'Arrow key did not select the next answer')
    await jump(15)
    await page.locator('#te-media img').first().waitFor()
    await jump(65)
    await click('theory-play')
    assert(await page.locator('#theory-play').innerText()==='Tauko','Risk clip failed to start')
    await click('te-leave')
    await page.clock.setFixedTime(new Date('2026-12-01T10:05:00Z'))
    await page.reload(); await ready()
    await click('open-theory-exam')
    assert(await page.locator('#te-clock').innerText()==='Aikaa jäljellä 25:00','Reload reset deadline')
    await jump(0)
    assert(await page.locator('#te-title').innerText()===one && await page.locator('#te-answers input:checked').inputValue()===selected,'Reload lost answers')
    await click('te-finish')
    assert((await page.locator('#te-count').innerText()).includes('68/70'),'Missing unanswered warning')
    await click('te-back')
    const answerAll=key=>page.evaluate(key=>{
      const choices=()=>Array.from(document.querySelectorAll('#te-answers label'))
      const used={}
      for(let i=0;i<70;i++){
        const jump=document.getElementById('te-jump')
        jump.selectedIndex=i
        document.getElementById('te-go').click()
        const prompt=document.getElementById('te-title').textContent
        const options=choices(), chosen=key ? options.find(o=>o.textContent===key[prompt]) : options[0]
        if(!chosen) throw Error('Answer key missing for '+prompt)
        chosen.querySelector('input').click()
        used[prompt]=chosen.textContent
      }
      return used
    },key)
    const key=await answerAll(null)
    await click('te-finish'); await click('te-submit')
    await page.locator('#te-result').waitFor()
    assert((await page.locator('#te-end-reason').innerText()).endsWith('0/70.'),'Completed answers missing')
    const corrections=await page.locator('#te-mistakes li').evaluateAll(rows=>rows.map(li=>({
      prompt:li.querySelector('strong').textContent,
      correct:Array.from(li.querySelectorAll('p')).find(p=>p.textContent.startsWith('Oikea vastaus: ')).textContent.slice('Oikea vastaus: '.length)
    })))
    assert(corrections.length>0,'Expected missed questions')
    const lawLabels=await page.locator('#te-mistakes li a').allTextContents()
    assert(lawLabels.some(label=>label.includes('Lakiviite tarkistettu')),'Missing review date on seasonal or shared-street feedback')
    assert(await page.evaluate(()=>JSON.parse(sessionStorage.getItem('ajovuoro.theory-exam.v1')).ended)==='submitted','Finished exam remained editable')
    await page.waitForFunction(expected=>new Promise((resolve,reject)=>{
      const request=indexedDB.open('ajovuoro')
      request.onerror=()=>reject(request.error)
      request.onsuccess=()=>{
        const db=request.result, tx=db.transaction(['theory-reviews','passed-tasks'])
        const reviews=tx.objectStore('theory-reviews').count(), passed=tx.objectStore('passed-tasks').getAllKeys()
        tx.oncomplete=()=>{
          db.close()
          resolve(reviews.result===expected && passed.result.filter(k=>String(k).startsWith('teoria/')).length===70-expected)
        }
        tx.onabort=()=>reject(tx.error)
      }
    }),corrections.length)
    for(const {prompt,correct} of corrections) key[prompt]=correct
    await click('te-again')
    await answerAll(key)
    await click('te-finish'); await click('te-submit')
    assert(await page.locator('#te-title').innerText()==='Harjoituskoe hyväksytty','Perfect attempt failed')
    const scores=await page.locator('#te-scores li').allTextContents()
    assert(scores.every((s,i)=>s.includes(['15/15','50/50','5/5'][i])),'Wrong section scores')
    const overview=page.locator('#te-overview')
    assert(await overview.evaluate(node=>node.open),'Perfect exam did not open the question overview')
    assert(await overview.locator('button[data-result=right]').count()===70,'Correct answers missing from overview')
    assert(await page.locator('#te-mistakes').isHidden(),'Unexpected mistakes on a perfect attempt')
    assert(await page.locator('#te-retry').isHidden(),'Perfect score offered extra questions')
    await overview.locator('button').last().click()
    assert(await page.locator('#te-review-next').isDisabled(),'Wrong review position in perfect exam')
    const reviewed=await page.evaluate(key=>{
      const by=id=>document.getElementById(id)
      const prompts=new Set()
      for(let number=70;number>0;number--){
        const prompt=by('te-title').textContent
        if(!by('te-counter').textContent.includes(' · '+number+'/70 · ') ||
          by('te-review-choices').querySelector('[data-answer=correct] span')?.textContent!==key[prompt] ||
          !by('te-review-reason').textContent.trim() || !by('te-review-law').getAttribute('href') ||
          !by('te-review-law').textContent.trim())throw Error('Missing feedback on question '+number)
        prompts.add(prompt)
        if(number>1)by('te-review-prev').click()
      }
      return prompts.size
    },key)
    assert(reviewed===70 && await page.locator('#te-review-prev').isDisabled(),'Incomplete exam review')
    await click('te-review-back')
    assert(await overview.locator('button').first().evaluate(node=>node===document.activeElement),'Lost review focus')
    await click('te-again'); await choices.first().check()
    await click('te-finish'); await click('te-leave')
    await page.clock.setFixedTime(new Date('2026-12-01T10:35:00Z'))
    await page.getByRole('button',{name:'Teorian harjoituskokeen tulos',exact:true}).waitFor()
    await page.reload(); await ready(); await click('open-theory-exam')
    await page.locator('#te-result').waitFor()
    assert((await page.locator('#te-end-reason').innerText()).includes('Vastausaika päättyi. Vastaamatta jäi 69/70.'),'Timeout failed at submission screen')
    await overview.locator('summary').click()
    assert(await overview.locator('button[data-result=skipped]').count()===69,'Wrong unanswered count after expiry')
    const expired=await saved()
    await overview.locator('button').nth(1).click()
    assert(await page.locator('#te-review-missing').isVisible(),'Expired question has no unanswered label')
    await click('te-review-back')
    assert(JSON.stringify(await saved())===JSON.stringify(expired),'Review changed the expired attempt')
    await click('te-retry-open')
    await page.locator('#te-retry-answers input').first().check()
    await click('te-retry-check')
    assert(await page.locator('#te-review').isVisible(),'Expired attempt did not open practice feedback')
    await click('te-review-back')
    assert(JSON.stringify(await saved())===JSON.stringify(expired),'Practice changed the expired attempt')
    await click('te-leave'); await click('open-history')
    await click('achievement-summary')
    await page.locator('#achievement-list li').filter({hasText:'Kymmenen teoriavastausta'}).filter({hasText:'Ansaittu · 10/10'}).waitFor()
    await page.locator('#history').getByRole('button',{name:'Sulje',exact:true}).click()
    await click('open-theory')
    await page.locator('#theory-form').waitFor()
    assert(await page.locator('#theory-panel #theory-media').count()===1,'Practice media not restored')
    if(errors.length) throw Error(errors.join(', '))
    return {questions:Object.keys(key).length,reviewed,scores,scheduled:corrections.length,timedOut:true,resumed:true}
  } finally {await ctx.close()}
}
