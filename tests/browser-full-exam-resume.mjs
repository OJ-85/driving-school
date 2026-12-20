import assert from 'node:assert/strict'
import {tsImport} from 'tsx/esm/api'

// Use recordings made by driving the full generated route. Each reload
// starts on the normal short-test briefing, before the saved test is chosen.
export default async function fullExamResume(root,base) {
  const {referenceExam}=await tsImport('../scripts/reference-exam.ts',import.meta.url)
  const {examProgress}=await tsImport('../src/learning/exam-resume.ts',import.meta.url)
  const seed=61, stages=await referenceExam('full',seed)
  const save=examProgress('full',seed,stages.slice(0,-1).map(stage=>stage.record))
  const key='ajovuoro.exam-in-progress'
  const context=await root.context().browser().newContext({serviceWorkers:'block',viewport:{width:390,height:844}})
  try {
    const page=await context.newPage()
    page.setDefaultTimeout(15000)
    const errors=[]
    page.on('pageerror',error=>errors.push(error.message))
    const by=id=>page.locator('#'+id)
    const button=by('resume-exam'),notice=by('exam-resume-status')
    const getSave=()=>page.evaluate(key=>localStorage.getItem(key),key)
    const open=async (value,language)=>{
      await page.evaluate(({key,raw,language})=>{
        localStorage.setItem(key,raw)
        localStorage.setItem('ajovuoro.briefing-language',language)
      },{key,raw:JSON.stringify(value),language})
      await page.reload()
      await by('exam-mode').click()
      await notice.waitFor()
    }
    await page.goto(base)
    let requests=0,offline=true,hold
    await page.route('**/assets/rapier*.wasm',route=>{
      requests++
      if(hold) return hold(route)
      return offline ? route.fulfill({status:503,body:'Unavailable'}) : route.continue()
    })
    const languages=[
      ['en','Full driving test','Start stage'],
      ['sv','Fullständigt körprov','Starta delsträckan'],
      ['fi','Täysi koeajo','Aloita osuus'],
    ]
    for(const count of [5,1,2,3,4]) {
      const [locale,kind,start]=languages[count%3]
      const current={...save,stages:save.stages.slice(0,count)}
      await open(current,locale)
      const before=await getSave()
      assert.equal(JSON.parse(before).stages.length,count)
      assert.equal(await by('exam-format').inputValue(),'short')
      await button.waitFor()
      const label=await notice.textContent()
      assert.ok(label.includes(kind) && label.includes((count+1)+'/6'),label)
      assert.ok(await notice.evaluate(el=>el.scrollWidth<=el.clientWidth))
      await button.click()
      if(count===5) {
        await notice.filter({hasText:'Tallenne on edelleen käytettävissä'}).waitFor()
        assert.ok(await getSave()===before,'A failed download changed the saved test')
        assert.ok(requests>0)
        assert.ok(await button.isEnabled())
        assert.ok(await button.evaluate(el=>document.activeElement===el))
        offline=false
        const loading=new Promise(resolve=>{hold=resolve})
        await page.keyboard.press('Enter')
        const pending=await loading
        assert.ok(await button.isDisabled())
        await by('solo-mode').click()
        hold=undefined
        await pending.continue()
        await by('exercise').waitFor()
        await by('exam-mode').click()
        await button.waitFor()
        assert.equal(await notice.textContent(),label)
        await button.click()
      }
      await by('primary').filter({hasText:start}).waitFor()
      assert.equal(await by('exam-format').inputValue(),'full')
      assert.ok((await by('stage').textContent()).endsWith((count+1)+'/6'))
      const next=await by('title').textContent()
      assert.ok(next && label.endsWith(next),label+' / '+next)
      assert.ok(await by('primary').evaluate(el=>document.activeElement===el))
      assert.ok(await getSave()===before,'Resuming changed the saved test')
      assert.ok(await button.isHidden())
    }
    await open({...save,seed:seed+1},'en')
    await notice.filter({hasText:'could not be resumed'}).waitFor()
    assert.ok(await button.isHidden())
    assert.ok(await by('primary').isEnabled())
    await open({...save,savedAt:Date.now()-25*60*60*1000},'sv')
    await notice.filter({hasText:'äldre än ett dygn'}).waitFor()
    assert.ok(await button.isHidden())
    assert.deepEqual(errors,[])
    return {boundaries:5,locales:3,wrongRoute:true,expired:true,retried:requests>1,changedMode:true}
  } finally {await context.close()}
}
