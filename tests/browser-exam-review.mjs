import assert from 'node:assert/strict'
import {accessibilityChecks} from './accessibility.mjs'
import {checkPlayback} from './playback-visibility.mjs'
import {questionReport} from './browser-theory-issue.mjs'

const cases = [
  ['fi','Tarkastele kysymystä','Palaa tulokseen','Ei vastausta.','Miksi kuljettaja jarruttaa','Junan keula'],
  ['sv','Granska fråga','Tillbaka till resultatet','Inget svar.','Varför bromsar föraren','Tågets front'],
  ['en','Review question','Back to results','No answer.','Why does the driver brake','The front of the train'],
]

export default async function examReview(root,base) {
  for (const [language,review,back,missing,firstTrain,lastTrain] of cases) {
    const context=await root.context().browser().newContext({
      viewport:{width:language==='fi'?1120:360,height:800},serviceWorkers:'block',
    })
    try {
      const page=await context.newPage()
      page.setDefaultTimeout(15000)
      const errors=[]
      page.on('pageerror',error=>errors.push(error.message))
      const field=id=>page.locator('#'+id)
      const click=id=>field(id).click()
      const key='ajovuoro.theory-exam.v1'
      const saved=()=>page.evaluate(key=>sessionStorage.getItem(key),key)
      const reviewState=()=>page.evaluate(()=>new Promise((resolve,reject)=>{
        const req=indexedDB.open('ajovuoro')
        req.onerror=()=>reject(req.error)
        req.onsuccess=()=>{
          const db=req.result
          const stores=['theory-reviews','theory-review-changes','passed-tasks']
          const tx=db.transaction(stores)
          const reads=stores.flatMap(name=>[tx.objectStore(name).getAllKeys(),tx.objectStore(name).getAll()])
          tx.oncomplete=()=>{db.close();resolve(reads.map(read=>read.result))}
          tx.onabort=()=>reject(tx.error)
        }
      }))
      await page.goto(base)
      await field('startup').waitFor({state:'hidden'})
      await click('open-settings')
      await field('settings-language').selectOption(language)
      await page.locator('#settings form[method="dialog"] button').click()
      await click('open-theory-exam')
      await click('te-start')
      assert.ok(await field('te-review-issue').isHidden())
      await page.evaluate(({key,expire})=>{
        const exam=JSON.parse(sessionStorage.getItem(key))
        for (const [index,id,answer] of [
          [0,'turvavali',2],[1,'sumu',1],[2,'tyomaa-tyontekija'],[3,'tyomaa-iltarajoitus'],
          [15,'kuva-koivula-scooter-turn-186',0],
          [16,'kuva-koivula-priority-road-100'],[17,'kuva-course-braking-wet-60'],
          [18,'kuva-koivula-detour-koskela-228'],
          [19,'kuva-koivula-signals-red-120'],[20,'kuva-koivula-signals-amber-110'],
          [21,'kuva-koivula-protected-left-110'],[22,'kuva-koivula-railway-clear-642'],
          [23,'kuva-koivula-narrow-yield-100'],
          [24,'kuva-koivula-stop-passenger-130'],[25,'kuva-koivula-park-shopping-260'],
          [26,'kuva-koivula-parking-crosswalk-399'],[27,'kuva-koivula-parking-junction-323'],
          [28,'kuva-koivula-parking-angled-306'],[29,'kuva-koivula-parking-disc-330'],
          [30,'kuva-koivula-bus-lane-386'],[31,'kuva-koivula-zipper-387'],
          [32,'kuva-asemanaukio-two-lane-25'],[33,'kuva-asemanaukio-two-lane-850'],
          [34,'kuva-asemanaukio-two-lane-1050'],[35,'kuva-asemanaukio-two-lane-1150'],
          [36,'kuva-koivula-roundabout-third-135'],
          [37,'kuva-ohitus-ajolinja'],[38,'kuva-harjuntie-ennakoiva-1960'],
          [39,'kuva-koivula-overtaking-pass-1020'],[40,'kuva-koivula-overtaking-meet-32'],
          [41,'kuva-koivula-overtaking-pass-140'],
          [42,'kuva-rantavayla-koivula-220'],[43,'kuva-rantavayla-koivula-395'],
          [44,'kuva-rantavayla-koivula-1350'],[45,'kuva-rantavayla-kesa-120-1450'],
          [46,'kuva-rantavayla-kesa-120-1790'],[47,'kuva-rantavayla-koivula-990'],
          [48,'kuva-peltotie-puhelin-viesti'],[49,'kuva-peltotie-vireys-tauko'],
          [50,'kuva-maantiekierros-right-bend'],[51,'kuva-maantiekierros-left-bend'],
          [52,'kuva-koivula-rural-right-75'],[53,'kuva-koivula-rural-left-80'],
          [65,'riski-juna-oikealta',1],[69,'riski-junan-pera'],
        ]) {
          const previous=exam.items.findIndex(item=>item.id===id)
          if (previous>=0) exam.items[previous]=exam.items[index]
          exam.items[index]={id,answer,order:id.startsWith('kuva-')?[0,1]:[2,0,1]}
        }
        if (expire) exam.deadline=Date.now()-1
        sessionStorage.setItem(key,JSON.stringify(exam))
      },{key,expire:language==='sv'})
      await page.reload()
      await click('open-theory-exam')
      if(language!=='sv') {
        await click('te-finish')
        await click('te-submit')
      }
      await field('te-result').waitFor()
      const audit=await accessibilityChecks(page)
      const attempt=await saved()
      assert.equal(JSON.parse(attempt).ended,language==='sv'?'expired':'submitted')
      const scores=await field('te-scores').innerText()
      const mistakes=field('te-mistakes')
      await mistakes.locator('summary').click()
      const link=index=>mistakes.locator('button[data-index="'+index+'"]')
      assert.equal(await mistakes.locator('button').count(),69)
      assert.equal(await link(1).count(),0)
      assert.equal(await link(2).locator('..').getAttribute('value'),'3')
      assert.equal(await link(0).innerText(),review+' 1')
      assert.equal(await field('theory-picture').locator('img').count(),0)
      const state=await reviewState()
      assert.ok(state[0].includes('riski-juna-oikealta'))
      const tryDrive=async id=>{
        const prompt=await field('te-title').innerText()
        assert.ok((await field('te-review-drive-goal').innerText()).trim())
        await click('te-review-drive')
        assert.ok(await field('theory-exam-panel').isHidden())
        assert.equal(await field('exercise').inputValue(),id)
        await click('primary')
        // The first click can still be waiting for the collision engine.
        await page.locator('#drive-panel[data-mode=drive] #primary').click()
        await page.locator('#drive-panel[data-mode=paused]').waitFor()
        await click('leave')
        await click('open-theory-exam')
        await field('te-review').waitFor()
        assert.equal(await field('te-title').innerText(),prompt)
        assert.equal(await saved(),attempt)
        assert.ok(await field('te-clock').isHidden())
      }
      await link(0).focus()
      await page.keyboard.press('Enter')
      assert.ok(await field('te-review-prev').isDisabled())
      assert.ok(await field('te-questions').isHidden())
      assert.ok(await field('te-clock').isHidden())
      assert.equal(await page.evaluate(()=>document.activeElement.id),'te-title')
      const choices=field('te-review-choices').locator('li')
      assert.deepEqual(await choices.evaluateAll(rows=>rows.map(row=>row.dataset.answer??'')),['learner','correct',''])
      assert.equal(await field('te-review').locator('input').count(),0)
      await audit(language+' text correction')
      await questionReport(page,language,'turvavali',{exam:true})
      if(language==='fi') await tryDrive('course-braking-dry')
      await click('te-review-next')
      assert.match(await field('te-counter').innerText(),/3\/70/)
      assert.equal(await field('te-review-missing').innerText(),missing)
      const sourceDate=language==='en'?'19/12/2026':'19.12.2026'
      const workerLaw=await field('te-review-law').innerText()
      assert.ok(workerLaw.includes(language==='en'?'sections 3–5':'3–5 §') && workerLaw.endsWith(sourceDate))
      const limitLaw=await link(3).locator('..').locator('a').textContent()
      assert.ok(limitLaw.includes('82') && limitLaw.includes('C32') && limitLaw.endsWith(sourceDate))
      await click('te-review-back')
      assert.ok(await link(2).evaluate(node=>node===document.activeElement))
      assert.equal(await field('te-title').getAttribute('lang'),language)

      if(language==='en') await page.route('**/kuva-koivula-scooter-turn-140-*.webp',route=>route.abort())
      await link(15).click()
      const images=field('theory-picture').locator('img')
      if(language==='en') {
        await field('theory-media-status').filter({hasText:'Read the description'}).waitFor()
        assert.ok(await field('theory-description').locator('p').isVisible())
        assert.equal(await images.count(),0)
      } else {
        await images.nth(1).waitFor()
        assert.equal(await images.count(),2)
        assert.equal(await field('theory-picture').locator('figcaption').count(),2)
        assert.equal(await field('theory-picture').getAttribute('lang'),language)
        if(language==='sv') assert.match(await images.nth(1).getAttribute('alt'),/^Vita streckade linjer/)
        const beforeZoom=await saved()
        await field('theory-picture').locator('button').first().click()
        assert.equal(await images.first().evaluate(img=>img.clientWidth),800)
        assert.equal(await saved(),beforeZoom)
        await page.keyboard.press('Escape')
        assert.ok(await images.first().evaluate(img=>img.clientWidth<800))
      }
      assert.equal(await field('te-review-reason').innerText(),await link(15).locator('..').locator('p').last().textContent())
      assert.equal(await field('te-review-law').getAttribute('href'),await link(15).locator('..').locator('a').getAttribute('href'))
      assert.equal(await field('te-review-back').innerText(),back)
      await audit(language+' comparison correction')
      await questionReport(page,language,'kuva-koivula-scooter-turn-186',{exam:true,comparison:'kuva-koivula-scooter-turn-140'})
      if(language==='fi') await page.screenshot({path:'output/exam-review.png',fullPage:true})
      await click('te-review-next')
      await images.first().waitFor()
      assert.equal(await images.count(),1)
      assert.ok(await field('te-review-missing').isVisible())
      const reference={fi:'8 ja 24 §',sv:'8 och 24 §',en:'sections 8 and 24'}
      assert.ok((await field('te-review-law').innerText()).includes(reference[language]))
      assert.equal(await field('te-review-law').innerText(),await link(16).locator('..').locator('a').innerText())
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      if(language==='sv') await tryDrive('koivula-priority-road')
      await click('te-review-next')
      const simulation={fi:'tätä simulaatiota',sv:'den här simuleringen',en:'this simulation'}
      const explanation=await field('te-review-reason').innerText()
      assert.ok(explanation.includes(simulation[language]))
      assert.equal(explanation,await link(17).locator('..').locator('p').last().textContent())
      assert.ok((await field('te-review-law').innerText()).endsWith(sourceDate))
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      await questionReport(page,language,'kuva-course-braking-wet-60',{exam:true,comparison:'kuva-course-braking-dry-60'})
      await click('te-review-next')
      await images.first().waitFor()
      const detourLaw=await field('te-review-law').innerText()
      assert.ok(detourLaw.includes('3.6, F1–F3') && detourLaw.endsWith(sourceDate))
      assert.equal(detourLaw,await link(18).locator('..').locator('a').innerText())
      async function checkNextReference(index,reference) {
        await click('te-review-next')
        await images.first().waitFor()
        const law=await field('te-review-law').innerText()
        assert.ok(law.includes(reference) && law.endsWith(sourceDate),law)
        assert.equal(law,await link(index).locator('..').locator('a').innerText())
      }
      // The amber-light scenario is still green in the frame used by the exam.
      for (const [index,reference] of [
        [19,{fi:'kohta 1',sv:'punkt 1',en:'point 1'}[language]],
        [20,{fi:'kohta 2',sv:'punkt 2',en:'point 2'}[language]],
        [21,{fi:'kohdat 1 ja 4',sv:'punkterna 1 och 4',en:'points 1 and 4'}[language]],
        [22,'3.1, A29.1'],[23,'3.2, B4'],
      ]) await checkNextReference(index,reference)
      const sign=images.first()
      assert.ok((await sign.getAttribute('alt')).includes({fi:'punainen nuoli',sv:'röd pil',en:'red arrow'}[language]))
      // Both arrows must be visible inside the red rim, clear of the right edge.
      assert.ok(await sign.evaluate(async img=>{
        await img.decode()
        const canvas=document.createElement('canvas')
        canvas.width=img.naturalWidth
        canvas.height=img.naturalHeight
        const context=canvas.getContext('2d')
        context.drawImage(img,0,0)
        const row=context.getImageData(620,125,180,1).data
        const bands=[]
        for(let i=0;i<row.length;i+=4) {
          const [r,g,b]=row.subarray(i,i+3)
          const color=r>180 && g<80 && b<80 ? 'red' : r>180 && g>150 && b<140 ? 'yellow'
            : Math.max(r,g,b)<65 ? 'black' : null
          if(color && color!==bands.at(-1)) bands.push(color)
          if(color==='red' && i>=4*160) return false
        }
        // The red arrow and rim are separated by yellow.
        return bands.join(',').includes('red,yellow,black,yellow,red,yellow,red')
      }),'Clipped B4 sign in '+language)
      for (const [index,reference] of [
        [24,{fi:'C37 ja C38',sv:'C37 och C38',en:'C37 and C38'}[language]],
        [25,{fi:'C38 ja E2',sv:'C38 och E2',en:'C38 and E2'}[language]],
        [26,{fi:'37 § 2 mom. 1 kohta',sv:'37 § 2 mom. 1 punkten',en:'section 37, subsection 2, point 1'}[language]],
        [27,{fi:'37 § 2 mom. 2 kohta',sv:'37 § 2 mom. 2 punkten',en:'section 37, subsection 2, point 2'}[language]],
        [28,{fi:'38 § 4 ja 6 kohta',sv:'38 § 4 och 6 punkten',en:'section 38, points 4 and 6'}[language]],
        [29,'3.8, H19'],
        [30,'3.5, E9'],[31,'3.5, E30'],[32,'4.1, K2'],
        [33,{fi:'48 § 1 mom. 4 kohta ja 2 mom.',sv:'48 § 1 mom. 4 punkten och 2 mom.',en:'section 48, subsection 1, point 4 and subsection 2'}[language]],
        [34,{fi:'24 § 2 mom. 4 kohta',sv:'24 § 2 mom. 4 punkten',en:'section 24, subsection 2, point 4'}[language]],
        [35,'4.1, K1'],[36,{fi:'B5 ja L2',sv:'B5 och L2',en:'B5 and L2'}[language]],
        [37,{fi:'2 ja 3 kohta',sv:'2 och 3 punkten',en:'points 2 and 3'}[language]],
        [38,'3.3, C32'],[39,{fi:'33 ja 35 §',sv:'33 och 35 §',en:'sections 33 and 35'}[language]],
        [40,{fi:'C32 ja K3',sv:'C32 och K3',en:'C32 and K3'}[language]],
        [41,{fi:'1–3 kohta ja liite 4.1, K1',sv:'1–3 punkten och bilaga 4.1, K1',en:'points 1–3 and Annex 4.1, K1'}[language]],
        [42,{fi:'59 § 2 mom.',sv:'59 § 2 mom.',en:'section 59, subsection 2'}[language]],
        [43,{fi:'3 kohta ja 2 mom.',sv:'3 punkten och 2 mom.',en:'point 3 and subsection 2'}[language]],
        [44,{fi:'59 § 4 mom.',sv:'59 § 4 mom.',en:'section 59, subsection 4'}[language]],
        [45,{fi:'12 kohta ja 3 mom.',sv:'12 punkten och 3 mom.',en:'point 12 and subsection 3'}[language]],
        [46,'3.3, C32'],[47,{fi:'48 ja 59 §',sv:'48 och 59 §',en:'sections 48 and 59'}[language]],
      ]) await checkNextReference(index,reference)
      const cancel={fi:'Sammuta vasen vilkku.',sv:'Stäng av vänster blinkers.',en:'Cancel the left indicator.'}
      assert.ok((await field('te-review-reason').innerText()).includes(cancel[language]))
      for (const [index,reference] of [
        [48,{fi:'98 § 2 mom.',sv:'98 § 2 mom.',en:'section 98, subsection 2'}[language]],
        [49,{fi:'17 § 1 mom.',sv:'17 § 1 mom.',en:'section 17, subsection 1'}[language]],
        [50,{fi:'18 ja 19 §',sv:'18 och 19 §',en:'sections 18 and 19'}[language]],
        [51,{fi:'19 § 3 mom.',sv:'19 § 3 mom.',en:'section 19, subsection 3'}[language]],
        [52,'4.2, L2'],[53,{fi:'B5 ja L2',sv:'B5 och L2',en:'B5 and L2'}[language]],
      ]) await checkNextReference(index,reference)
      await click('te-review-back')
      assert.equal(await images.count(),0)
      await link(65).click()
      await field('theory-play').waitFor()
      // The first recording opens looking left along the track.
      await checkPlayback(page,{sideView:true})
      assert.ok((await field('te-title').innerText()).startsWith(firstTrain))
      assert.ok(await field('theory-clip').isHidden())
      await audit(language+' hazard correction')
      const description=await field('theory-description').locator('p').textContent()
      await click('theory-play')
      await click('te-review-clip')
      assert.equal(await field('clip-select').inputValue(),'ratatie-oikealta')
      assert.ok(await field('theory-exam-panel').isHidden())
      await click('clip-leave')
      await field('te-review-clip').waitFor()
      assert.equal(await field('theory-description').locator('p').textContent(),description)
      assert.ok((await field('te-title').innerText()).startsWith(firstTrain))
      if(language==='en') await tryDrive('koivula-railway-train')
      await click('te-review-back')
      assert.ok(await field('theory-play').isHidden())
      assert.ok(await link(65).evaluate(node=>node===document.activeElement))
      await link(69).click()
      await field('theory-play').waitFor()
      await checkPlayback(page)
      assert.ok((await field('te-title').innerText()).startsWith(lastTrain))
      assert.notEqual(await field('theory-description').locator('p').textContent(),description)
      await click('te-review-clip')
      assert.equal(await field('clip-select').inputValue(),'ratatie-vaunut')
      await click('clip-leave')
      assert.ok((await field('te-title').innerText()).startsWith(lastTrain))
      assert.ok(await field('te-review-next').isDisabled())
      await click('te-review-prev')
      assert.match(await field('te-counter').innerText(),/69\/70/)
      await click('te-review-back')
      assert.equal(await field('te-scores').innerText(),scores)
      assert.equal(await saved(),attempt)
      assert.deepEqual(await reviewState(),state)
      await click('te-again')
      await field('te-questions').waitFor()
      assert.ok(await field('te-review').isHidden())
      assert.ok(await field('te-clock').isVisible())
      assert.deepEqual(errors,[])
    } finally {await context.close()}
  }
  return {languages:cases.length,submitted:true,expired:true,mediaFallback:true}
}
