import assert from 'node:assert/strict'
import axe from 'axe-core'

// Inject only into the local test tab. No audit library is shipped with the game.
export async function accessibilityChecks(page) {
  await page.addScriptTag({content:axe.source})
  return async function check(name,{recheckDialog=false}={}) {
    const {violations,passes,incomplete}=await page.evaluate(async recheckDialog=>{
      const audit=await window.axe.run(document,{
        runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']},
        elementRef:recheckDialog,
      })
      // Scrolled-out dialog text can be reported as obscured. Require a positive
      // contrast result for the very same element after bringing it into view.
      const contrast=recheckDialog && audit.incomplete.find(rule=>rule.id==='color-contrast')
      const resolved=new Set()
      if(contrast) {
        for(const node of contrast.nodes) {
          const el=node.element, dialog=el.closest('dialog[open]')
          if(!dialog) continue
          const box=el.getBoundingClientRect(), bounds=dialog.getBoundingClientRect()
          if(box.top>=bounds.top && box.bottom<=bounds.bottom) continue
          const top=dialog.scrollTop
          try {
            el.scrollIntoView({block:'center',behavior:'instant'})
            await new Promise(requestAnimationFrame)
            const retry=await window.axe.run(el,{runOnly:['color-contrast'],elementRef:true})
            audit.violations.push(...retry.violations)
            if(retry.passes.some(rule=>rule.nodes.some(item=>item.element===el))) resolved.add(node)
          } finally {
            dialog.scrollTop=top
          }
        }
      }
      return {
        violations:audit.violations.flatMap(rule=>rule.nodes.map(node=>
          rule.id+' '+node.target.join(' ')+' '+node.failureSummary)),
        passes:audit.passes.length,
        incomplete:audit.incomplete.filter(rule=>rule!==contrast || rule.nodes.some(node=>!resolved.has(node)))
          .map(rule=>rule.id),
      }
    },recheckDialog)
    assert.ok(passes>0,name+' did not run any applicable checks')
    assert.equal(violations.length,0,name+'\n'+violations.join('\n'))
    return incomplete
  }
}
