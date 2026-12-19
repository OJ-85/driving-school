// Seed the five risk slots of a saved exam to cover the full bank deterministically.
async root => {
  const cases=[
    ['harjuntie-lahikaista',1],['harjuntie-kauempi',0],['sohjoreuna',1],['lehtijarrutus',2],['taskusta-liikkeelle',2],
    ['pyora-ovella',0],['rantavayla-rinnalla',0],['rantavayla-sulkeutuva',1],['pihlajapiha-askel',1],['kauppakuja-ajolinja',2],
    ['pyorakuja-pollarit',0],['asemakatu-ambulanssi',0],['asemakatu-vetoketju',2],['puistoympyra-tulo',1],['ohitus-tila',1],
    ['ohitus-kohtaamiset',2],['peltotie-viesti',1],['peltotie-kortti',0],['peltotie-vireys',2],['ambulanssin-pera',0],
    ['hirvi-pientareella',1],['peura-keskiviiva',0],['poro-kaistalla',2],['valonvaihdos',0],['pihlajakatu-kavennus',1],
    ['siltatie-ajolupa',2],['pysakille',1],['pysakilta',0],['juna-oikealta',0],['junan-pera',2],
    ['kiskot',2],['iltasuojatie',0],['pakettiauto',1],['pyoratien-jatke',2],['toinen-vastaantulija',0],
    ['juokseva-lapsi',0],['vilkuton',1],['akkijarrutus',1],['koulu',1],['risteys',0],
    ['piennar',2],['lumivallin-ohi',0],['stopin-jalkeen',1],['huuruinen-lahto',1],['sumu-ajolinjalla',2],
    ['vastavalo-keskiviiva',0],['oikealta-ohi',1],['ulkokaistan-auto',2],['pehmea-ura',0],['saderisteys-vasen',1],
  ]
  const ctx=await root.context().browser().newContext({viewport:{width:390,height:844},serviceWorkers:'block'})
  try {
    const page=await ctx.newPage(), el=id=>page.locator('#'+id)
    const click=id=>el(id).evaluate(node=>node.click())
    const ready=()=>page.waitForFunction(()=>!document.documentElement.hasAttribute('data-startup'),null,{polling:25})
    const choose=(id,value)=>el(id).evaluate((node,v)=>{
      node.value=v
      node.dispatchEvent(new Event('change',{bubbles:true}))
    },value)
    await page.goto(root.url())
    await ready()
    const requested=await page.evaluate(()=>new URL(location.href).searchParams.get('checkLanguage'))
    const languages=requested?[requested]:['sv','en']
    await click('open-theory-exam')
    await el('te-start').waitFor()
    await click('te-start')
    await el('te-questions').waitFor()
    const template=await page.evaluate(()=>JSON.parse(sessionStorage.getItem('ajovuoro.theory-exam.v1')))
    for(const language of languages){
      for(let offset=0;offset<cases.length;offset+=5){
        const group=cases.slice(offset,offset+5)
        await page.evaluate(({group,template})=>{
          template.index=65
          group.forEach(([id],i)=>{template.items[65+i]={id:'riski-'+id,order:[2,0,1]}})
          sessionStorage.setItem('ajovuoro.theory-exam.v1',JSON.stringify(template))
        },{group,template})
        await page.reload()
        await ready()
        await click('open-settings')
        await choose('settings-language',language)
        await page.locator('#settings form[method="dialog"] button').evaluate(button=>button.click())
        await click('open-theory-exam')
        await el('te-questions').waitFor()
        const expected=[]
        for(const [i,[id,correct]] of group.entries()){
          await choose('te-jump',String(65+i))
          await click('te-go')
          await el('theory-play').waitFor()
          expected.push(await page.evaluate(({language,id,correct})=>{
            const title=document.getElementById('te-title'), desc=document.querySelector('#theory-description p')
            const options=Array.from(document.querySelectorAll('#te-answers label'))
            if(title.lang!==language || desc.lang!==language || desc.textContent.length<20) throw Error(id+' scene')
            if(options.map(label=>label.querySelector('input').value).join()!=='2,0,1') throw Error(id+' order')
            if(options.some(label=>label.lang!==language || !label.textContent.trim())) throw Error(id+' choices')
            const choice=index=>options.find(label=>Number(label.querySelector('input').value)===index)
            const wrong=choice((correct+1)%3)
            wrong.querySelector('input').click()
            return {id,prompt:title.textContent,answer:wrong.textContent,correct:choice(correct).textContent}
          },{language,id,correct}))
        }
        await click('te-finish')
        await click('te-submit')
        await page.evaluate(({expected,language})=>{
          if(!document.querySelector('#te-scores li:last-child').textContent.includes('0/5')) throw Error('Wrong risk score')
          const reviews=Array.from(document.querySelectorAll('#te-mistakes li'))
          for(const row of expected){
            const item=reviews.find(li=>li.querySelector('strong').textContent===row.prompt)
            if(!item) throw Error('Missing correction for '+row.prompt)
            const [answer,correct,reason]=item.querySelectorAll('p'), law=item.querySelector('a')
            if(answer.querySelector('span').textContent!==row.answer || correct.querySelector('span').textContent!==row.correct) throw Error('Answer key: '+row.prompt)
            if(reason.lang!==language || reason.textContent.length<20 || law.lang!==language) throw Error('Review language: '+row.prompt)
            if(!law.href.includes(language==='sv'?'/sv/lagstiftning/':'/fi/lainsaadanto/')) throw Error('Citation: '+row.prompt)
            const checked=language==='sv'?'Laghänvisningen kontrollerad':'Legal reference checked'
            if(!law.textContent.includes(checked)) throw Error('Missing date for '+row.id)
            if(row.id==='peltotie-vireys' && !law.textContent.includes((language==='sv'?'17 §':'section 17')+' · '+checked)) throw Error('Wrong fatigue reference')
            if(row.id==='pysakilta' && !reason.textContent.includes('60 km/h')) throw Error('Missing bus speed limit condition')
          }
        },{expected,language})
        await click('te-leave')
      }
    }
    const practiceLanguage=languages[languages.length-1]
    await page.evaluate(()=>new Promise((resolve,reject)=>{
      const open=indexedDB.open('ajovuoro')
      open.onerror=()=>reject(open.error)
      open.onsuccess=()=>{
        const db=open.result, tx=db.transaction('theory-reviews','readwrite')
        tx.objectStore('theory-reviews').put({id:'riski-koulu',step:0,dueDay:0})
        tx.oncomplete=()=>{db.close();resolve()}
        tx.onabort=()=>reject(tx.error)
      }
    }))
    await click('open-theory')
    const schoolPrompt=practiceLanguage==='sv'?'Vilken förändring behöver du vara beredd på här?':'What change should you be ready for in this drive?'
    for(let i=0;i<6;i++){
      await el('theory-form').waitFor()
      if(await el('theory-question').innerText()===schoolPrompt) break
      if(i===5) throw Error('Due school question missing from practice')
      await el('theory-answers').locator('input').first().evaluate(radio=>radio.click())
      await click('theory-submit')
      await click('theory-next')
    }
    await el('theory-answers').locator('input[value="0"]').evaluate(radio=>radio.click())
    await click('theory-submit')
    for(const id of ['theory-reason','theory-law','theory-drive-goal']){
      if(await el(id).getAttribute('lang')!==practiceLanguage) throw Error(id+' practice language')
    }
    await click('theory-drive')
    if(await el('exercise').inputValue()!=='koivula-school-zone') throw Error('Wrong school practice drive')
    return {languages,questionsPerLanguage:cases.length,checked:'clips, shuffled answers, feedback, citations, practice review and recommended drive'}
  } finally {await ctx.close()}
}
