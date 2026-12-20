import assert from 'node:assert/strict'
import {replayBrowser} from './replay-browser.mjs'

export default async function riskLanguages(page,base) {
  const {by,click,text,ready,language,seek,reload,savedReplay}=await replayBrowser(page)
  await page.goto(base)
  await ready()
  await language('en')
  async function choose(id, viaConditions=false) {
    await by(viaConditions ? 'exercise-condition' : 'exercise').selectOption('course-'+id)
    assert.equal(await by('exercise').inputValue(), 'course-'+id)
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    assert.equal(await page.locator('canvas').first().getAttribute('aria-label'),await text('title'),id)
  }
  for(const kind of ['braking','avoidance','corner']) {
    for(const surface of ['dry','snow','ice']) {
      await choose(kind+'-'+surface, surface!=='dry')
      assert.match(await text('conditions'),{dry:/dry road/,snow:/snow-covered road/,ice:/icy road/}[surface])
      assert.equal(await text('environment'),'Closed practice course')
    }
  }

  // Send keyboard changes on their original simulation ticks, advancing at most eight ticks at once.
  async function drive(changes,limit=1100) {
    await click('primary')
    return page.evaluate(({changes,limit})=>{
      const get=id=>document.getElementById(id)
      const held=new Set()
      function key(code,on) {
        if (held.has(code)===on) return
        if (on) held.add(code)
        else held.delete(code)
        window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
      }
      window.advance()
      const cues=new Set()
      for (let t=0;t<limit && get('review').hidden;) {
        if (changes[t]) {
          for(const code of held) if (!changes[t].includes(code)) key(code,false)
          for(const code of changes[t]) key(code,true)
        }
        let ticks=1
        while(ticks<8 && !changes[t+ticks]) ticks++
        window.advance(ticks)
        cues.add(get('description').textContent)
        t+=ticks
      }
      for(const code of held) key(code,false)
      if (get('review').hidden) throw Error('Unfinished drive '+get('description').textContent)
      return [...cues].join(' ')
    },{changes,limit})
  }
  await choose('driver-assists')
  assert.equal(await by('exercise-condition').isVisible(),false)
  assert.match(await text('assist-options'),/Anti-lock brakes/)
  await click('assist-abs')
  await language('sv')
  assert.match(await text('assist-options'),/Låsningsfria bromsar/)
  assert.equal(await by('assist-abs').isChecked(),false)
  const cues=await drive({0:['KeyD'],6:['KeyD','ArrowDown'],25:['KeyD'],40:['KeyA'],80:[],81:['ArrowUp']})
  assert.match(cues,/Hjulen är låsta/)
  assert.match(await text('assist-comparison'),/Tid med låsta hjul/)
  const selected=by('assist-comparison').locator('[data-selected]')
  assert.match(await selected.innerText(),/ABS av, ESC på \(din körning\)/)
  const rows=by('assist-comparison').locator('tbody tr')
  assert.equal(await rows.count(),4)
  const metrics=()=>rows.evaluateAll(rows=>rows.map(row=>[1,2].map(n=>row.cells[n].textContent.replace(',','.'))))
  const original=await metrics()
  await click('review')
  const locked=await seek('Hjulen är låsta',/Hjulen är låsta/)
  await click('primary')
  await language('en')
  assert.match(await text('assist-comparison'),/Time with wheels locked/)
  assert.deepEqual(await metrics(),original)
  await savedReplay()
  assert.match(await selected.innerText(),/ABS off, ESC on \(your drive\)/)
  assert.deepEqual(await metrics(),original)
  assert.equal(await seek('Wheels locked',/Wheels locked/),locked)
  assert.match(await text('assist-instruments'),/Wheels locked/)

  await reload()
  await choose('avoidance-dry')
  await choose('avoidance-ice',true)
  const path=await drive({0:['KeyD'],17:[],260:['KeyA'],298:[]})
  assert.match(path,/right-hand gate/)
  assert.match(path,/original path/)
  assert.match(await text('feedback-body'),/cones on ice/)
  await click('review')
  assert.equal(await seek('Avoidance manoeuvre started',/30 km\/h/),1)
  assert.ok(await seek('Passed gate 1',/Passed gate 1/)<await seek('Passed gate 2',/Passed gate 2/))

  await reload()
  await choose('corner-snow')
  await choose('corner-ruts',true)
  assert.match(await text('conditions'),/icy wheel ruts/)
  const changes={0:['ArrowDown']}
  for(let t=120;t<900;t++) {
    if(t%30===0 || t%30===5 || t===326 || t===630) {
      changes[t]=[]
      if(t%30<5) changes[t].push('ArrowUp')
      if(t>=326 && t<630) changes[t].push('KeyD')
    }
  }
  await drive(changes)
  assert.match(await text('feedback-body'),/rutted bend/)
  await click('review')
  const entry=await seek('Bend entry',/Bend entry/)
  const rut=await seek('Tyre contact',/3\/4 tyres/)
  assert.ok(entry<rut && rut<await seek('Exit straight',/Exit straight/))
  await click('primary')
  await language('sv')
  await savedReplay()
  assert.equal(await seek('Kurvans början',/Kurvans början/),entry)
  assert.equal(await seek('kontakt med spåren',/3\/4/),rut)
  await click('jump')
  assert.equal(Number(await by('timeline').inputValue()),entry)

  await reload()
  await choose('braking-dry')
  await by('entry-speed').selectOption('50')
  await choose('braking-wet',true)
  assert.equal(await by('entry-speed').inputValue(),'50')
  assert.match(await text('conditions'),/regn och våt väg/)
  await drive({3:['KeyV'],4:[],18:['ArrowDown']})
  assert.match(await text('feedback-body'),/våt asfalt/)
  assert.match(await text('description'),/Starthastighet 50 km\/h/)
  assert.equal(await by('stopping-distances').locator('li').count(),4)
  assert.match(await text('measured-stop'),/Din körning · Våt asfalt/)
  await by('comparison-reaction').selectOption('1.5')
  assert.match(await text('stopping-comparison'),/Reaktionstid för jämförelsen/)
  await click('review')
  const wipers=await seek('Torkare på',/Torkare på/)
  const braking=await seek('Inbromsningen började',/km\/h/)
  assert.ok(wipers<braking)
  await click('primary')
  await language('en')
  await savedReplay()
  assert.equal(await seek('Wipers on',/Wipers on/),wipers)
  assert.equal(await seek('Braking started',/Braking started/),braking)
  assert.match(await text('measured-stop'),/Your drive · Wet asphalt/)
  assert.match(await text('stopping-comparison'),/Reaction time for comparison/)
  assert.match(await text('wiper-state'),/Wipers on/)
  return {locked,entry,rut,wipers,braking}
}
