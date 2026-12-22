import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFile} from 'node:fs/promises'
import catalog from '../src/content/hazard-clips.json' with {type:'json'}
import {clipClock} from './clip-clock.mjs'

export default async function hazardIssue(page,base) {
  page.setDefaultTimeout(10000)
  const advance=await clipClock(page)
  const by=id=>page.locator('#'+id)
  const click=id=>by(id).evaluate(node=>node.click())
  const active=()=>page.evaluate(()=>document.activeElement.id)
  const issue=by('clip-issue'),dialog=by('issue-dialog')
  const description=by('issue-description')
  const ticks=[]
  await page.setViewportSize({width:320,height:680})
  await page.goto(base)
  await by('startup').waitFor({state:'hidden'})
  for(const [language,id,action,label] of [
    ['fi','soratie-uran-lahestyminen','cue','Ilmoita riskiklipin virheestä'],
    ['sv','metsatie-1','deadline','Rapportera ett fel i riskklippet'],
    ['en','koulukatu-1','review','Report a hazard clip issue'],
  ]) {
    const source=catalog.find(c=>c.id===id)
    await click('open-settings')
    await by('settings-language').selectOption(language)
    await page.keyboard.press('Escape')
    await click('open-clips')
    await by('clip-select').selectOption(id)
    await by('clip-start:enabled').waitFor()
    const title=await by('clip-select').evaluate(select=>select.selectedOptions[0].textContent)
    const cue=await by('clip-instructions').locator('span').textContent()
    assert.ok(await issue.isHidden())
    await advance(1)
    await click('clip-start')
    await advance(source.onset-source.start+7)
    assert.ok(await issue.isHidden())
    if(language!=='sv') await click('clip-react')
    await advance(800)
    await by('clip-result').waitFor()
    const before=await by('clip-progress').innerText()
    const result=await by('clip-result').innerText()
    await click('clip-'+action)
    if(action==='review') await advance(34)
    const frame=Number(await by('clip-seek').inputValue())
    if(action!=='review')assert.equal(frame+source.start,action==='cue'?source.onset:source.deadline)
    const tick=frame+source.start
    assert.equal(await issue.innerText(),label)
    await by(language==='sv'?'clip-deadline':'clip-response').focus()
    await page.keyboard.press('Tab')
    assert.equal(await active(),'clip-drive')
    assert.equal(await by('clip-drive').innerText(),{fi:'Aja tilanne itse',sv:'Kör själv',en:'Drive this situation'}[language])
    await page.keyboard.press('Tab')
    assert.equal(await active(),'clip-issue')
    await page.keyboard.press('Enter')
    await dialog.waitFor()
    assert.equal(await active(),'issue-description')
    assert.equal(await by('issue-heading').innerText(),label)
    assert.equal(await description.inputValue(),'')
    assert.ok(await by('issue-target').isHidden())
    assert.ok(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1))
    await advance(120)
    assert.equal(Number(await by('clip-seek').inputValue()),frame)
    const preview=await by('issue-context').innerText()
    const tickLabel={fi:'askel',sv:'steg',en:'tick'}[language]
    assert.ok(preview.includes('('+tickLabel+' '+frame+')'))
    assert.ok(preview.includes('('+tickLabel+' '+tick+')'))
    const citation={title:await by('clip-source').textContent(),url:await by('clip-source').getAttribute('href')}
    for(const item of [title,id,source.scenarioId,String(tick),citation.title,citation.url]) assert.ok(preview.includes(item),item)
    assert.ok(!preview.includes(result))
    const note='Tarkista & jämför · '+language
    await description.fill(note)
    // Let the actual draft handler run but keep the test entirely local.
    const fields=await by('issue-form').evaluate(form=>{
      form.addEventListener('submit',event=>event.preventDefault(),{once:true})
      form.requestSubmit(form.querySelector('[data-issue-text=draft]'))
      return Object.fromEntries(new FormData(form))
    })
    assert.deepEqual(fields,{title:label+' · '+id,body:note+'\n\n'+preview})
    const [download]=await Promise.all([page.waitForEvent('download'),click('download-issue')])
    assert.equal(download.suggestedFilename(),'ajovuoro-'+id+'-virheraportti.json')
    const path=await download.path()
    const report=JSON.parse(await readFile(path,'utf8'))
    const {replay,build}=report
    // Exact shape guards against accidentally including the learner's response,
    // progress or an unrelated practice drive that was open behind the clip.
    assert.deepEqual(report,{
      version:1,view:'hazard-clip',description:note,language,build,tick,replay,context:preview.split('\n'),
      clip:{id,title,frame,startTick:source.start,onset:source.onset-source.start,deadline:source.deadline-source.start,
        ...(source.cue?{cue}:{}),explanation:await by('clip-explanation').textContent(),citation}
    })
    assert.deepEqual(Object.keys(replay).sort(),['runs','scenarioId','seed','version'])
    assert.equal(replay.scenarioId,source.scenarioId)
    assert.equal(replay.version,source.version)
    assert.equal(replay.seed,source.seed)
    const reproduced=JSON.parse(execFileSync(process.execPath,['--import','tsx','scripts/simulate.mjs','replay',path,'--tick',String(tick)],{encoding:'utf8'}))
    assert.equal(reproduced.tick,tick)
    assert.equal(reproduced.scenarioId,source.scenarioId)
    ticks.push(tick)
    await page.keyboard.press('Escape')
    await dialog.waitFor({state:'hidden'})
    assert.equal(await active(),'clip-issue')
    await advance(1)
    assert.ok(await issue.evaluate(button=>{
      const box=button.getBoundingClientRect()
      return [box.top+2,box.bottom-2].every(y=>document.elementFromPoint(box.left+box.width/2,y)===button)
    }),'Report button covered after closing the dialog')
    assert.equal(await by('clip-progress').innerText(),before)
    assert.equal(await by('clip-result').innerText(),result)
    if(action==='review'){
      await advance(20)
      assert.equal(Number(await by('clip-seek').inputValue()),frame)
      await click('clip-review')
      await advance(20)
      assert.equal(Number(await by('clip-seek').inputValue()),frame+10)
    }
    await click('clip-leave')
    await click('open-issue')
    assert.ok(await by('issue-target').isVisible())
    assert.ok(!(await by('issue-context').textContent()).includes(id))
    assert.equal(await description.inputValue(),'')
    await page.keyboard.press('Escape')
  }
  return {languages:3,ticks,pausedReview:true,driveRestored:true}
}
