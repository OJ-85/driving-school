import assert from 'node:assert/strict'
import { replayBrowser, reopenProgress } from './replay-browser.mjs'

export default async function progressLayout(page,base) {
  const {by,click,ready,language,reload,text}=await replayBrowser(page)
  const dialog=by('history'), picker=by('history-drive')
  const samples=page.locator('#history-trends .history-sample')
  await page.goto(base)
  await ready()
  // Fill the complete grade row with real saved drives, including two distinct speeds.
  await by('exercise').selectOption('course-braking-ice')
  for (const speed of ['50','30','30','30','30']) {
    if (await by('entry-speed').inputValue()!==speed) await by('entry-speed').selectOption(speed)
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await click('primary')
    await page.evaluate(()=>{
      window.advance()
      for (const code of ['ArrowUp','KeyD']) window.dispatchEvent(new KeyboardEvent('keydown',{code,bubbles:true}))
      for (let i=0;i<180 && document.getElementById('review').hidden;i++) window.advance(8)
      for (const code of ['ArrowUp','KeyD']) window.dispatchEvent(new KeyboardEvent('keyup',{code,bubbles:true}))
    })
    await by('review').waitFor()
    await page.waitForFunction(()=>document.getElementById('history-save-status').hidden,null,{polling:25})
  }
  await reload()

  const checkDetail=async id=>{
    await page.locator('#history-drive:focus').waitFor({timeout:3000})
    assert.equal(await picker.inputValue(),id)
    assert.match(await text('history-drive-title'),/50 km\/h/)
    assert.equal(await samples.first().getAttribute('aria-pressed'),'true')
    assert.ok(await dialog.evaluate(node=>{
      const bounds=node.getBoundingClientRect()
      const title=document.getElementById('history-drive-title').getBoundingClientRect()
      return title.top>=bounds.top && title.bottom<=bounds.bottom
    }),'Selected drive title must be visible with the focused picker')
  }
  for (const [locale,name,review] of [['fi','Jarrutusmatka jäällä','Tarkastele tapahtumaa'],
    ['sv','Bromssträcka på is','Granska händelsen'],['en','Braking distance on ice','Review event']]){
    await language(locale)
    await click('open-history')
    await by('history-practice').waitFor()
    await reopenProgress(page)
    await by('history-content').waitFor({timeout:5000})
    assert.equal(await picker.locator('option').count(),5)
    await by('saved-grades').locator('dt').first().waitFor()
    assert.equal(await samples.count(),5)
    assert.ok((await text('history-drive-title')).includes(name))
    for (const [width,zoom] of [[1280,100],[320,130],[320,100]]){
      await page.setViewportSize({width,height:640})
      await page.evaluate(percent=>{document.documentElement.style.fontSize=percent+'%'},zoom)
      const layout=await dialog.evaluate(node=>{
        const grades=[...node.querySelectorAll('.history-sample')].map(button=>button.getBoundingClientRect())
        const table=node.querySelector('#history-trends').getBoundingClientRect()
        const bounds=node.getBoundingClientRect()
        const group=node.querySelector('.history-grades').getBoundingClientRect()
        return {overflow:node.scrollWidth-node.clientWidth,lines:new Set(grades.map(rect=>rect.top)).size,
          contained:grades.every(rect=>rect.right<=group.right+1 && rect.left>=group.left-1),
          inside:table.left>bounds.left && table.right<bounds.right}
      })
      assert.ok(layout.overflow===0 && layout.inside && layout.contained && (zoom>100 || layout.lines===1),
        locale+' at '+width+' and '+zoom+'% '+JSON.stringify(layout))
      const table=by('history-trends')
      assert.equal(await table.getByRole('columnheader').count(),3)
      assert.equal(await table.getByRole('rowheader').count(),4)
    }
    const selected=await samples.first().getAttribute('data-drive')
    await by('history-practice').focus()
    await page.keyboard.press('Tab')
    assert.equal(await samples.first().evaluate(node=>node===document.activeElement),true)
    const original=await picker.inputValue()
    const compare=async (key,index)=>{
      await page.keyboard.press(key)
      const sample=samples.nth(index)
      assert.ok(await sample.evaluate(node=>node===document.activeElement),locale+' '+key+' should focus grade '+(index+1))
      const id=await sample.getAttribute('data-drive')
      const label=await picker.evaluate((node,id)=>[...node.options].find(option=>option.value===id).text,id)
      assert.equal(await picker.inputValue(),original,'Browsing grades changed the opened report')
      assert.equal(await sample.getAttribute('aria-pressed'),String(id===original))
      assert.ok((await sample.getAttribute('aria-label')).includes(label))
      const preview=by('history-trends').locator('.history-preview:visible')
      assert.equal(await preview.textContent(),label)
      assert.ok(await preview.evaluate(node=>{
        const dialog=node.closest('dialog'),bounds=dialog.getBoundingClientRect()
        const row=node.closest('tr').getBoundingClientRect()
        return row.top>=bounds.top && row.bottom<=bounds.bottom && dialog.scrollWidth===dialog.clientWidth
      }),locale+' '+key+' preview or grade row clipped')
    }
    await compare('ArrowRight',1)
    await compare('End',4)
    await compare('ArrowLeft',3)
    await page.keyboard.press('Tab')
    assert.ok(await picker.evaluate(node=>node===document.activeElement))
    assert.equal(await by('history-trends').locator('.history-preview:visible').count(),0)
    await compare('Shift+Tab',3)
    await compare('Home',0)
    await page.keyboard.press('Enter')
    await checkDetail(selected)
    await page.keyboard.press('Tab')
    assert.equal(await by('history-replay').evaluate(node=>node===document.activeElement),true)
    await page.keyboard.press('Enter')
    await by('replay-tools').waitFor()
    assert.ok((await text('title')).includes(name))
    await by('primary').press('Enter')
    await checkDetail(selected)
    // The selected 50 km/h report is not the source of the recommendation.
    const source=await samples.last().getAttribute('data-drive')
    const report=await page.evaluate(id=>new Promise((resolve,reject)=>{
      const request=indexedDB.open('ajovuoro')
      request.onerror=()=>reject(request.error)
      request.onsuccess=()=>{
        const db=request.result
        const read=db.transaction('drive-reports').objectStore('drive-reports').get(id)
        read.onsuccess=()=>resolve(read.result)
        read.onerror=()=>reject(read.error)
        db.close()
      }
    }),source)
    const event=report.assessment.weakest.worst
    const evidence=by('history-evidence')
    assert.ok((await evidence.textContent()).startsWith(review+' · '))
    assert.equal(await evidence.locator('span').textContent(),locale==='fi'?event.title:event.titles[locale])
    await evidence.press('Enter')
    await by('replay-tools').waitFor()
    assert.equal(Number(await by('timeline').inputValue()),event.tick)
    await by('primary').press('Enter')
    await page.locator('#history-evidence:focus').waitFor({timeout:3000})
    assert.equal(await picker.inputValue(),source)
    assert.match(await text('history-drive-title'),/30 km\/h/)
    assert.ok(await evidence.evaluate(node=>{
      const box=node.getBoundingClientRect(), parent=node.closest('dialog').getBoundingClientRect()
      return box.top>=parent.top && box.bottom<=parent.bottom
    }))
    await page.keyboard.press('Tab')
    assert.ok(await by('history-practice').evaluate(node=>node===document.activeElement))
    if(locale==='en'){
      // Another tab saves a newer report with the same finding at the same tick.
      // The new recommendation must not take focus away from the reviewed event.
      await evidence.press('Enter')
      await by('replay-tools').waitFor()
      const newer=await page.evaluate(row=>new Promise((resolve,reject)=>{
        const request=indexedDB.open('ajovuoro')
        request.onerror=()=>reject(request.error)
        request.onsuccess=()=>{
          const db=request.result, tx=db.transaction('drive-reports','readwrite')
          row.id=crypto.randomUUID().replaceAll('-','')
          row.endedAt++
          tx.objectStore('drive-reports').add(row)
          tx.oncomplete=()=>{db.close();resolve(row.id)}
          tx.onabort=()=>reject(tx.error)
        }
      }),report)
      await by('primary').press('Enter')
      const original=page.locator('#saved-events button:focus')
      await original.waitFor({timeout:5000})
      assert.equal(await picker.locator('option').first().getAttribute('value'),newer)
      assert.equal(await picker.inputValue(),source)
      assert.equal(await original.locator('span').textContent(),event.titles.en)
      await evidence.press('Enter')
      assert.equal(await picker.inputValue(),newer)
      assert.ok(await page.locator('#saved-events li:focus').isVisible())
    }
    if(locale==='fi'){
      await page.keyboard.press('Enter')
      assert.equal(await by('exercise').inputValue(),report.assessment.weakest.practiceId)
      assert.ok(await by('exercise').evaluate(node=>node===document.activeElement))
    }else await page.keyboard.press('Escape')
    await dialog.waitFor({state:'hidden'})
  }
  return {grades:5, languages:['fi','sv','en'], widths:[1280,320], compare:true, replayReturn:true, practiceEvidence:true, changedRecommendation:true}
}
