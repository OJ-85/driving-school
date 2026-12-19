import assert from 'node:assert/strict'
import {accessibilityChecks} from './accessibility.mjs'
import {checkPlayback,checkReadable} from './playback-visibility.mjs'

// Axe cannot always determine the background of text over a WebGL scene.
// Check the opaque backdrop of each label and measure control edges separately.
async function checkContrast(locator,text=false) {
  const ratios=await locator.evaluate((node,text)=>{
    const style=getComputedStyle(node)
    const luminance=color=>{
      const channels=color.match(/[\d.]+/g).map(Number)
      if(channels.length!==3) throw Error('Expected an opaque colour: '+color)
      const [r,g,b]=channels.map(value=>{
        const c=value/255
        return c<=0.04045 ? c/12.92 : ((c+0.055)/1.055)**2.4
      })
      return .2126*r+.7152*g+.0722*b
    }
    const edge=luminance(text?style.color:style.borderTopColor)
    const surfaces=[]
    const transparent='rgba(0, 0, 0, 0)'
    if(text){
      let background=node
      while(getComputedStyle(background).backgroundColor===transparent) background=background.parentElement
      for(let el=node;el;el=el.parentElement){
        const layer=getComputedStyle(el)
        if(layer.opacity!=='1' || layer.filter!=='none' || layer.mixBlendMode!=='normal')
          throw Error('Cannot measure blended text on '+node.id)
      }
      if(getComputedStyle(background).backgroundImage!=='none') throw Error('Expected a solid text background')
      surfaces.push(getComputedStyle(background).backgroundColor)
    }else{
      if(!parseFloat(style.borderTopWidth)) return [0]
      surfaces.push(getComputedStyle(document.documentElement).backgroundColor)
      if(style.backgroundColor!==transparent) surfaces.push(style.backgroundColor)
    }
    return surfaces.map(color=>{
      const fill=luminance(color)
      return (Math.max(edge,fill)+.05)/(Math.min(edge,fill)+.05)
    })
  },text)
  assert.ok(ratios.every(value=>value>=(text?4.5:3)),locator+' contrast '+ratios)
}

// A real first visit opens Lesson 1 and leaves the tools disclosure closed.
// Exercise keyboard navigation with the same defaults and scroll containers.
export default async function menuAccessibility(root,base) {
  const review=new Set()
  const results=[]
  const errors=[]
  async function journey(page,language,width,height) {
    page.on('pageerror',error=>errors.push(error.message))
    await page.addInitScript(()=>Object.defineProperty(navigator,'webdriver',{get:()=>false}))
    const by=id=>page.locator('#'+id)
    const key=name=>page.keyboard.press(name)
    await page.goto(base+'?seed=fixed')
    await by('startup').waitFor({state:'hidden'})
    const check=await accessibilityChecks(page)
    const audit=async id=>{
      await by(id).waitFor()
      const name=language+' '+id
      for(const rule of await check(name,{recheckContrast:true,measureText:el=>checkContrast(el,true)})) review.add(rule)
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),name+' scrolls horizontally')
    }
    const focus=async id=>assert.ok(await by(id).evaluate(node=>node===document.activeElement),'Expected focus on '+id)
    const visibleText=selector=>checkReadable(page.locator(selector))
    const tabTo=async selector=>{
      for(let i=0;i<24;i++) {
        await key('Tab')
        const step=await page.evaluate(async selector=>{
          // Keyboard scrolling can animate. A wrapped link's bounding box
          // also contains blank space, so hit-test the individual lines.
          const el=document.activeElement, deadline=performance.now()+1200
          let coveredBy
          do {
            await new Promise(resolve=>requestAnimationFrame(resolve))
            const rects=[...el.getClientRects()]
            if(rects.length && rects.every(r=>{
              const front=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)
              coveredBy=front?.id||front?.tagName||'outside viewport'
              return el.contains(front) && r.top>=-1 && r.bottom<=innerHeight+1
            })) return {found:el.matches(selector),visible:true}
          } while(performance.now()<deadline)
          return {id:el.id||el.tagName,visible:false,coveredBy,top:el.getBoundingClientRect().top}
        },selector)
        assert.ok(step.visible,language+' '+step.id+' at '+step.top+' covered by '+step.coveredBy+' on path to '+selector)
        if(step.found) return
      }
      assert.fail('Tab did not reach '+selector)
    }
    const activate=async id=>{await tabTo('#'+id);await key('Enter')}
    await by('open-settings').focus()
    await key('Enter')
    await by('settings-language').selectOption(language)
    await key('Escape')
    await by('settings').waitFor({state:'hidden'})
    await focus('open-settings')
    await audit('lesson-picker')
    await checkContrast(by('lesson'))
    await activate('solo-mode')
    await by('exercise').waitFor()
    assert.equal(await by('tools-menu').evaluate(menu=>menu.open),false)
    await activate('tools-summary')
    await by('physics-loading').waitFor({state:'hidden'})
    await audit('open-theory')
    await checkContrast(by('open-theory'))
    // Keep the question order reproducible across browser runs.
    await page.evaluate(()=>{Math.random=()=>.41})
    await activate('open-theory')
    await by('theory-play').waitFor()
    await visibleText('#theory-question')
    await audit('theory-form')
    // In compact playback, only active indicators and gauges need space.
    const hazards={fi:'Hätävilkut',sv:'Varningsblinkers',en:'Hazard lights'}
    const horn={fi:'Torvi',sv:'Signalhorn',en:'Horn'}
    assert.equal(await by('hazard-switch').getAttribute('aria-label'),hazards[language])
    assert.equal(await by('hazard-switch svg').getAttribute('aria-hidden'),'true')
    assert.equal(await by('horn-switch').textContent(),horn[language])
    for(const [id,name] of [['hazard-switch',hazards[language]],['horn-switch',horn[language]]]){
      assert.ok(await by(id).isDisabled())
      assert.equal(await page.getByRole('button',{name,exact:true}).count(),width===1280?1:0)
    }
    await checkPlayback(page)
    for(const label of await page.locator('.mirror span,#place,#speed,#auto-steer,#district-city:visible').all())
      await checkContrast(label,true)
    if(width===320){
      await page.evaluate(()=>{document.documentElement.style.fontSize='130%'})
      await checkPlayback(page)
      await page.evaluate(()=>document.documentElement.style.removeProperty('font-size'))
      await page.setViewportSize({width:640,height:440})
      await checkPlayback(page)
      await page.setViewportSize({width,height:680})
    }
    await checkContrast(by('theory-answers label').first())
    await focus('theory-question')
    await tabTo('#theory-answers input')
    await visibleText('#theory-answers label:has(:focus)')
    await key('Space')
    await activate('theory-submit')
    await audit('theory-feedback')
    await focus('theory-verdict')
    await visibleText('#theory-verdict')
    await activate('theory-leave')
    await focus('open-theory')
    await key('Shift+Tab')
    await focus('open-theory-exam')
    await key('Enter')
    await audit('te-intro')
    await focus('te-title')
    await activate('te-start')
    await audit('te-questions')
    await visibleText('#te-title')
    await checkContrast(by('te-answers label').first())
    await focus('te-title')
    await tabTo('#te-answers input')
    await visibleText('#te-answers label:has(:focus)')
    await key('Space')
    await activate('te-finish')
    await audit('te-confirm')
    await focus('te-title')
    await activate('te-submit')
    await audit('te-result')
    await focus('te-title')
    await activate('te-leave')
    await focus('open-theory-exam')
    // Keep Start under the pointer when switching from keys to the mouse.
    await by('exercise').focus()
    await key('Home')
    await by('exercise').selectOption('koivula-stopped-at-crossing')
    await focus('exercise')
    await page.waitForFunction(()=>document.querySelector('#exercise:focus-visible'))
    const box=await by('primary').boundingBox()
    assert.ok(box && box.y>=0 && box.y+box.height<=height,language+' Start scrolled away after selecting an exercise')
    await page.mouse.click(box.x+box.width/2,box.y+box.height/2)
    await page.locator('#drive-panel[data-mode=drive]').waitFor({timeout:5000})
    results.push({language,width})
  }
  for(const [language,width,height] of [['fi',1024,600],['sv',320,680],['en',1280,720]]) {
    const context=await root.context().browser().newContext({viewport:{width,height}})
    try { await journey(await context.newPage(),language,width,height) }
    finally { await context.close() }
  }
  assert.deepEqual(errors,[])
  assert.ok(!review.has('color-contrast'),'Unresolved menu or theory contrast')
  return {results,manualReview:[...review]}
}
