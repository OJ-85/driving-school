import assert from 'node:assert/strict'
import {checkPlayback} from './playback-visibility.mjs'
import {openDue} from './browser-hazard-practice.mjs'

export default async function theoryHazardTouch(root,base) {
  const cases=[
    ['en','What change should you be ready','Back to the theory question'],
    ['sv','Vilken förändring behöver du','Tillbaka till teorifrågan'],
    ['en','What change should you be ready',null,'Passing the school','You can continue with theory','Read the description'],
    ['sv','Vilken förändring behöver du',null,'Förbi skolan','Du kan fortsätta med teorin','Läs beskrivningen'],
    ['fi','Mihin muutokseen sinun pitää',null,'Koulun kohta','Voit jatkaa teoriaa','Katso tilanteen'],
  ]
  for (const [language,prompt,back,title,help,description] of cases) {
    const context=await root.context().browser().newContext({hasTouch:true,viewport:{width:390,height:844}})
    try {
      await context.addInitScript(noGraphics=>{
        if(noGraphics){
          const original=HTMLCanvasElement.prototype.getContext
          HTMLCanvasElement.prototype.getContext=function(type,...args){
            return type.startsWith('webgl') ? null : original.call(this,type,...args)
          }
        }
        let time=0, queue=[]
        window.requestAnimationFrame=fn=>queue.push(fn)
        window.advance=ticks=>{
          for(let i=0;i<ticks;i+=8){
            time+=Math.min(8,ticks-i)*1000/60+.000001
            const batch=queue
            queue=[]
            batch.forEach(fn=>fn(time))
          }
        }
      },!back)
      const page=await context.newPage()
      page.setDefaultTimeout(12000)
      const field=id=>page.locator('#'+id)
      const step=n=>page.evaluate(n=>window.advance(n),n)
      await page.goto(base)
      await field('startup').waitFor({state:'hidden'})
      await field('open-settings').evaluate(node=>node.click())
      await field('settings-language').evaluate((node,lang)=>{
        node.value=lang
        node.dispatchEvent(new Event('change',{bubbles:true}))
      },language)
      await page.locator('#settings form[method="dialog"] button').evaluate(node=>node.click())
      await openDue(page,'riski-koulu',prompt)
      await field('theory-answers').locator('input[value="0"]').tap()
      await field('theory-submit').tap()
      await field('theory-feedback').waitFor()
      if(!back){
        assert.ok(await field('theory-drive').isHidden(),'Practice offers a drive that cannot start')
        assert.ok(await field('theory-clip').isHidden())
        assert.ok(await field('theory-description').isVisible())
        assert.equal(await field('theory-drive-unavailable').locator('strong').innerText(),title)
        assert.ok((await field('theory-drive-unavailable').innerText()).includes(help))
        assert.ok(await field('theory-drive-goal').isVisible())
        assert.ok(await field('theory-schedule').isVisible())
        await field('theory-next').tap()
        assert.ok(await field('theory-answers').locator('input').first().isEnabled())
        await field('theory-leave').tap()
        await field('open-theory-exam').evaluate(node=>node.click())
        await field('te-start').tap()
        await field('te-finish').tap()
        await field('te-submit').tap()
        await field('te-mistakes').locator('summary').tap()
        await field('te-mistakes').locator('button[data-index="65"]').tap()
        await field('theory-description').locator('p').waitFor()
        assert.ok(await field('te-review-drive').isHidden())
        assert.ok(await field('te-review-clip').isHidden())
        assert.ok((await field('te-review-drive-unavailable').innerText()).includes(help))
        assert.ok(await field('te-review-drive-goal').isVisible())
        assert.ok(await field('theory-play').isHidden())
        assert.ok((await field('theory-media-status').innerText()).includes(description))
        await field('te-review-back').tap()
        assert.ok(await field('te-scores').isVisible())
        continue
      }
      const schedule=await field('theory-schedule').innerText()
      assert.ok(schedule)
      await field('theory-clip').tap()
      assert.equal(await field('clip-select').inputValue(),'koulukatu-1')
      assert.equal(await field('clip-leave').innerText(),back)
      await field('clip-start').tap()
      await step(165)
      await checkPlayback(page)
      await field('clip-react').tap()
      await step(200)
      assert.match(await field('clip-progress').innerText(),/1\/50/)
      assert.ok(await field('clip-drive').isHidden())
      assert.ok(await field('clip-drive-help').isVisible())
      await field('clip-response').tap()
      const frame=await field('clip-seek').inputValue()
      await field('clip-issue').tap()
      assert.match(await field('issue-context').innerText(),/koulukatu-1/)
      await field('issue-dialog').locator('button[data-issue-text=close]').tap()
      assert.equal(await field('clip-seek').inputValue(),frame)
      await field('clip-leave').tap()
      await field('theory-feedback').waitFor()
      assert.equal(await field('theory-schedule').innerText(),schedule)
      assert.ok((await field('theory-question').innerText()).startsWith(prompt))
      assert.ok(await field('theory-answers').locator('input[value="0"]').isChecked())
      await field('theory-issue').tap()
      assert.match(await field('issue-context').innerText(),/riski-koulu/)
      assert.doesNotMatch(await field('issue-context').innerText(),/koulukatu-1/)
      await field('issue-dialog').locator('button[data-issue-text=close]').tap()
      await field('theory-next').tap()
      assert.ok(await field('theory-clip').isHidden())
      assert.ok(await field('theory-answers').locator('input').first().isEnabled())
    } finally {await context.close()}
  }
  return {touch:['en','sv'],textFallback:['en','sv','fi']}
}
