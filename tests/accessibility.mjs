import assert from 'node:assert/strict'
import axe from 'axe-core'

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
          // Axe cannot identify arrow glyphs as text or sample canvas backgrounds.
          if(measureText && el.matches('kbd[data-control],.location #place,.location #district-city')) {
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
