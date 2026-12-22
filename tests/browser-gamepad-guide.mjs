import assert from 'node:assert/strict'
import { replayBrowser } from './replay-browser.mjs'
import { checkContrast } from './accessibility.mjs'

export default async function gamepadGuide(page,base) {
  page.setDefaultTimeout(7500)
  const {by,text,ready,click,language,reload,savedReplay}=await replayBrowser(page)
  await page.addInitScript(()=>{
    const pad={index:0,id:'Driving gamepad',mapping:'standard',connected:true,axes:[0,0,0,0],
      buttons:Array.from({length:17},()=>({pressed:false,value:0}))}
    window.pad=pad
    Object.defineProperty(navigator,'getGamepads',{value:()=>[pad.connected ? pad : null]})
  })
  await page.setViewportSize({width:320,height:780})
  await page.goto(base+'?seed=fixed')
  await ready()
  await click('open-settings')
  await by('keyboard-panel summary').evaluate(n=>{if(!n.parentElement.open)n.click()})
  await by('binding-clutchDown').selectOption('KeyO')
  await page.locator('#settings form[method=dialog] button').evaluate(n=>n.click())
  const help=by('wheel-guide'),action=by('road-caption .drive-action')
  const advance=()=>page.evaluate(()=>window.advance(3))
  const start=async id=>{
    await by('exercise').selectOption(id)
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await click('primary')
    await advance()
    await advance()
  }
  for(const [lang,title,centre] of [['fi','Peliohjain käytössä','RS keskelle'],
    ['sv','Spelkontroll ansluten','RS till mitten'],['en','Gamepad connected','RS to centre']]){
    await language(lang)
    await advance()
    await help.waitFor()
    if(!await help.evaluate(node=>node.open))await help.locator('summary').press('Enter')
    assert.equal(await help.locator('summary').textContent(),title)
    const rows=await help.locator('dd').allTextContents()
    for(const entry of ['RS ↓ · O',centre+' · L','LB + X · 9','R3 + → · E','LT · ↓'])
      assert.ok(rows.includes(entry),rows.join(' / '))
    assert.ok(await help.evaluate(el=>el.scrollWidth<=el.clientWidth))
    await checkContrast(help.locator('dd').first(),true)
    if(process.env.ROUTE_SCREENSHOTS){
      await help.evaluate(node=>node.scrollIntoView({block:'start'}))
      await page.screenshot({path:'output/gamepad-guide-'+lang+'.png'})
    }
    await start('course-manual-launch')
    assert.match(await action.textContent(),/\(RS ↓\)/)
    await page.keyboard.press('t')
    await advance()
    assert.match(await action.textContent(),/\(O\)/)
    await page.evaluate(()=>{window.pad.buttons[6].value=.4;window.advance(3)})
    assert.match(await action.textContent(),/\(RS ↓\)/)
    await page.keyboard.press('t')
    await page.evaluate(()=>{window.pad.axes[0]=.02;window.advance(3)})
    assert.match(await action.textContent(),/\(O\)/)
    await page.evaluate(()=>{window.pad.buttons[6].value=0;window.pad.axes[3]=1;window.advance(3)})
    assert.match(await action.textContent(),/\(A\)/)
    await page.evaluate(()=>{window.pad.axes[3]=0;window.advance(3)})
    assert.match(await action.textContent(),/\(RS ↓\)/)
    await page.keyboard.press('o')
    await advance()
    await advance()
    assert.match(await action.textContent(),/\(8\)/)
    await page.evaluate(()=>{window.pad.connected=false;window.advance(3)})
    assert.equal(await by('drive-panel').getAttribute('data-mode'),'paused')
    assert.ok(await help.isHidden())
    await click('primary')
    await advance()
    assert.match(await action.textContent(),/\(8\)/)
    await reload()
  }

  await advance()
  await by('exercise').selectOption('koivula-pedestrian-fog')
  assert.match(await text('control-note'),/\(LB \+ ←\).*\(LB \+ Back\)/)
  await start('koivula-departure')
  assert.match(await text('description'),/\(↑\).*\(←\)/)
  await page.evaluate(()=>{
    window.pad.buttons[14].pressed=true
    for(let i=0;i<5;i++)window.advance(6)
  })
  assert.match(await text('description'),/\(R3 \+ ←\)/)
  await reload()
  await advance()
  await start('course-manual-gear-changes')
  // Use only the controller instructions in the caption, including the two-button shifts.
  const seen=await page.evaluate(()=>{
    const el=id=>document.getElementById(id)
    const control=el('road-caption').querySelector('.drive-action')
    const held=[],seen=[],pad=window.pad
    for(let i=0;i<450 && el('review').hidden;i++){
      const cue=control.textContent,box=control.getBoundingClientRect()
      if(!cue || !box.height || box.left<0 || box.right>innerWidth || box.bottom>innerHeight || !el('description').textContent.startsWith(cue))
        throw Error('Clipped controller cue '+cue)
      if(seen.at(-1)!==cue)seen.push(cue)
      held.push(cue)
      const delayed=held.length>2 ? held.shift() : ''
      for(const [i,label] of ['A','B','X','Y','LB','RB','LT','RT'].entries()){
        const pressed=delayed.includes('('+label+')') || delayed.includes('(LB + '+label+')') ||
          (label==='LB' && delayed.includes('(LB + '))
        pad.buttons[i]={pressed,value:Number(pressed)}
      }
      if(delayed.includes('(RS ↓)'))pad.axes[3]=1
      if(delayed.includes('Ease RS towards centre'))pad.axes[3]=Math.max(.54,pad.axes[3]-.08)
      if(delayed.includes('(RS to centre)'))pad.axes[3]=0
      window.advance(6)
    }
    if(el('review').hidden)throw Error('Incomplete gamepad drive '+seen.join(' / '))
    return seen
  })
  assert.deepEqual(seen.filter(x=>x.startsWith('Select ')),[
    'Select first (A)','Select second (LB + X)','Select third (LB + Y)','Select second (LB + X)','Select neutral (X)'])
  assert.ok(seen.some(x=>x.includes('Ease RS towards centre')))
  assert.ok(seen.some(x=>x.includes('Brake (LT)')))
  assert.equal(await text('feedback-title'),'Objective achieved',await text('feedback-body'))
  await savedReplay()
  const gears=by('observations').locator('option').filter({hasText:'engaged while moving'})
  assert.equal(await gears.count(),4)
  for(const [index,gear] of ['1','2','3','2'].entries()){
    await by('observations').selectOption(await gears.nth(index).getAttribute('value'))
    await advance()
    assert.equal(await text('gear'),gear)
  }
  return {languages:3,keyboardClutch:true,disconnect:true,shifts:4,archived:true}
}
