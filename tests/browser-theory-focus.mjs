import assert from 'node:assert/strict'
import {checkReadable} from './playback-visibility.mjs'

// The practice title can already have focus when the first media question
// replaces the loading screen. An exam jump can also insert video above it.
export default async function theoryFocus(root,base) {
  const languages=['fi','sv','en']
  for(const language of languages) {
    const context=await root.context().browser().newContext({viewport:{width:320,height:680}})
    try {
      const page=await context.newPage()
      const field=id=>page.locator('#'+id)
      const key=name=>page.keyboard.press(name)
      const click=id=>field(id).click()
      async function checkQuestion(title,answers) {
        await field('theory-play').waitFor()
        const heading=field(title)
        assert.ok(await heading.evaluate(el=>el===document.activeElement))
        await checkReadable(heading)
        const inputs=field(answers+' input')
        for(let i=0;i<6 && !await inputs.first().evaluate(el=>el===document.activeElement);i++) await key('Tab')
        const count=await inputs.count()
        assert.ok(count>=2)
        for(let i=0;i<count;i++) {
          if(i) await key('ArrowDown')
          assert.ok(await inputs.nth(i).evaluate(el=>{
            const style=getComputedStyle(el)
            return el===document.activeElement && style.outlineStyle==='solid' && parseFloat(style.outlineWidth)>=2
          }),language+' '+answers+' missing focus on option '+i)
          await checkReadable(field(answers+' label').nth(i))
        }
      }
      await page.goto(base)
      await field('startup').waitFor({state:'hidden'})
      await click('open-settings')
      await field('settings-language').selectOption(language)
      await key('Escape')
      await page.evaluate(()=>{Math.random=()=>.41})
      await click('open-theory')
      await checkQuestion('theory-question','theory-answers')
      await key('Tab')
      assert.ok(await field('theory-submit').evaluate(el=>el===document.activeElement))
      await key('Enter')
      await field('theory-feedback').waitFor()
      await checkReadable(field('theory-verdict'))
      await click('theory-leave')
      await click('open-theory-exam')
      await click('te-start')
      await field('te-jump').selectOption('65')
      await click('te-go')
      await checkQuestion('te-title','te-answers')
    } finally {await context.close()}
  }
  return {languages,width:320,practice:true,exam:true}
}
