import assert from 'node:assert/strict'
import {driveManoeuvre} from './manoeuvre-driver.mjs'

export default async function straightCoaching(page,base) {
  const keys={gas:'M',brake:'P',drive:'N',reverse:'V',park:'S','mirror-center':'B','shoulder-right':'F'}
  const forward=['select D (N)','accelerator gently (M)','Release the accelerator','Brake now (P)']
  const reverse=['rear-view mirror (B)','right shoulder (F)','select R (V)','accelerator gently (M)',
    'Release the accelerator','Brake now (P)','selecting P (S)']
  for(const [exercise,steps] of [
    ['course-start-stop',forward],['course-reverse',reverse],['koivula-practice',[...forward,...reverse]],
  ]){
    const {by,text,click,actions,savedReplay,seek,reload,start}=await driveManoeuvre(page,base,exercise,keys)
    let prior=-1
    for(const step of steps){
      const index=actions.findIndex((cue,i)=>i>prior && cue.includes(step))
      assert.ok(index>prior,step+' missing or out of order in '+actions)
      if(step.startsWith('select'))assert.ok(actions[index].includes('(P)'),actions[index])
      prior=index
    }
    assert.equal(await text('rule-events'),'')
    if(exercise!=='koivula-practice'){
      assert.equal(await text('feedback-title'),'Objective achieved')
      await reload()
      continue
    }
    await savedReplay()
    const yellow=await seek('Stopped in the yellow bay',/D · 0 km\/h/)
    const mirror=await seek('Interior mirror',/Interior mirror/)
    const shoulder=await seek('Over the right shoulder',/Over the right shoulder/)
    const shift=await seek('R selected',/R · 0 km\/h/)
    const blue=await seek('Whole car inside the blue bay',/R · /)
    const stop=await seek('Car stopped',/R · 0 km\/h/)
    const park=await seek('P selected',/P · 0 km\/h/)
    assert.ok(yellow<mirror && mirror<shoulder && shoulder<shift && shift<blue && blue<stop && stop<park)
    await reload()
    for(const level of ['serious','off']){
      await start(level)
      assert.equal(await by('road-caption').locator('.drive-action').textContent(),'')
      assert.match(await text('description'),/select D \(N\)/)
      await click('primary')
      await click('leave')
    }
    return {yellow,mirror,shoulder,shift,blue,stop,park,delayMs:400}
  }
}
