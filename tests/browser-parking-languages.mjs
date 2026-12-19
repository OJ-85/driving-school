import assert from 'node:assert/strict'
import {overheadMargins,replayBrowser} from './replay-browser.mjs'
import parking from '../src/content/parking.json' with {type:'json'}

async function checkSpaces(page,key) {
  const {space,traffic}=parking.scenarios[key]
  const angle=space.angle*Math.PI/180
  const half=(space.width*Math.sin(angle)+space.length*Math.cos(angle))/2
  for(const [width,height] of [[360,780],[800,620]]) {
    const margins=await overheadMargins(page,width,height,traffic[0].z-half,traffic[1].z+half)
    if(process.env.ROUTE_SCREENSHOTS)
      await page.screenshot({path:'output/parking-'+key+'-'+width+'.png'})
    assert.ok(margins.above>0 && margins.below>0,JSON.stringify({key,width,margins}))
  }
}

export default async function parkingLanguages(page,base) {
  const {by,click,text,ready,language,seek,reload,savedReplay}=await replayBrowser(page)
  await page.addInitScript(()=>localStorage.setItem('ajovuoro.key-bindings',JSON.stringify({version:1,keys:{park:'KeyY'}})))
  async function drive(key) {
    const id=key==='passenger'?'koivula-stop-passenger':key==='shopping'?'koivula-park-shopping':'koivula-parking-'+key
    await by('exercise').selectOption(id)
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    const cues=await page.evaluate(key=>{
      const get=id=>document.getElementById(id)
      const gl=document.querySelector('canvas').getContext('webgl2')
      const held=new Set(),seen=new Set()
      function hold(code,on) {
        if (held.has(code)===on) return
        if (on) held.add(code)
        else held.delete(code)
        window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
      }
      const reverse=key==='parallel'
      // Start steering early enough for the keyboard's gradual steering response.
      const bay={square:[179,381,393],angled:[185,291,430],parallel:[7,230,391]}[key]
      const signed=!bay && key!=='crosswalk'
      const curb={disc:[60,72,420,98],crosswalk:[60,72,410,96],junction:[60,72,430,98],passenger:[60,75,305,100],shopping:[60,75,305,100]}
      const [turn,straighten,stop,counterEnd]=bay ?? curb[key]
      const keys=['KeyX','Digit2','ArrowDown','Digit6','ArrowUp','KeyD','KeyA','KeyY']
      function inputs(t) {
        return [t===0,t===2,t>=stop || reverse && t===3,reverse && t===3,
          bay ? t>=10 && t<stop && (t<75 || t%60<(reverse?23:12)) : t>=8 && t<(signed?185:145),
          t>=turn && t<straighten,bay ? reverse && t>=straighten && t<stop : t>=92 && t<counterEnd,
          t===stop+(signed?90:50)]
      }
      get('primary').click()
      window.advance()
      for (let t=0,frame=0;t<stop+100 && get('review').hidden && get('disc-panel').hidden;frame++) {
        const input=inputs(t)
        keys.forEach((code,i)=>hold(code,input[i]))
        let ticks=1
        while (ticks<8 && inputs(t+ticks).every((v,i)=>v===input[i])) ticks++
        window.advance(ticks)
        t+=ticks
        seen.add(get('description').textContent)
        if(frame%24===23) gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
      }
      for (const code of held) hold(code,false)
      gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
      if(gl.isContextLost()) throw Error(key+' parking WebGL context lost')
      return [...seen].join(' ')
    },key)
    const target=by(key==='disc'?'disc-panel':'review')
    if (!await target.isVisible()) {
      const state=await target.evaluate(node=>[node.hidden,node.getBoundingClientRect().toJSON(),document.getElementById('stage').textContent,document.hidden])
      assert.fail(key+' '+JSON.stringify(state)+' '+cues.slice(-230))
    }
    return cues
  }

  await page.goto(base)
  await ready()
  await page.locator('#guided-mode:not([aria-busy="true"])').waitFor({state:'attached'})
  await language('en')
  assert.match(await drive('disc'),/park while you shop.*select P \(Y\)/)
  assert.equal(await by('disc-panel').getAttribute('aria-label'),'Parking disc')
  assert.match(await text('disc-arrival'),/Arrival time 10:17/)
  const field=page.getByLabel('Time on disc')
  if(await field.evaluate(input=>input.type==='text')) {
    await field.fill('25:61')
    await click('disc-submit')
    await page.evaluate(()=>window.advance())
    assert.ok(await by('disc-panel').isVisible())
    assert.match(await field.evaluate(input=>input.validationMessage),/09:15/)
  }
  await field.fill('10:30')
  // A queued dialog close can arrive after the exercise has already started.
  await by('settings').dispatchEvent('close',{bubbles:false})
  assert.ok(await by('disc-panel').isVisible())
  assert.equal(await field.inputValue(),'10:30')
  await page.getByRole('button',{name:'Leave the car',exact:true}).evaluate(button=>button.click())
  await page.evaluate(()=>window.advance())
  assert.equal(await text('feedback-title'),'Parking completed',await text('feedback-body'))
  assert.match(await text('feedback-body'),/10:17.*10:30/)
  assert.match(await text('feedback-tip'),/11:00/)
  assert.match(await text('source'),/section 40 and Annex 3.8, H19/)
  await click('review')
  const arrived=await seek('Arrival 10:17',/Arrival 10:17$/)
  assert.equal(await text('junction-guide-title'),'Position at the kerb')
  assert.match(await text('shared-reading'),/E2 Parking · Arrival 10:17/)
  assert.match(await text('junction-phase'),/10:30.*11:00/)
  assert.match(await by('parking-zone').getAttribute('d'),/^M.+ V-18 /)
  assert.equal(await by('parking-bay').getAttribute('display'),'none')
  if(process.env.ROUTE_SCREENSHOTS) await page.screenshot({path:'output/parking-disc.png'})
  const parked=await seek('P selected',/P · E2 Parking · Arrival 10:17$/)
  const shown=await seek('Parking disc 10:30',/Parking disc 10:30/)
  assert.ok(arrived<parked && parked<shown)
  await click('primary')
  await language('sv')
  assert.match(await text('feedback-body'),/Du anlände kl. 10:17.*10:30/)
  assert.equal(await by('source').getAttribute('hreflang'),'sv')
  await savedReplay()
  assert.equal(await seek('Ankomst 10:17',/Ankomst 10:17$/),arrived)
  assert.match(await text('shared-reading'),/Ankomst 10:17/)
  assert.equal(await seek('P valt',/P · E2 Parkeringsplats/),parked)
  assert.equal(await seek('Parkeringsskiva 10:30',/Parkeringsskiva 10:30/),shown)

  for (const key of ['passenger','shopping']) {
    await reload()
    assert.match(await drive(key),key==='passenger'?/släppa av passageraren/:/parkera medan du handlar/)
    assert.equal(await text('feedback-title'),key==='passenger'?'Du släppte av passageraren tryggt':'Respons på parkeringen')
    assert.match(await text('feedback-body'),/C38 · Parkeringsförbud/)
    if(key==='shopping') {
      const link=by('rule-events').locator('a').filter({hasText:'2 och 8 § samt bilagorna 3.3 och 3.5, C38 och E2'})
      assert.equal(await link.getAttribute('href'),'https://www.finlex.fi/sv/lagstiftning/2018/729')
      assert.equal(await link.locator('..').locator('time').getAttribute('datetime'),'2026-12-19')
    } else assert.equal(await by('rule-events').locator('li').count(),0)
    await click('review')
    const first=await seek('C37 · Förbud mot att stanna',/C37 Förbud mot att stanna/)
    const zone=await by('parking-zone').getAttribute('d')
    assert.ok(await seek('C38 · Parkeringsförbud',/C38 Parkeringsförbud/)>first)
    assert.notEqual(await by('parking-zone').getAttribute('d'),zone)
    assert.match(await text('shared-reading'),/C38 Parkeringsförbud/)
  }
  for (const key of ['crosswalk','junction']) {
    await reload()
    const crossing=key==='crosswalk'
    assert.match(await drive(key),crossing?/första vita strecket/:/sidogatan till vänster/)
    const caption=(await text('feedback-body')).match(/\d+,\d+ m (före övergångsstället|efter korsningen)/)?.[0]
    assert.ok(caption,await text('feedback-body'))
    const point=crossing?1:2
    const link=by('rule-events').locator('a').filter({hasText:'37 § 2 mom. '+point+' punkten'})
    assert.ok((await link.locator('..').textContent()).includes(caption))
    await click('review')
    const choice=await seek('P valt',new RegExp(caption))
    assert.ok((await text('shared-reading')).includes(caption))
    assert.match(await by('parking-gap').getAttribute('d'),/^M.+ V/)
    assert.equal(await by('parking-zone').getAttribute('d'),'')
    assert.equal(!!await by('parking-limit').getAttribute('d'),crossing)
    await click('primary')
    await language('en')
    assert.match(await text('source'),/section 37, subsection 2/)
    await savedReplay()
    const replay=by('rule-events').locator('a').filter({hasText:'section 37, subsection 2, point '+point})
    assert.equal(await replay.locator('..').locator('time').getAttribute('datetime'),'2026-12-19')
    assert.match(await replay.locator('..').textContent(),crossing?/m before the crossing/:/m past the junction/)
    assert.equal(await seek('P selected',crossing?/before the crossing/:/past the junction/),choice)
    assert.equal(await text('junction-guide-title'),'Position at the kerb')
    if(process.env.ROUTE_SCREENSHOTS) await page.screenshot({path:'output/parking-'+key+'.png'})
    await click('primary')
    await language('sv')
  }
  for (const key of ['square','angled','parallel']) {
    await reload()
    const cues=await drive(key)
    assert.equal(await text('other-label'),'Parkerade bilar')
    assert.equal(await text('feedback-title'),'Parkeringen lyckades',key+' '+await text('rule-events')+' '+cues.slice(-210))
    assert.match(cues,/välj P \(Y\)/)
    await click('review')
    assert.equal(await text('junction-guide-title'),'Körlinje och parkeringsruta')
    await page.locator('[data-moment="closest"]').evaluate(node=>node.click())
    await page.evaluate(()=>window.advance())
    assert.equal(await by('parking-routes').getAttribute('display'),'inline')
    assert.equal(await by('parking-bay').getAttribute('display'),'inline')
    assert.equal(await by('recorded-traffic').getAttribute('display'),'none')
    assert.match(await by('parking-gap').getAttribute('d'),/^M.* L/)
    assert.match(await text('shared-reading'),/Vinkelavvikelse.*12°\nAvstånd till närmaste bil/)
    await seek('P valt',/ · P/)
    assert.match(await text('shared-reading'),/Marginal till kanten/)
    assert.equal(await by('parking-bay').getAttribute('stroke'),'#61ffb9')
    assert.ok(await by('parking-bay').evaluate(bay=>bay.getBBox().height>4.4 && bay.getBBox().width>1.8))
    if(key==='angled' && process.env.ROUTE_SCREENSHOTS) await page.screenshot({path:'output/marked-parking.png'})
    await checkSpaces(page,key)
    if (key==='parallel') {
      await page.locator('#junction-checks [data-moment^="rear-"]').evaluate(node=>node.click())
      await page.evaluate(()=>window.advance())
      assert.equal(await by('junction-paths').isVisible(),false)
      const reverse=await seek('Backningen började',/ · R/)
      assert.equal(await by('junction-paths').isVisible(),true)
      const entry=await seek('Bakaxeln passerade rutans kant',/ · R/)
      assert.ok(reverse<entry && entry<await seek('P valt',/ · P/))
    }
  }
}
