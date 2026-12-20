// Compare stopping beside the van with passing it, then reopen the same drive from history.
async root => {
  const cases = [
    {lang:'en', stop:true, van:'Stopped van', alongside:'Stop alongside the van', waiting:'The pedestrian is crossing',
      behind:'You have passed the crossing', clear:'on the far pavement', stopped:'Stopped alongside the van', passed:'Your front bumper passed the front of the van',
      visible:'The pedestrian is visible past the van', blocked:'The van blocks the view of the pedestrian', pavement:'The pedestrian reached the far pavement', result:'Pedestrian crossing passed safely'},
    {lang:'sv', stop:false, van:'Stillastående skåpbil', alongside:'Stanna jämsides med skåpbilen', stopped:'Stopp jämsides med skåpbilen',
      passed:'Din bils front passerade skåpbilens framkant', visible:'Den gående syns förbi skåpbilen', blocked:'Skåpbilen skymmer den gående', result:'Respons på övergångsstället'},
  ]
  const results = []
  for (const copy of cases) {
    const ctx = await root.context().browser().newContext({viewport:{width:900,height:640}})
    try {
      await ctx.addInitScript(() => {
        let clock=0, pending=[]
        window.requestAnimationFrame = fn => pending.push(fn)
        window.vanFrame = () => {
          // Render at 30 Hz while the simulator still records every 60 Hz tick.
          clock += 1000/30 + 0.000001
          const work=pending
          pending=[]
          work.forEach(fn=>fn(clock))
        }
      })
      const page = await ctx.newPage(), by = id => page.locator('#'+id)
      const click = id => by(id).evaluate(node=>node.click())
      const assert = (ok,msg) => { if (!ok) throw Error(copy.lang+' · '+msg) }
      await page.goto(root.url())
      await by('startup').waitFor({state:'hidden'})
      await click('guided-mode')
      await by('lesson-language').selectOption(copy.lang)
      await click('solo-mode')
      await by('exercise').selectOption('koivula-stopped-at-crossing')
      assert(await by('other-label').textContent() === copy.van,'Wrong briefing')
      await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
      await click('primary')
      const heard = await page.evaluate(copy=>{
        const el=id=>document.getElementById(id)
        const gl=document.querySelector('canvas').getContext('webgl2')
        const pixel=new Uint8Array(4)
        const seen=new Set(), held=new Set()
        let braking=false, leaving=false
        const key=(code,down)=>{
          if (down===held.has(code)) return
          if (down) held.add(code)
          else held.delete(code)
          window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true}))
        }
        for (let i=0;i<2000 && el('review').hidden;i++) {
          const cue=el('description').textContent
          seen.add(cue)
          if (cue.includes(copy.alongside) && cue.includes(' 5 m')) braking=true
          if (copy.clear && cue.includes(copy.clear)) leaving=true
          key('ArrowDown',copy.stop && braking && !leaving)
          key('ArrowUp',!copy.stop || (leaving && Number(el('speed').textContent)<28))
          window.vanFrame()
          // Keep the software renderer caught up before reloading the saved drive.
          if (i%25===24 || !el('review').hidden) {
            gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
            if (gl.isContextLost()) throw Error('WebGL context lost during the crossing')
          }
        }
        for (const code of held) key(code,false)
        return [...seen].join(' ')
      },copy)
      assert(heard.includes(copy.alongside),'Missing approach instruction')
      if (copy.stop) assert(heard.includes(copy.waiting) && heard.includes(copy.clear) && heard.includes(copy.behind),'Coach did not follow the pedestrian')
      assert(await by('feedback-title').innerText()===copy.result,'Wrong driving result')
      async function review() {
        const rows=await by('observations').locator('option').evaluateAll(options=>options.map(o=>({text:o.textContent,tick:Number(o.value)})))
        const tickFor=label=>rows.find(o=>o.text.includes(label))?.tick
        const stopped=tickFor(copy.stopped), passed=tickFor(copy.passed), visible=tickFor(copy.visible)
        assert(passed>0 && visible>0 && Boolean(stopped)===copy.stop,'Wrong stop, visibility or pass landmarks: '+JSON.stringify(rows))
        if (copy.stop) assert(stopped<passed && tickFor(copy.pavement)<passed,'The car left before the pedestrian cleared the road')
        for (const tick of [visible,passed]) {
          await by('observations').selectOption(String(tick))
          assert(Number(await by('timeline').inputValue())===tick,'Replay did not seek to the recorded frame')
          if (tick===visible) assert((await by('timestamp').innerText()).includes(copy.visible),'Visibility did not match the selected frame')
        }
        await by('timeline').evaluate((node,tick)=>{
          node.value=String(tick)
          node.dispatchEvent(new Event('input',{bubbles:true}))
        },visible-1)
        assert((await by('timestamp').innerText()).includes(copy.blocked),'Van did not obstruct the preceding frame')
        return {stopped,visible,passed}
      }
      await click('review')
      const live=await review()
      await page.reload()
      await by('startup').waitFor({state:'hidden'})
      await click('open-history')
      await by('history-replay').waitFor()
      await click('history-replay')
      await by('replay-tools').waitFor()
      assert(JSON.stringify(await review())===JSON.stringify(live),'Saved replay changed the crossing sequence')
      results.push({lang:copy.lang,...live})
    } finally {await ctx.close()}
  }
  return results
}
