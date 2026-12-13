import assert from 'node:assert/strict'
import {replayBrowser} from './replay-browser.mjs'

export default async function practiceScenes(page,base) {
  const {by,text,ready,language,click,savedReplay}=await replayBrowser(page)
  await page.goto(base)
  await ready()
  async function catalogue(locale) {
    await language(locale)
    return page.evaluate(()=>{
      const el=id=>document.getElementById(id)
      const picker=el('exercise')
      const canvas=document.querySelector('canvas')
      const scenes={}
      for(const id of Array.from(picker.options,o=>o.value)) {
        if(!id) continue
        picker.value=id
        picker.dispatchEvent(new Event('change',{bubbles:true}))
        const labels=['title','description','environment','conditions']
        if(!el('other-car').hidden) labels.push('other-label')
        scenes[id]={
          values:Object.fromEntries(labels.map(key=>[key,el(key).textContent])),
          canvas:canvas.getAttribute('aria-label'),
          languages:[canvas.lang,...labels.map(key=>el(key).lang)],
        }
      }
      return scenes
    })
  }
  const fi=await catalogue('fi')
  const ids=Object.keys(fi)
  assert.ok(ids.length>=109,'Missing exercises in the default catalogue')
  const courses=['course-technical-inspection','course-manual-launch','course-manual-gear-changes','course-manual-hill-start']
  const crossings=['koivula-cycle-crossing','koivula-unsigned-cycle-path']
  for(const locale of ['sv','en']) {
    const scenes=await catalogue(locale)
    assert.deepEqual(Object.keys(scenes).sort(),[...ids].sort())
    for(const id of ids) {
      const scene=scenes[id]
      assert.ok(scene.languages.every(lang=>lang===locale),id+' '+scene.languages)
      assert.ok(scene.canvas,id)
      assert.notEqual(scene.canvas,fi[id].canvas,id)
      for(const [key,value] of Object.entries(scene.values)) {
        assert.ok(value.trim(),id+' '+key)
        if(key==='environment' && locale==='en' && value==='Helsinki') continue
        assert.notEqual(value,fi[id].values[key],id+' '+key)
      }
    }
    for(const id of [...courses,...crossings]) {
      const {values,canvas}=scenes[id]
      assert.equal(canvas,values.title,id)
      assert.equal(values.conditions,locale==='en'?'Summer · dry road':'Sommar · torr väg')
      if (crossings.includes(id)) {
        assert.equal(values.environment,locale==='en'?'Residential area':'Bostadsområde')
        assert.equal(values['other-label'],locale==='en'?'Cyclist':'Cyklist')
      } else assert.equal(values.environment,locale==='en'?'Closed practice course':'Avstängd övningsbana')
    }
  }

  await by('exercise').selectOption('koivula-cycle-crossing')
  await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
  await click('primary')
  assert.equal(await text('other-label'),'Cyclist')
  await page.evaluate(()=>{
    window.advance()
    window.dispatchEvent(new KeyboardEvent('keydown',{code:'ArrowUp',bubbles:true}))
    for(let i=0;i<600 && document.getElementById('review').hidden;i+=8) window.advance(8)
    window.dispatchEvent(new KeyboardEvent('keyup',{code:'ArrowUp',bubbles:true}))
  })
  assert.equal(await by('review').isVisible(),true)
  await click('review')
  assert.equal(await text('environment'),'Residential area')
  await click('primary')
  await language('sv')
  await savedReplay()
  assert.equal(await text('environment'),'Bostadsområde')
  assert.equal(await text('other-label'),'Cyklist')
  assert.equal(await page.locator('canvas').first().getAttribute('aria-label'),'Cykelöverfarten på Keskuskatu')
  return {exercises:ids.length,locales:['fi','sv','en'],savedCrossing:true}
}
