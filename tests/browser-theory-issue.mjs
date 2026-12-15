import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {openDue} from './browser-hazard-practice.mjs'
import {accessibilityChecks} from './accessibility.mjs'

const labels={
  fi:'Ilmoita kysymyksen virheestä',
  sv:'Rapportera ett fel i frågan',
  en:'Report a question issue',
}
const note='Tarkista kohta A & B + 1. ÅÄÖ'

export async function questionReport(page,language,id,{exam=false,clip,comparison}={}) {
  const field=id=>page.locator('#'+id)
  const trigger=field(exam?'te-review-issue':'theory-issue')
  const prompt=await field(exam?'te-title':'theory-question').innerText()
  const reason=await field(exam?'te-review-reason':'theory-reason').innerText()
  const law=field(exam?'te-review-law':'theory-law')
  const expected=await page.locator(exam?'#te-review-choices [data-answer=correct] span':'#theory-verdict span').innerText()
  assert.equal(await trigger.innerText(),labels[language])
  await trigger.focus()
  await page.keyboard.press('Enter')
  const dialog=page.getByRole('dialog',{name:labels[language],exact:true})
  await dialog.waitFor()
  const description=field('issue-description')
  assert.ok(await description.evaluate(node=>document.activeElement===node))
  assert.equal(await description.inputValue(),'')
  assert.ok(await field('issue-target').isHidden())
  assert.ok(await field('issue-context').isVisible())
  assert.ok(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth))
  const preview=await field('issue-context').textContent()
  const draft=dialog.locator('[data-issue-text=draft]')
  if(!exam) {
    await description.fill('   ')
    await draft.click()
    assert.ok(await description.evaluate(node=>!node.validity.valid))
    assert.equal(await field('theory-play').innerText(),'Resume playback')
    await (await accessibilityChecks(page))('theory issue dialog')
  }
  await description.fill(note)
  const download=page.waitForEvent('download')
  await field('download-issue').click()
  const file=await download
  assert.equal(file.suggestedFilename(),'ajovuoro-'+id+'-virheraportti.json')
  const report=JSON.parse(await readFile(await file.path(),'utf8'))
  // The exact field set is intentional. No learner answer, exam details, or driving data.
  assert.deepEqual(report,{
    version:1,view:'theory',language,build:report.build,description:note,context:preview.split('\n'),
    question:{id,kind:clip?'risk':comparison?'picture':'text',prompt,contentLanguage:language,
      expectedAnswer:expected,explanation:reason,citation:{title:await law.innerText(),url:await law.getAttribute('href')},
      ...(clip?{clip}:{}),...(comparison?{comparison}:{})},
  })
  for(const part of [id,prompt,await law.innerText(),report.build]) assert.ok(preview.includes(part))
  if (!exam) {
    const popup=page.waitForEvent('popup')
    await draft.click()
    const tab=await popup
    await tab.waitForURL('https://github.com/OJ-85/driving-school/issues/new?**')
    const query=new URL(tab.url()).searchParams
    assert.deepEqual([...query.keys()],['title','body'])
    assert.equal(query.get('title'),labels[language]+' · '+id)
    assert.equal(query.get('body').replace(/\r\n/g,'\n'),note+'\n\n'+preview)
    await tab.close()
  }
  await page.keyboard.press('Escape')
  await dialog.waitFor({state:'hidden'})
  assert.ok(await trigger.evaluate(node=>node===document.activeElement))
}

export default async function theoryIssue(page,base) {
  let drafts=0
  await page.context().route('https://github.com/**',route=>{
    drafts++
    return route.fulfill({contentType:'text/html',body:'<title>Local draft test</title>'})
  })
  await page.setViewportSize({width:320,height:680})
  await page.goto(base)
  const field=id=>page.locator('#'+id)
  await field('startup').waitFor({state:'hidden'})
  await field('open-settings').click()
  await field('settings-language').selectOption('en')
  await page.keyboard.press('Escape')
  await openDue(page,'riski-koulu','What change should you be ready')
  assert.ok(await field('theory-issue').isHidden())
  await field('theory-answers').locator('input').first().check()
  await field('theory-submit').click()
  await field('theory-play').click()
  await questionReport(page,'en','riski-koulu',{clip:'koulukatu-1'})
  assert.equal(drafts,1)
  await field('theory-leave').click()
  await field('open-issue').click()
  assert.ok(await field('issue-target').isVisible())
  assert.equal(await field('issue-description').inputValue(),'')
  assert.ok(!(await field('issue-context').textContent()).includes('riski-koulu'))
  assert.equal(await field('issue-heading').innerText(),'Report an issue')
  return {drafts,driveReportRestored:true}
}
