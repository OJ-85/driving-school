import assert from 'node:assert/strict'
import {replayBrowser} from './replay-browser.mjs'

// A beam change and dashboard actions share one instant. A later switch-off
// must survive even after the states return to their initial values.
export default async function replayControls(page,base) {
  const {by,click,ready,language,savedReplay,reload}=await replayBrowser(page)
  await page.goto(base+'?seed=fixed')
  await ready()
  await language('en')
  await by('exercise').selectOption('metsatie-night-meeting')
  await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
  await click('primary')
  const advance=ticks=>page.evaluate(n=>window.advance(n),ticks)
  const reminder=by('instructor-remark')
  const toggle=async keys=>{for(const key of keys) await page.keyboard.press(key)}
  await advance(1)
  await page.keyboard.down('ArrowUp')
  await advance(8)
  await toggle('hgb')
  await advance(6)
  assert.match(await reminder.textContent(),/Switch off the front fog lights \(G\)/)
  await toggle('jk')
  await page.keyboard.down('t')
  await advance(4)
  assert.match(await reminder.textContent(),/front and rear fog lights \(G, J\)/)
  await page.keyboard.up('t')
  await toggle('jkg')
  await advance(5)
  assert.equal(await reminder.textContent(),'')
  await toggle('b')
  await page.evaluate(()=>{
    for(let i=0;i<200 && document.getElementById('review').hidden;i++)window.advance(8)
  })
  await page.keyboard.up('ArrowUp')
  await by('review').waitFor({timeout:5000})
  const note=by('fog-light-feedback')
  async function inspect(locale){
    const source=note.locator('a')
    const title={en:'Fog lights in clear weather',fi:'Sumuvalot selkeällä säällä',sv:'Dimljus i klart väder'}[locale]
    assert.equal(await note.locator('strong').textContent(),title)
    assert.equal(await source.getAttribute('hreflang'),locale==='sv'?'sv':'fi')
    assert.ok((await source.textContent()).includes(locale==='en'?'section 49, subsection 4':'49 § 4 mom.'))
    assert.equal(await note.locator('time').getAttribute('datetime'),'2026-12-21')
    await note.locator('button').press('Enter')
    await advance(1)
    assert.equal(await page.evaluate(()=>document.activeElement.id),'timeline')
    assert.ok(await by('front-fog').isVisible())
    assert.ok(await by('rear-fog').isHidden())
    return Number(await by('timeline').inputValue())
  }
  assert.match(await note.textContent(),/The front fog lights were on/)
  const initial=await inspect('en')
  const menu=by('observations')
  async function check(labels) {
    await menu.waitFor()
    const rows=await menu.evaluate(node=>Array.from(node.options).slice(1).map(o=>[Number(o.value),o.text]))
    const ticks=rows.map(([tick])=>tick)
    assert.deepEqual(ticks,[...new Set(ticks)].sort((a,b)=>a-b))
    const marks=labels.map(group=>{
      const matches=rows.filter(([,text])=>group.every(label=>text.includes(label)))
      assert.equal(matches.length,1,JSON.stringify({group,rows}))
      return matches[0][0]
    })
    const [on]=marks
    assert.deepEqual(marks,[on,on+6,on+10,on+15])
    for(const i of [3,0,2,1]) {
      await menu.selectOption(String(marks[i]))
      await advance(1)
      assert.equal(await by('timeline').inputValue(),String(marks[i]))
      assert.equal(await by('front-fog').isVisible(),i<2)
      assert.equal(await by('rear-fog').isVisible(),i===1)
      assert.equal(await by('hazard-switch').getAttribute('aria-pressed'),String(i<3))
      for(const id of ['horn-switch','parking-brake-switch'])
        assert.equal(await by(id).getAttribute('aria-pressed'),String(i===1))
    }
    // The switches that changed together are one keyboard step. Keep the
    // action labels together and do not move focus into the event list.
    for (const [id,i] of [['next-moment',2],['previous-moment',1]]) {
      await by(id).press('Enter')
      await advance(1)
      assert.equal(Number(await by('timeline').inputValue()),marks[i])
      assert.equal(await page.evaluate(()=>document.activeElement.id),id)
      for (const label of labels[i]) assert.ok((await by('moment-status').textContent()).includes(label),label)
    }
    return marks
  }
  const en=[['Dipped headlights','Front fog lights on','Hazard lights on'],
    ['Rear fog light on','Horn sounded','Parking brake applied'],
    ['Horn released','Parking brake released','Rear fog light off','Front fog lights off'],['Hazard lights off']]
  const ticks=await check(en)
  assert.equal(ticks[0],initial)
  await savedReplay()
  assert.equal(await inspect('en'),initial)
  assert.deepEqual(await check(en),ticks)
  for(const [locale,labels] of [
    ['sv',[['Halvljus','Främre dimljus på','Varningsblinkers på'],
      ['Bakre dimljus på','Ljudsignalen började','Parkeringsbromsen ansatt'],
      ['Ljudsignalen slutade','Parkeringsbromsen lossad','Bakre dimljus av','Främre dimljus av'],['Varningsblinkers av']]],
    ['fi',[['Lähivalot','Etusumuvalot päälle','Hätävilkut päälle'],
      ['Takasumuvalo päälle','Äänimerkki alkoi','Seisontajarru kytketty'],
      ['Äänimerkki päättyi','Seisontajarru vapautettu','Takasumuvalo pois','Etusumuvalot pois'],['Hätävilkut pois']]],
  ]) {
    await reload()
    await language(locale)
    await click('open-history')
    await by('history-replay').waitFor()
    await click('history-replay')
    await by('replay-tools').waitFor()
    assert.equal(await inspect(locale),initial)
    assert.deepEqual(await check(labels),ticks)
  }
  return {ticks,languages:3,saved:true,firstFogUse:initial}
}
