import assert from 'node:assert/strict'

// Follow the displayed instructions, then compare the same recording in a second language.
export default async function railwayRoadworksLanguages(page,base) {
  await page.setViewportSize({width:840,height:640})
  await page.addInitScript(()=>{
    let time=0,pending=[]
    window.requestAnimationFrame=fn=>pending.push(fn)
    window.advance=()=>{
      time+=8*1000/60+0.000001
      const callbacks=pending
      pending=[]
      callbacks.forEach(fn=>fn(time))
    }
  })
  const by=id=>page.locator('#'+id)
  const click=id=>by(id).evaluate(node=>node.click())
  const text=id=>by(id).textContent()
  const ready=()=>page.waitForFunction(()=>!document.documentElement.dataset.startup,null,{polling:25})
  async function language(value) {
    await click('open-settings')
    await by('settings-language').selectOption(value)
    await page.locator('#settings form[method=dialog] button').evaluate(node=>node.click())
  }
  async function drive(mode) {
    await by('exercise').selectOption('koivula-'+mode)
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await click('primary')
    const cues=await page.evaluate(mode=>{
      const held=new Set(),seen=new Set()
      const get=id=>document.getElementById(id)
      const gl=document.querySelector('canvas').getContext('webgl2')
      function key(code,on) {
        if (held.has(code)===on) return
        if (on) held.add(code)
        else held.delete(code)
        window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
      }
      window.advance()
      for (let i=0;i<350 && get('review').hidden;i++) {
        const cue=get('description').textContent
        seen.add(cue)
        if (mode==='roadworks-controller') {
          const wait=cue.startsWith('The controller is showing')
          key('ArrowDown',wait)
          key('ArrowUp',!wait && Number(get('speed').textContent)<28)
          key('KeyA',cue.startsWith('Steer left'))
          key('KeyD',cue.startsWith('Steer right'))
          key('KeyZ',cue.includes('signal left'))
          key('KeyX',cue.includes('Signal right'))
        } else {
          const check=mode==='railway-train' && cue.startsWith('Titta längs spåret')
          const wait=check && i<128
          key('ArrowDown',wait)
          key('ArrowUp',!wait)
          key('ArrowLeft',check && i%8<4)
          key('ArrowRight',check && i%8>=4)
        }
        window.advance()
        if (i%25===24) gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
      }
      for (const code of held) key(code,false)
      if (gl.isContextLost()) throw Error('WebGL context lost during '+mode)
      return [...seen].join(' ')
    },mode)
    assert.ok(await by('review').isVisible(),mode+' did not finish')
    return cues
  }
  async function marker(label,phase) {
    const tick=await by('observations').locator('option').filter({hasText:label}).getAttribute('value')
    await by('observations').selectOption(tick)
    assert.equal(await by('timeline').inputValue(),tick)
    assert.ok((await text('timestamp')).includes(phase),await text('timestamp'))
    return Number(tick)
  }
  async function reopen(lang,strength) {
    await click('primary')
    await language(lang)
    assert.equal(await by('feedback').getAttribute('lang'),lang)
    await page.reload()
    await ready()
    await click('open-history')
    await by('saved-grades').getByText(strength).waitFor({state:'attached'})
    await click('history-replay')
    await by('replay-tools').waitFor()
    assert.equal(await by('replay-tools').getAttribute('lang'),lang)
  }
  await page.goto(base)
  await ready()
  await language('en')
  const cues=await drive('roadworks-controller')
  assert.match(cues,/Roadworks.*stop sign.*signal left.*Signal right/)
  assert.equal(await text('feedback-title'),'You passed the roadworks with permission',await text('rule-events'))
  assert.equal(await text('other-label'),'Oncoming car')
  assert.match(await text('source'),/Annexes 3.1 and 3.3/)
  await click('review')
  const passed=await marker('Rear of the oncoming car','Stop sign')
  const released=await marker('Traffic controller gave permission','Permission to proceed')
  assert.equal(released-passed,120)
  assert.match(await text('junction-guide-title'),/Permission and lane changes/)
  assert.match(await text('shared-reading'),/Speed .*Limit 30\skm\/h/)
  assert.match(await text('junction-moments'),/Left signal.*Crossed centre line to the left.*Right signal/)
  await click('primary')
  await language('fi')
  assert.equal(await text('feedback-title'),'Työmaa ohitettu ajoluvalla')
  await click('review')
  assert.equal(await marker('Vastaantulijan perä ohitti ohjaajan','Pysäytysmerkki'),passed)
  assert.equal(await marker('Liikenteenohjaaja antoi ajoluvan','Ajolupa'),released)
  await reopen('sv','Du anpassade farten till den tillfälliga hastighetsbegränsningen.')
  assert.equal(await marker('Den mötande bilens bakre del','Stopptecken'),passed)
  assert.equal(await marker('Trafikdirigeraren gav klartecken','Klartecken'),released)
  assert.equal(await text('junction-guide-title'),'Klartecken och körfältsbyten')
  assert.match(await text('junction-moments'),/Vänster blinkers.*Höger blinkers/)
  assert.match(await text('shared-reading'),/Hastighet .*Hastighetsgräns 30\skm\/h/)
  assert.equal(await by('junction-guide').locator('[data-moment="released"]').getAttribute('aria-current'),'time')
  await page.reload()
  await ready()
  assert.match(await drive('railway-train'),/Plankorsning utan bommar.*Titta längs spåret.*Hela bilen/)
  assert.equal(await text('feedback-title'),'Du korsade spåret säkert',await text('rule-events'))
  assert.equal(await text('other-label'),'Tåg')
  assert.match(await text('source'),/11 och 19 § samt bilaga 3.1/)
  await click('review')
  const entered=await marker('Tågets främre del','Tåg i plankorsningen')
  const cleared=await marker('Tågets bakre del','Spåret är fritt')
  assert.ok(entered>0 && cleared>entered)
  await click('primary')
  await language('fi')
  assert.equal(await text('feedback-title'),'Turvallinen radan ylitys')
  await click('review')
  assert.equal(await marker('Junan keula saapui tielle','Juna tasoristeyksessä'),entered)
  assert.equal(await marker('Junan perä poistui tieltä','Rata vapaa'),cleared)
  await reopen('en','You gave the train a clear path.')
  assert.equal(await marker('Front of the train','Train on the crossing'),entered)
  assert.equal(await marker('Rear of the train','Track clear'),cleared)
  await page.reload()
  await ready()
  await drive('railway-clear')
  assert.equal(await by('other-car').isHidden(),true)
  assert.match(await text('rule-events'),/did not check both directions/)
  const look=by('rule-events').locator('li').filter({hasText:'did not check both directions'})
  assert.match(await look.textContent(),/This exercise counts looks within 35 m.*6 s/)
  assert.match(await look.locator('a').textContent(),/section 11, subsection 2 and the observation objective in this exercise/)
  assert.equal(await look.locator('time').getAttribute('datetime'),'2026-12-19')
  assert.match(await text('feedback-body'),/when you looked left and right/)
  await click('review')
  assert.match(await text('timestamp'),/Track clear/)
  assert.doesNotMatch(await text('observations'),/train/i)
  assert.equal(await by('junction-checks').locator('span[data-moment]').count(),2)
  assert.equal(await by('junction-checks').locator('button').count(),0)
  assert.match(await text('junction-checks'),/Left No check.*Right No check/)
  assert.match(await text('shared-reading'),/35 m.*6 s/)
  await page.waitForFunction(()=>document.getElementById('history-save-status').hidden,null,{polling:25})
  await click('primary')
  await language('sv')
  await page.reload()
  await ready()
  await click('open-history')
  const saved=by('saved-events').locator('a').filter({hasText:'11 § 2 mom. och övningens observationsmål'})
  assert.equal(await saved.getAttribute('href'),'https://www.finlex.fi/sv/lagstiftning/2018/729')
  assert.equal(await saved.locator('..').locator('time').getAttribute('datetime'),'2026-12-19')
  assert.match(await text('saved-events'),/I övningen.*35 m.*6 s/)
  return {passed,released,entered,cleared}
}
