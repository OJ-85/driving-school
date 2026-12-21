import assert from 'node:assert/strict'
import axe from 'axe-core'

// Axe cannot always determine the background of text over a WebGL scene.
// Check the opaque backdrop of each label and measure control edges separately.
export async function checkContrast(locator,text=false) {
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
    // The grade bar has a hard stop, so the digit and border touch just
    // two solid colours. Check both even if one is outside the digit.
    const grade=node.matches('.history-sample') && style.backgroundImage!=='none'
    if(grade) {
      const stops=[...style.backgroundImage.matchAll(/(rgb\([^)]+\)) ([\d.]+)%/g)]
      if(stops.length!==2 || stops[0][2]!==stops[1][2]) throw Error('Unexpected grade fill '+style.backgroundImage)
      surfaces.push(stops[0][1],stops[1][1])
    }
    if(text){
      let background=node
      while(getComputedStyle(background).backgroundColor===transparent) background=background.parentElement
      for(let el=node;el;el=el.parentElement){
        const layer=getComputedStyle(el)
        if(layer.opacity!=='1' || layer.filter!=='none' || layer.mixBlendMode!=='normal')
          throw Error('Cannot measure blended text on '+node.id)
      }
      if(!grade) {
        if(getComputedStyle(background).backgroundImage!=='none') throw Error('Expected a solid text background')
        surfaces.push(getComputedStyle(background).backgroundColor)
      }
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

// Inject only into the local test tab. No audit library is shipped with the game.
export async function accessibilityChecks(page) {
  await page.addScriptTag({content:axe.source})
  return async function check(name,{recheckContrast=false,measureText}={}) {
    const {violations,passes,incomplete,measure,unresolved}=await page.evaluate(async ({recheckContrast,measureText})=>{
      const audit=await window.axe.run(document,{
        runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']},
        elementRef:recheckContrast,
      })
      // Scrolled-out panel text can be reported as obscured. Require a positive
      // contrast result for the very same element after bringing it into view.
      const contrast=recheckContrast && audit.incomplete.find(rule=>rule.id==='color-contrast')
      const measure=[],unresolved=[]
      if(contrast) {
        for(const node of contrast.nodes) {
          const el=node.element, panel=el.closest('dialog[open],aside')
          // Measure solid backgrounds directly for arrow glyphs, canvas overlays
          // and sign-library text scrolled behind a pinned sign.
          if(measureText && el.matches('kbd[data-control],.location #place,.location #district-city,#sign-library *,.history-sample,body.clips-open .mirror span')) {
            measure.push(node.target[0])
            continue
          }
          if(!panel) {
            unresolved.push(node.target)
            continue
          }
          const top=panel.scrollTop, pageTop=window.scrollY
          try {
            el.scrollIntoView({block:'center',behavior:'instant'})
            await new Promise(requestAnimationFrame)
            const retry=await window.axe.run(el,{runOnly:['color-contrast'],elementRef:true})
            audit.violations.push(...retry.violations)
            if(!retry.passes.some(rule=>rule.nodes.some(item=>item.element===el))) unresolved.push(node.target)
          } finally {
            panel.scrollTop=top
            window.scrollTo({top:pageTop,behavior:'instant'})
          }
        }
      }
      return {
        violations:audit.violations.flatMap(rule=>rule.nodes.map(node=>
          rule.id+' '+node.target.join(' ')+' '+node.failureSummary)),
        passes:audit.passes.length,
        measure,unresolved,
        incomplete:audit.incomplete.filter(rule=>rule!==contrast || unresolved.length)
          .map(rule=>rule.id),
      }
    },{recheckContrast,measureText:!!measureText})
    assert.ok(passes>0,name+' did not run any applicable checks')
    assert.equal(violations.length,0,name+'\n'+violations.join('\n'))
    for(const selector of measure) await measureText(page.locator(selector))
    if(unresolved.length) console.log(name+' contrast needs review',JSON.stringify(unresolved))
    return incomplete
  }
}
