import assert from 'node:assert/strict'
import {replayBrowser} from './replay-browser.mjs'

export default async function ruralTourLanguages(page,base) {
  const {by,click,text,ready,language,seek,reload,savedReplay}=await replayBrowser(page)
  async function drive(id) {
    await by('exercise').selectOption(id)
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    const cues=await page.evaluate(gravel=>{
      const get=id=>document.getElementById(id)
      const gl=document.querySelector('canvas').getContext('webgl2')
      const held=new Set(),seen=new Set()
      function key(code,on) {
        if (held.has(code)===on) return
        if (on) held.add(code)
        else held.delete(code)
        window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
      }
      get('primary').click()
      window.advance()
      for (let frame=0;frame<700 && get('review').hidden;frame++) {
        const at=parseInt(get('trip').textContent), speed=parseInt(get('speed').textContent)
        seen.add(get('description').textContent)
        const target=gravel ? 35 : at<260 ? 51 : 37
        const brake=!gravel && (frame>=8 && frame<13 || at>=310 && speed>39)
        key('ArrowDown',brake)
        key('ArrowUp',!brake && speed<target)
        window.advance(8)
        if (frame%25===24) gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
      }
      for (const code of held) key(code,false)
      if (gl.isContextLost()) throw Error('Lost WebGL during rural drive')
      return [...seen].join(' ')
    },id==='soratie-kelirikko')
    assert.ok(await by('review').isVisible(),id+' did not finish')
    assert.equal(await by('source').getAttribute('hreflang'),'fi')
    return cues
  }
  await page.goto(base)
  await ready()
  await language('en')
  await by('exercise').selectOption('koivula-rural-tour')
  assert.equal(await text('other-label'),'Oncoming traffic')
  assert.equal(await text('conditions'),'Summer · dry road')
  assert.match(await drive('soratie-kelirikko'),/Soft rut.*under the tyres.*Water-filled hollow.*end of Soratie/)
  assert.match(await text('conditions'),/Spring.*thaw/)
  assert.match(await text('source'),/Spring thaw \(in Finnish\)/)
  assert.match(await text('rule-events'),/Too fast over the damaged surface.*Soft rut/)
  assert.match(await text('feedback-body'),/right front tyre.*left front tyre/)
  await click('review')
  const rut=await seek('Soft rut · first contact',/right front tyre · \d+\.\d km\/h/)
  const hollow=await seek('Water-filled hollow · first contact',/left front tyre/)
  assert.ok(hollow>rut)
  await click('primary')
  await language('sv')
  assert.match(await text('feedback-body'),/höger framdäck.*vänster framdäck/)
  await savedReplay()
  assert.equal(await seek('Mjukt spår · första kontakt',/höger framdäck · \d+,\d km\/h/),rut)
  assert.equal(await seek('Vattenfylld grop · första kontakt',/vänster framdäck/),hollow)

  await reload()
  assert.match(await drive('harjuntie-ennakoiva'),/Håll jämn fart.*40 km\/h på Kylätie.*kvar till mål/)
  assert.match(await text('feedback-body'),/igen är 1\./)
  assert.match(await text('source'),/på finska/)
  await click('review')
  const start=await seek('Inbromsning på raksträckan',/\d+,\d km\/h/)
  const end=await seek('Tillbaka i samma fart',/\d+,\d km\/h/)
  const sign=await seek('Fart vid 40-märket',/\d+,\d km\/h/)
  assert.ok(start<end && end<sign)
  await click('primary')
  await language('fi')
  assert.equal(await text('feedback-title'),'Saavuit Kylätielle')
  await language('en')
  assert.match(await text('feedback-tip'),/at the 40 km\/h sign/)
  await savedReplay()
  assert.equal(await seek('Braking on the straight',/\d+\.\d km\/h/),start)
  assert.equal(await seek('Back up to speed',/\d+\.\d km\/h/),end)
  assert.equal(await seek('Speed at the 40 km/h sign',/\d+\.\d km\/h/),sign)
}
