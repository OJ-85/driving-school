import assert from 'node:assert/strict'
import { tsImport } from 'tsx/esm/api'

// Generate standard gamepad inputs outside the browser. The production app receives only
// stick and pedal positions and must reconstruct the same route from the learner's selections.
export async function controllerFrames(ends,options,expected='finished') {
  const {controllerDrive}=await tsImport('./kallio-controller.ts',import.meta.url)
  const {state,frames:inputs,yieldTick}=await controllerDrive(ends,{...options,gamepad:true})
  const frames=inputs.map(({steer,gas,brake,signal,check})=>({axis:steer===0 ? 0 : Math.sign(steer)*0.12+steer*0.88,gas:Number(gas),brake:Number(brake),signal,check}))
  assert.equal(state.outcome,expected)
  return {frames,ticks:state.tick,yieldTick,laneTick:state.events.find(e=>e.rule==='lane')?.tick,
    speedTick:state.events.find(e=>e.rule==='speed')?.tick}
}

// The simulated clock can submit minutes of WebGL work in seconds. Wait for a rendered
// pixel after each batch so that page.reload never has to drain the entire drive.
export async function runControllerFrames(page,inputs) {
  const cues=[]
  for (let i=0;i<inputs.length;i+=25) {
    const lines=await page.evaluate(batch=>{
      const result=batch.map(frame=>window.kallioFrame(frame))
      const gl=document.querySelector('canvas').getContext('webgl2')
      gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
      if (gl.isContextLost()) throw Error('WebGL context lost during the drive')
      return result
    },inputs.slice(i,i+25))
    cues.push(...lines)
  }
  return cues
}

export async function installKallioController(page) {
  await page.addInitScript(()=>{
    const pad={index:0,id:'Kallio test controller',connected:true,mapping:'standard',axes:[0,0,0,0],
      buttons:Array.from({length:17},()=>({pressed:false,value:0}))}
    Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]})
    let time=0,queue=[]
    window.requestAnimationFrame=fn=>queue.push(fn)
    window.kallioFrame=(input)=>{
      if (input) {
        pad.axes[0]=input.axis; pad.buttons[7].value=input.gas; pad.buttons[6].value=input.brake
        pad.buttons[4].pressed=input.signal==='left'; pad.buttons[5].pressed=input.signal==='right'
        pad.buttons[14].pressed=input.check==='mirror-left'; pad.buttons[15].pressed=input.check==='mirror-right'
        pad.buttons[12].pressed=input.check==='mirror-center'
        pad.axes[2]=input.check==='shoulder-left' ? -1 : input.check==='shoulder-right' ? 1 : 0
        pad.buttons[11].pressed=!!pad.axes[2]
      }
      time+=100+0.000001
      const current=queue; queue=[]
      current.forEach(fn=>fn(time))
      return document.getElementById('description').textContent
    }
  })
}
export default async function plannedDrive(page,base) {
  const endpoints={from:'1525997449',to:'1525997444'}
  const {frames,ticks,yieldTick}=await controllerFrames(endpoints,{laneOffsetAt:d=>d>55 && d<76 ? 1.3 : 1.75,
    signalAt:tick=>tick===1392 ? 'right' : undefined,
    observeAt:tick=>tick===1086 ? {check:'mirror-right'} : tick===1392 ? {check:'shoulder-right'} : {}})
  await installKallioController(page)
  await page.addInitScript(()=>{
    // Observe real Web Audio calls without changing their timing or output.
    const probe=window.kallioAudio={available:typeof AudioContext!=='undefined',leftmost:0,impacts:0}
    // Playwright's Windows WebKit can only exercise the silent fallback.
    if(!probe.available) return
    const create=AudioContext.prototype.createStereoPanner
    AudioContext.prototype.createStereoPanner=function(){
      const node=create.call(this)
      const set=node.pan.setTargetAtTime.bind(node.pan)
      node.pan.setTargetAtTime=(value,...args)=>{
        probe.leftmost=Math.min(probe.leftmost,value)
        return set(value,...args)
      }
      return node
    }
    const start=OscillatorNode.prototype.start
    OscillatorNode.prototype.start=function(...args){
      // The collision thump is the sine oscillator in the driving mix.
      if (this.type==='sine') probe.impacts++
      return start.apply(this,args)
    }
  })
  const click=id=>page.locator('#'+id).evaluate(el=>el.click())
  const ready=()=>page.waitForFunction(()=>!document.documentElement.hasAttribute('data-startup'),null,{polling:25})
  const reopen=async()=>{
    // The test advances animation frames itself. Wait for the new app to be usable
    // independently of the browser's load event for every image and sound.
    await page.reload({waitUntil:'domcontentloaded',timeout:60_000})
    await ready()
  }
  const toggleDrivingSound=async enabled=>{
    await click('open-settings')
    const sound=page.locator('#sound-driving')
    if(await page.evaluate(()=>window.kallioAudio.available)) {
      assert.ok(await sound.isEnabled())
      await click('sound-driving')
      assert.equal(await sound.isChecked(),enabled)
    } else {
      assert.ok(await sound.isDisabled())
      assert.ok(await sound.isChecked(),'Silent driving must preserve the saved setting')
    }
    await page.locator('#settings form[method=dialog] button').evaluate(el=>el.click())
  }
  await page.setViewportSize({width:960,height:640})
  await page.goto(base)
  await ready()
  await click('open-settings')
  await page.locator('#settings-language').selectOption('en')
  await page.locator('#settings form[method=dialog] button').evaluate(el=>el.click())
  await click('open-kallio-map')
  await page.locator('#kallio-planner:not([hidden]) summary').evaluate(el=>el.click())
  const start=page.locator('#kallio-from'),end=page.locator('#kallio-to'),drive=page.locator('#drive-kallio-route')
  await start.selectOption(endpoints.to); await end.selectOption(endpoints.from)
  assert.equal(await drive.isDisabled(),true)
  await start.selectOption('edge-36732490-5-0'); await end.selectOption('1525997447')
  assert.equal(await page.locator('#kallio-drawing [data-arrival="through"]').count(),1)
  assert.match(await page.locator('#kallio-directions').innerText(),/Drive between the blue finish markers/)
  await start.selectOption(endpoints.from); await end.selectOption(endpoints.to)
  assert.match(await page.locator('#kallio-info').innerText(),/132 m/)
  assert.match(await page.locator('#kallio-info').innerText(),/Pedestrians on this drive · 1/)
  assert.equal(await page.locator('#kallio-drawing [data-arrival="bay"]').count(),1)
  assert.match(await page.locator('#kallio-directions').innerText(),/Stop in the green bay · 19 m to point B/)
  await click('drive-kallio-route')
  assert.match(await page.locator('#description').innerText(),/Agricolankatu.*→.*Suonionkatu/)
  assert.match(await page.locator('#description').innerText(),/Check your mirror and the blind spot/)
  await page.locator('#primary:not([disabled])').focus()
  await page.keyboard.press('Enter')
  await page.evaluate(()=>window.kallioFrame())
  const seen=new Set()
  for (const line of await runControllerFrames(page,frames)) seen.add(line.split(' · ').slice(0,2).join(' · '))
  assert.ok([...seen].some(line=>line.includes('Turn right · Neljäs linja')))
  assert.ok([...seen].some(line=>line.includes('Give the pedestrian room to cross')))
  assert.equal(await page.locator('#feedback-title').innerText(),'You reached your destination')
  assert.match(await page.locator('#rule-events').innerText(),/Too far left before a right turn · Neljäs linja/)
  assert.match(await page.locator('#feedback-tip').innerText(),/1\.3 m to the right of the centreline/)
  assert.match(await page.locator('#source').innerText(),/section 21/i)
  assert.match(await page.locator('#rule-events').innerText(),/Turn signal started too late · Neljäs linja/)
  assert.match(await page.locator('#rule-events').innerText(),/The signal came on 0\.25 s after the turn began/)
  assert.match(await page.locator('#rule-events').innerText(),/Right blind spot checked too late · Neljäs linja/)
  assert.match(await page.locator('#rule-events').innerText(),/The check came 0\.25 s after the turn began/)
  await page.waitForFunction(()=>document.getElementById('history-save-status').hidden,null,{polling:25})
  await reopen()
  await click('open-history')
  await page.locator('#saved-events button').filter({hasText:'Right blind spot checked too late · Neljäs linja'}).evaluate(el=>el.click())
  await page.waitForFunction(()=>document.getElementById('drive-panel').dataset.mode==='replay',null,{polling:25})
  assert.equal(Number(await page.locator('#timeline').getAttribute('max')),ticks)
  assert.equal(Number(await page.locator('#timeline').inputValue()),1378)
  assert.equal(await page.locator('#junction-guide-title').textContent(),'Path and turns')
  assert.match(await page.locator('#shared-reading').textContent(),/0.25 s after the turn began/)
  assert.match(await page.locator('#junction-phase').textContent(),/The check came 0.25 s after/)
  const shoulder=page.locator('#junction-checks [data-moment="shoulder-1378"]')
  assert.match(await shoulder.innerText(),/Too late/)
  await shoulder.evaluate(node=>node.click())
  await page.evaluate(()=>window.kallioFrame())
  assert.equal(await page.locator('#timeline').inputValue(),'1393')
  assert.equal(await page.locator('#junction-paths').isVisible(),false)
  const observations=page.locator('#observations')
  assert.match(await page.locator('label[for=observations]').innerText(),/Observations and controls/)
  assert.equal(await observations.locator('option[value="1393"]').count(),1)
  assert.match(await observations.locator('option[value="1393"]').textContent(),/Over the right shoulder · Right indicator on/)
  for (const [tick,label] of [[1267,'Approach position · 1.3 m'],[1378,'Right turn began · Neljäs linja'],
    [1393,'Right indicator on'],[1467,'Entered · Neljäs linja'],[1542,'Indicator off']]) {
    await observations.selectOption(String(tick))
    assert.equal(Number(await page.locator('#timeline').inputValue()),tick)
    assert.ok((await page.locator('#timestamp').innerText()).includes(label),label)
  }
  await page.locator('#rule-events button').filter({hasText:'Too far left before a right turn'}).evaluate(el=>el.click())
  assert.equal(Number(await page.locator('#timeline').inputValue()),1267)
  assert.match(await page.locator('#timestamp').innerText(),/Keep towards the right edge/)
  await page.evaluate(()=>window.kallioFrame())
  assert.equal(await page.locator('#junction-paths').isVisible(),true)
  assert.match(await page.locator('#kallio-offset').getAttribute('d'),/^M.+ L/)
  assert.match(await page.locator('#junction-phase').textContent(),/1.3 m to the right of the centreline/)
  if(process.env.ROUTE_SCREENSHOTS) await page.screenshot({path:'output/kallio-position.png'})
  await page.locator('#rule-events button').filter({hasText:'Turn signal started too late · Neljäs linja'}).evaluate(el=>el.click())
  assert.equal(Number(await page.locator('#timeline').inputValue()),1467)
  await page.evaluate(()=>window.kallioFrame())
  assert.equal(await page.locator('#kallio-offset').getAttribute('d'),'')
  assert.ok(yieldTick>0)
  await page.locator('#timeline').evaluate((el,tick)=>{el.value=String(tick);el.dispatchEvent(new Event('input'))},yieldTick)
  assert.match(await page.locator('#timestamp').innerText(),/Give the pedestrian room to cross/)
  await page.locator('#timeline').evaluate(el=>{el.value=el.max;el.dispatchEvent(new Event('input'))})
  assert.match(await page.locator('#timestamp').innerText(),/You reached your destination/)
  assert.match(await page.locator('#feedback-body').textContent(),/Agricolankatu.*→.*Suonionkatu/)
  await reopen()
  await click('open-kallio-map')
  await page.locator('#kallio-planner:not([hidden]) summary').evaluate(el=>el.click())
  const shortRoute={from:'edge-75731410-1-1',to:'1525997464'}
  await start.selectOption(shortRoute.from); await end.selectOption(shortRoute.to)
  assert.match(await page.locator('#kallio-info').innerText(),/Oncoming car on Kaarlenkatu/)
  await click('drive-kallio-route')
  assert.match(await page.locator('#description').innerText(),/Drive between the blue finish markers/)
  const passage=await controllerFrames(shortRoute,{speed:9.5,laneOffsetAt:along=>along>56 && along<78 ? -1.6 : 1.75})
  await page.locator('#primary:not([disabled])').focus()
  await page.keyboard.press('Enter')
  await page.evaluate(()=>window.kallioFrame())
  const passageCues=await runControllerFrames(page,passage.frames)
  assert.ok(passageCues.some(line=>line.includes('Oncoming car. Keep right.')))
  const mix=await page.evaluate(()=>window.kallioAudio)
  if(mix.available) assert.ok(mix.leftmost< -0.9,'Oncoming car should pass on the left')
  else {
    assert.equal(process.platform,'win32')
    assert.equal(page.context().browser().browserType().name(),'webkit')
  }
  assert.equal(mix.impacts,0)
  assert.ok(passageCues.some(line=>line.includes('Drive between the blue finish markers')))
  assert.ok(passageCues.some(line=>line.includes('Move back to the right when safe')))
  assert.ok(passageCues.some(line=>line.includes('Drive between the blue finish markers') && !line.includes('Move back')))
  assert.equal(await page.locator('#feedback-title').innerText(),'You reached your destination')
  assert.doesNotMatch(await page.locator('#feedback-body').innerText(),/ · 0 km\/h$/)
  assert.match(await page.locator('#rule-events').innerText(),/You entered the oncoming lane · Kaarlenkatu/)
  assert.match(await page.locator('#feedback-tip').innerText(),/to the left of the centreline/)
  assert.match(await page.locator('#source').innerText(),/19/)
  await page.waitForFunction(()=>document.getElementById('history-save-status').hidden,null,{polling:25})
  await reopen()
  await click('open-history')
  await page.locator('#saved-events button').filter({hasText:'You entered the oncoming lane · Kaarlenkatu'}).evaluate(button=>button.click())
  await page.waitForFunction(()=>document.getElementById('drive-panel').dataset.mode==='replay',null,{polling:25})
  assert.equal(Number(await page.locator('#timeline').inputValue()),passage.laneTick)
  assert.match(await page.locator('#timestamp').innerText(),/Move back to the right when safe/)
  const meeting=await observations.locator('option').filter({hasText:'Cars side by side'}).getAttribute('value')
  await observations.selectOption(meeting)
  assert.ok(Number(meeting)<passage.laneTick)
  assert.match(await page.locator('#timestamp').innerText(),/Cars side by side/)
  await page.evaluate(()=>window.kallioFrame())
  assert.match(await page.locator('#shared-reading').textContent(),/Oncoming car · \d+ km\/h/)
  assert.match(await page.locator('#trace-traffic-past').getAttribute('d'),/^M.+ L/)
  if(process.env.ROUTE_SCREENSHOTS) await page.screenshot({path:'output/kallio-meeting.png'})
  await page.locator('#junction-moments [data-moment="gate-passed"]').evaluate(el=>el.click())
  await page.evaluate(()=>window.kallioFrame())
  assert.equal(Number(await page.locator('#timeline').inputValue()),passage.ticks)
  assert.match(await page.locator('#junction-phase').textContent(),/Drive between the blue finish markers/)
  assert.match(await page.locator('#kallio-gate').getAttribute('d'),/^M.+ L/)
  assert.equal(await page.locator('#kallio-bay').getAttribute('d'),'')
  assert.equal(await page.locator('#junction-moments [data-moment="bay-stop"]').count(),0)
  if(process.env.ROUTE_SCREENSHOTS) await page.screenshot({path:'output/kallio-gate.png'})
  await page.locator('#rule-events button').filter({hasText:'Speed limit exceeded · Kaarlenkatu'}).evaluate(button=>button.click())
  assert.equal(Number(await page.locator('#timeline').inputValue()),passage.speedTick)
  assert.match(await page.locator('#timestamp').innerText(),/Slow down · 30 km\/h/)
  assert.match(await page.locator('#rule-events').innerText(),/Your speed was 3\d(\.\d)? km\/h\. The limit was 30 km\/h/)
  await reopen()
  await toggleDrivingSound(false)
  await click('open-kallio-map')
  await page.locator('#kallio-planner:not([hidden]) summary').evaluate(el=>el.click())
  const signedRoute={from:'1525997449',to:'edge-37933106-1-0'}
  await start.selectOption(signedRoute.from); await end.selectOption(signedRoute.to)
  assert.match(await page.locator('#kallio-info').innerText(),/Crossings to recognize by the E1 sign · 1/)
  await click('drive-kallio-route')
  const impact=await controllerFrames(signedRoute,{speed:7.8,ignoreCrossings:[316258302]},'collision')
  await page.locator('#primary:not([disabled])').focus()
  await page.keyboard.press('Enter')
  await page.evaluate(()=>window.kallioFrame())
  const signedCues=await runControllerFrames(page,impact.frames)
  assert.ok(signedCues.some(line=>line.includes('Give the pedestrian room to cross')))
  assert.equal(await page.evaluate(()=>window.kallioAudio.impacts),0)
  assert.match(await page.locator('#rule-events').innerText(),/E1 sign/)
  assert.match(await page.locator('#source').innerText(),/27.*\b2\b/)
  await page.waitForFunction(()=>document.getElementById('history-save-status').hidden,null,{polling:25})
  await reopen(); await click('open-history')
  await page.locator('#saved-events button').filter({hasText:'Agricolankatu'}).first().evaluate(button=>button.click())
  await page.waitForFunction(()=>document.getElementById('drive-panel').dataset.mode==='replay',null,{polling:25})
  assert.equal(Number(await page.locator('#timeline').inputValue()),impact.ticks)
  assert.match(await page.locator('#timestamp').innerText(),/Contact with a pedestrian/)
  await page.locator('#junction-moments [data-moment="walk-316258302"]').evaluate(el=>el.click())
  await page.evaluate(()=>window.kallioFrame())
  assert.match(await page.locator('#junction-phase').textContent(),/E1 sign/)
  assert.match(await page.locator('#kallio-walk-future').getAttribute('d'),/^M.+ L/)
  assert.equal(await page.locator('#kallio-rider-future').getAttribute('d'),'')
  if(process.env.ROUTE_SCREENSHOTS) await page.screenshot({path:'output/kallio-walk.png'})
  await reopen()
  await toggleDrivingSound(true)
  await click('open-kallio-map')
  await page.locator('#kallio-planner:not([hidden]) summary').evaluate(el=>el.click())
  await start.selectOption(shortRoute.from); await end.selectOption(shortRoute.to)
  await click('drive-kallio-route')
  const crash=await controllerFrames(shortRoute,{laneOffsetAt:d=>d>14 ? -1.6 : 1.75},'collision')
  await page.locator('#primary:not([disabled])').focus()
  await page.keyboard.press('Enter')
  await page.evaluate(()=>window.kallioFrame())
  const warnings=await runControllerFrames(page,crash.frames)
  assert.ok(warnings.some(line=>line.includes('The oncoming car is braking.')))
  assert.equal(await page.locator('#feedback-title').innerText(),'Collision with the oncoming car')
  assert.equal(await page.evaluate(()=>window.kallioAudio.impacts),mix.available?1:0)
  assert.match(await page.locator('#feedback-tip').innerText(),/Stay on your side/)
  assert.match(await page.locator('#source').innerText(),/section 30/i)
  await page.waitForFunction(()=>document.getElementById('history-save-status').hidden,null,{polling:25})
  await reopen(); await click('open-history')
  await page.locator('#saved-events button').filter({hasText:'Collision with the oncoming car · Kaarlenkatu'}).evaluate(button=>button.click())
  await page.waitForFunction(()=>document.getElementById('drive-panel').dataset.mode==='replay',null,{polling:25})
  assert.equal(Number(await page.locator('#timeline').inputValue()),crash.ticks)
  assert.match(await page.locator('#timestamp').innerText(),/Collision with the oncoming car/)
  assert.equal(await page.evaluate(()=>window.kallioAudio.impacts),0)
  assert.equal(await observations.locator('option').filter({hasText:'The oncoming car is braking.'}).count(),1)
  return {metres:132,turn:'right onto Neljäs linja',archivedTicks:ticks,throughTicks:passage.ticks,signedImpactTick:impact.ticks,oncomingImpactTick:crash.ticks,webAudio:mix.available}
}
