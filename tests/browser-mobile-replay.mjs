import assert from 'node:assert/strict'
import {replayBrowser} from './replay-browser.mjs'
import {visibleExplanation} from './browser-junction-guide.mjs'

export default async function mobileReplay(root,base) {
  const context=await root.context().browser().newContext({hasTouch:true})
  try {
    const page=await context.newPage()
    const errors=[]
    page.on('pageerror',error=>errors.push(error.message))
    const {by,click,ready,savedReplay}=await replayBrowser(page)
    const draw=()=>page.evaluate(()=>window.advance())
    await page.setViewportSize({width:390,height:844})
    await page.goto(base+'?seed=fixed')
    await ready()
    // Record a drive with a keyboard. Reopen it on a fresh touch-only page.
    await page.keyboard.press('Shift')
    await by('exercise').selectOption('koivula-right')
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await click('primary')
    await page.keyboard.down('ArrowUp')
    await page.evaluate(()=>{
      window.advance()
      for(let i=0;i<120 && document.getElementById('review').hidden;i++) window.advance(6)
    })
    await page.keyboard.up('ArrowUp')
    assert.ok(await by('review').isVisible())
    await savedReplay()
    await draw()

    async function visible(control) {
      const result=await control.evaluate(node=>{
        const road=document.querySelector('#viewport').getBoundingClientRect()
        const rect=node.getBoundingClientRect()
        const x=rect.left+rect.width/2,y=rect.top+rect.height/2
        return {roadTop:road.top,roadBottom:road.bottom,top:rect.top,bottom:rect.bottom,
          reachable:node.contains(document.elementFromPoint(x,y)),height:innerHeight,
          overflow:document.documentElement.scrollWidth-innerWidth}
      })
      const detail=JSON.stringify(result)
      assert.ok(result.roadTop>=-1 && result.roadBottom<=result.height+1,detail)
      assert.ok(result.top>=0 && result.bottom<=result.height+1 && result.reachable,detail)
      assert.ok(result.overflow<=1,detail)
    }
    async function tap(control) {
      await control.evaluate(node=>node.scrollIntoView({block:'center',behavior:'instant'}))
      await visible(control)
      const box=await control.boundingBox()
      await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2)
      await draw()
    }
    await visible(by('play'))
    await tap(by('play'))
    const playing=Number(await by('timeline').inputValue())
    await page.evaluate(()=>window.advance(5))
    assert.ok(Number(await by('timeline').inputValue())>playing)
    await tap(by('play'))
    const event=by('junction-moments').locator('button').last()
    const layouts=[[390,844],[320,520],[568,320],[667,375],[360,780]]
    for(const [width,height] of layouts) {
      await page.setViewportSize({width,height})
      await draw()
      await tap(by('timeline'))
      const tick=Number(await by('timeline').inputValue())
      assert.ok(Math.abs(tick/Number(await by('timeline').getAttribute('max'))-.5)<.05)
      await tap(by('camera'))
      assert.ok(await by('junction-paths').isHidden())
      await tap(by('camera'))
      assert.ok(await by('junction-paths').isVisible())
      await tap(event)
      assert.equal(await event.getAttribute('aria-current'),'time')
      // tap() checked the target. The collision now moves focus to the explanation.
      assert.equal(await by('timeline').inputValue(),await by('timeline').getAttribute('max'))
      await visibleExplanation(page)
      await visible(by('junction-phase'))
      const clearance=await by('junction-paths').evaluate(overlay=>{
        const svg=overlay.querySelector('svg'),box=svg.viewBox.baseVal
        const rect=svg.getBoundingClientRect()
        const farKerb=rect.top+(-4.1-box.y)*rect.height/box.height
        return farKerb-overlay.querySelector('#junction-caption').getBoundingClientRect().bottom
      })
      assert.ok(clearance>0,'Caption covers the junction at '+width+' px by '+(-clearance)+' px')
      if(width>height) await page.evaluate(()=>{
        const header=document.querySelector('header').getBoundingClientRect()
        const credit=document.querySelector('.map-credit').getBoundingClientRect()
        if (header.top < -1 || credit.bottom > innerHeight+1 || document.documentElement.scrollHeight > innerHeight+1)
          throw Error('Landscape replay should only scroll inside the controls '+JSON.stringify({
            width:innerWidth,height:innerHeight,top:header.top,bottom:credit.bottom,scrollY,
            body:document.body.scrollHeight,page:document.documentElement.scrollHeight,
          }))
      })
      if(process.env.ROUTE_SCREENSHOTS) await page.screenshot({path:'output/mobile-replay-'+width+'.png'})
      const impact=Number(await by('timeline').inputValue())
      assert.ok(impact>0 && impact<300)
      await by('replay-speed').selectOption('0.5')
      await tap(by('replay-lead'))
      assert.equal(await by('timeline').inputValue(),'0')
      await page.evaluate(()=>window.advance(4))
      assert.equal(await by('timeline').inputValue(),'2')
      if(process.env.ROUTE_SCREENSHOTS) await page.screenshot({path:'output/replay-lead-'+width+'.png'})
      await tap(by('replay-lead'))
      assert.equal(Number(await by('timeline').inputValue()),impact)
      assert.equal(await event.getAttribute('aria-current'),'time')
      await by('timeline').focus()
      await visible(by('timeline'))
    }
    await tap(by('primary'))
    assert.ok(await by('replay-tools').isHidden())
    assert.equal(await by('viewport').evaluate(node=>getComputedStyle(node).position),'relative')
    assert.deepEqual(errors,[])
    return {touch:true,saved:true,layouts:layouts.length}
  } finally { await context.close() }
}
