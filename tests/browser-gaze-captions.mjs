import assert from 'node:assert/strict'
import {replayBrowser} from './replay-browser.mjs'

export default async function gazeCaptions(page,base) {
  const {by,click,ready,language}=await replayBrowser(page)
  const layouts=[[1280,800],[1024,720],[800,620],[390,844],[320,540]]
  const keys=['ArrowLeft','ArrowRight','KeyQ','KeyE','Digit1','Digit2','Digit3']
  const problems=[]
  const exercises=['koivula-pedestrian-low-sun','course-braking-ice']
  for(const exercise of exercises) for(const locale of ['fi','sv','en']) {
    await page.goto(base)
    await ready()
    await language(locale)
    await by('exercise').selectOption(exercise)
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await click('primary')
    await page.evaluate(()=>window.advance())
    for(const [width,height] of layouts) {
      await page.setViewportSize({width,height})
      await page.evaluate(()=>new Promise(resolve=>{
        const observer=new ResizeObserver(()=>{observer.disconnect();resolve()})
        observer.observe(document.querySelector('.viewport > canvas'))
      }))
      const issues=await page.evaluate(({keys,locale})=>{
        const gaze=document.getElementById('gaze')
        const caption=document.getElementById('road-caption')
        const road=document.querySelector('.viewport > canvas').getBoundingClientRect()
        const errors=[]
        const labels=new Set()
        for(const code of keys) {
          window.dispatchEvent(new KeyboardEvent('keydown',{code,bubbles:true}))
          window.advance()
          if(caption.hidden || caption.lang!==locale || !caption.textContent.trim()) throw Error('Missing caption in '+locale)
          if(gaze.hidden || !gaze.textContent.trim()) throw Error('Missing direction for '+code)
          labels.add(gaze.textContent)
          const box=gaze.getBoundingClientRect()
          if(box.left<road.left || box.right>road.right || box.top<road.top || box.bottom>road.bottom || gaze.scrollWidth>gaze.clientWidth+1)
            errors.push(code+' outside road')
          for(const node of document.querySelectorAll('#road-caption,.location,.mirror,.mirror span,.instrument')) {
            const other=node.getBoundingClientRect()
            if(Math.min(box.right,other.right)>Math.max(box.left,other.left) &&
               Math.min(box.bottom,other.bottom)>Math.max(box.top,other.top))
              errors.push(code+' overlaps '+(node.id || node.className || node.tagName))
          }
          window.dispatchEvent(new KeyboardEvent('keyup',{code,bubbles:true}))
          window.advance()
          if(!gaze.hidden) throw Error('Direction persisted after keyup')
        }
        if(labels.size!==keys.length) throw Error('Repeated directions '+[...labels].join(', '))
        return errors
      },{keys,locale})
      if(issues.length) problems.push([exercise,locale,width,issues])
      if(process.env.GAZE_SHOTS && (locale==='fi' && exercise===exercises[0] || locale==='en' && exercise===exercises[1] && width===320)) {
        await page.keyboard.down('q')
        await page.evaluate(()=>window.advance())
        await page.screenshot({path:'output/gaze-caption-'+locale+'-'+width+'.png'})
        await page.keyboard.up('q')
        await page.evaluate(()=>window.advance())
      }
    }
  }
  assert.equal(problems.length,0,JSON.stringify(problems))
  return {exercises:exercises.length,languages:3,layouts:layouts.length,glances:keys.length}
}
