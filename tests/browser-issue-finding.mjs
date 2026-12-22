import assert from 'node:assert/strict'
import { replayBrowser } from './replay-browser.mjs'

// A missed mirror, blind spot and indicator are all assessed at the first
// movement. The report must use the chosen row, even after reloading history.
export default async function issueFinding(page,base) {
  const {by,text,ready,click,language,reload}=await replayBrowser(page)
  const rows=by('rule-events').locator('li>button:first-child')
  const target=by('issue-target')
  const activate=async button=>{
    await button.focus()
    await page.keyboard.press('Enter')
  }
  const seek=tick=>by('timeline').evaluate((node,tick)=>{
    node.value=String(tick)
    node.dispatchEvent(new Event('input',{bubbles:true}))
  },tick)
  let downloads=0
  async function report(index,download=false){
    const tick=Number(await by('timeline').inputValue())
    await click('open-issue')
    const label=await target.evaluate(node=>node.selectedOptions[0].textContent)
    assert.equal(await target.inputValue(),String(index+1),'Unexpected report target '+label)
    if(index>=0){
      const title=(await rows.nth(index).textContent()).split(' · ').slice(1).join(' · ')
      assert.ok(label.endsWith(' · '+title),label+' should match '+title)
      assert.ok((await text('issue-context')).includes(title))
      // Inspect the native form locally. Do not send a draft to GitHub.
      await by('issue-description').fill('Test '+index)
      await by('issue-form').evaluate(form=>{
        form.addEventListener('submit',event=>event.preventDefault(),{once:true})
        form.requestSubmit(form.querySelector('[data-issue-text=draft]'))
      })
      assert.ok((await by('issue-subject').inputValue()).endsWith(' · '+title))
      assert.equal(await by('issue-body').inputValue(),'Test '+index+'\n\n'+await text('issue-context'))
    } else await by('issue-description').fill('Frame only')
    let data
    if(download){
      const [file]=await Promise.all([page.waitForEvent('download'),click('download-issue')])
      const stream=await file.createReadStream()
      stream.setEncoding('utf8')
      let content=''
      for await(const part of stream)content+=part
      data=JSON.parse(content)
      assert.equal(data.tick,tick)
      assert.equal(data.replay.scenarioId,'koivula-departure')
      assert.equal(data.context.join('\n'),await text('issue-context'))
      if(index<0) assert.ok(!('event' in data))
      else assert.equal(data.event.tick,tick)
      downloads++
    }
    await page.keyboard.press('Escape')
    return data
  }

  await page.goto(base+'?seed=fixed')
  await ready()
  await language('en')
  await by('exercise').selectOption('koivula-departure')
  await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
  await click('primary')
  await page.evaluate(()=>window.advance())
  await page.keyboard.down('ArrowUp')
  await page.evaluate(()=>{for(let i=0;i<180 && document.getElementById('review').hidden;i++)window.advance(8)})
  await page.keyboard.up('ArrowUp')
  const direct=[]
  for(const i of [0,1,2]){
    await activate(rows.nth(i))
    direct.push(Number(await by('timeline').inputValue()))
    await report(i)
    await click('primary')
    assert.ok(await rows.nth(i).evaluate(node=>node===document.activeElement))
  }
  await click('review')
  assert.equal(await by('rule-events').locator('[aria-current=true]').count(),0)
  await by('replay-tools').waitFor()
  const reports=[]
  for(const i of [0,1,2]){
    await activate(rows.nth(i))
    await click('camera')
    reports.push(await report(i,true))
  }
  const tick=reports[0].tick
  assert.deepEqual(direct,[tick,tick,tick])
  assert.ok(tick>0 && reports.every(item=>item.tick===tick))
  assert.equal(new Set(reports.map(item=>item.event.title)).size,3)
  await click('replay-lead')
  await report(-1)
  await click('replay-lead')
  await report(2)
  await seek(tick+1)
  assert.equal(await by('rule-events').locator('[aria-current=true]').count(),0)
  assert.equal(await text('moment-status'),'')
  await seek(tick)
  await report(-1,true)
  await activate(rows.last())
  const last=await by('timeline').inputValue()
  await seek(tick)
  await seek(last)
  await report(3)

  for(const locale of ['fi','sv','en']){
    await reload()
    await language(locale)
    await click('open-history')
    const saved=by('saved-events').locator('li>button:first-child')
    await saved.nth(2).waitFor()
    await activate(saved.nth(2))
    await by('replay-tools').waitFor()
    const archive=await report(2,true)
    // History also stores translations for reports shared without a replay.
    const {titles,...original}=archive.event
    assert.deepEqual(original,reports[2].event)
    if(locale!=='fi') assert.ok(archive.context.some(line=>line.endsWith(titles[locale])))
    assert.deepEqual(archive.replay,reports[2].replay)
    assert.equal(archive.language,locale)
    await activate(rows.nth(1))
    await report(1)
    await click('primary')
    await saved.first().waitFor()
    await activate(saved.first())
    await by('replay-tools').waitFor()
    await report(0)
  }
  return {simultaneous:3,tick,downloads,languages:3,archived:true,leadUp:true}
}
