import assert from 'node:assert/strict'
import axe from 'axe-core'

// Inject only into the local test tab. No audit library is shipped with the game.
export async function accessibilityChecks(page) {
  await page.addScriptTag({content:axe.source})
  return async function check(name) {
    const {violations,passes,incomplete}=await page.evaluate(async()=>{
      const audit=await window.axe.run(document,{
        runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']},
      })
      return {
        violations:audit.violations.flatMap(rule=>rule.nodes.map(node=>
          rule.id+' '+node.target.join(' ')+' '+node.failureSummary)),
        passes:audit.passes.length,
        incomplete:audit.incomplete.map(rule=>rule.id),
      }
    })
    assert.ok(passes>0,name+' did not run any applicable checks')
    assert.equal(violations.length,0,name+'\n'+violations.join('\n'))
    return incomplete
  }
}
