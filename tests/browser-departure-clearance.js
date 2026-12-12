// Pull out using the steering cues and replay the closest approach to the passing car.
async root => {
  const context=await root.context().browser().newContext()
  try {
    await context.addInitScript(()=>{
      let time=0, callbacks=[]
      window.requestAnimationFrame=fn=>callbacks.push(fn)
      window.advanceDeparture=()=>{
        time+=1000/60+0.000001
        const work=callbacks
        callbacks=[]
        work.forEach(fn=>fn(time))
      }
    })
    const page=await context.newPage()
    await page.goto(root.url())
    const field=id=>page.locator('#'+id)
    const click=id=>field(id).evaluate(node=>node.click())
    async function drive(wait){
      await field('startup').waitFor({state:'hidden'})
      await field('exercise').selectOption('koivula-departure')
      await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
      await click('primary')
      await page.evaluate(wait=>{
        const field=id=>document.getElementById(id)
        const held=new Set()
        function key(code,down){
          if(held.has(code)===down) return
          if(down) held.add(code)
          else held.delete(code)
          window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true}))
        }
        window.advanceDeparture()
        for(let tick=0;tick<1500 && field('review').hidden;tick++){
          const cue=field('description').textContent
          key('Digit1',tick===5)
          key('KeyQ',tick===10)
          key('KeyZ',tick===15)
          key('ArrowUp',tick>=wait)
          key('KeyA',cue.startsWith('Ohjaa vasemmalle'))
          key('KeyD',cue.startsWith('Ohjaa oikealle'))
          window.advanceDeparture()
        }
        for(const code of held) key(code,false)
        if(field('review').hidden) throw Error('Curb departure did not finish')
      },wait)
    }
    await drive(135)
    const title='Liian pieni väli takaa tulevaan autoon'
    await field('feedback').filter({hasText:title}).waitFor()
    await click('review')
    async function seekPass(){
      await field('rule-events').getByRole('button',{name:new RegExp(title)}).evaluate(node=>node.click())
      if(await field('timeline').inputValue()!=='245') throw Error('Wrong curb departure replay frame')
      const feedback=await field('rule-events').textContent()
      if(!['35 cm','12 km/h','27 km/h'].every(value=>feedback.includes(value))) throw Error('Missing clearance or vehicle speed')
    }
    await seekPass()
    await page.reload()
    await field('startup').waitFor({state:'hidden'})
    await click('open-history')
    await click('history-replay')
    await seekPass()
    await page.reload()
    await drive(300)
    await field('feedback-title').filter({hasText:'Turvallinen liikkeellelähtö'}).waitFor()
    return {closestTick:245,clearanceCm:35,learnerKmh:12,passingCarKmh:27,savedReplay:true,safeDeparture:true}
  } finally { await context.close() }
}
