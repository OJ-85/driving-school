import {beforeAll,expect,it} from 'vitest'
import {keyboardSteer} from '../src/controls/steering'
import {prepareCollisions} from '../src/sim/collisions'
import {approachingLastCar,narrowStreet,parkedRowMargin,startNarrowStreet,stepNarrowStreet,type NarrowStreetState} from '../src/sim/narrow-street'
import {neutral,type Input} from '../src/sim/vehicle'
import {narrowStreetCue} from '../src/view/exercises'

beforeAll(prepareCollisions)
const variants=narrowStreet.scenarios
const cue=(s:NarrowStreetState)=>narrowStreetCue(s,undefined,'en')

it('keeps waiting for oncoming traffic even after an aborted move',()=>{
  const s=startNarrowStreet()
  for (const movedOut of [false,true]) expect(cue({...s,movedOut})).toMatch(/^Stay on your side/)
  expect(cue(startNarrowStreet(85,variants.yield))).toMatch(/^B4: let/)
  const priority=startNarrowStreet(85,variants.priority)
  expect(cue({...priority,oncomingZ:-31})).toMatch(/^B3: the oncoming car/)
})

it('asks for the unrecorded check, accepting a centre mirror and using the selected keys',()=>{
  const left=startNarrowStreet(85,variants.priority)
  const prompt=(s:NarrowStreetState)=>narrowStreetCue(s,(action,lang)=>lang+'-'+action,'sv')
  expect(prompt(left)).toContain('(sv-mirror-left)')
  expect(prompt(left)).toContain('(sv-mirror-center)')
  const wrong=stepNarrowStreet(left,{...neutral,check:'mirror-right'})
  expect(prompt(wrong)).toContain('(sv-mirror-left)')
  const mirror=stepNarrowStreet(wrong,{...neutral,check:'mirror-center'})
  expect(prompt(mirror)).toContain('(sv-shoulder-left)')
  expect(prompt(mirror)).not.toContain('mirror')
  const ready=stepNarrowStreet(mirror,{...neutral,check:'shoulder-left'})
  expect(prompt({...ready,hazardsSince:2})).toContain('(sv-hazardLights)')
  expect(prompt({...ready,signal:'right'})).toContain('(sv-signalLeft)')
  for(const lang of ['fi','sv','en'] as const) {
    const quiet=narrowStreetCue(ready,()=>{throw Error('Detailed coaching disabled')},lang,false)
    expect(quiet).not.toMatch(/[()]/)
    expect(quiet).toBe(narrowStreetCue({...ready,movedOut:true,z:-12},undefined,lang,false))
  }
})

it('uses the rear corner, not the centre or steering lookahead, and waits for the right signal',()=>{
  const s={...startNarrowStreet(),movedOut:true,x:-1.05,z:-11.45,backMirror:true,backShoulder:true}
  expect(parkedRowMargin(s)).toBeGreaterThan(0)
  const angled={...s,heading:0.18}
  expect(parkedRowMargin(angled)).toBeLessThan(0)
  expect(cue({...angled,signal:'right'})).toContain('rear clears')
  expect(cue({...angled,returning:true})).not.toMatch(/^Steer right/)
  expect(cue({...s,backMirror:false})).toContain('right mirror')
  expect(cue({...s,backShoulder:false})).toContain('right shoulder')
  expect(cue({...s,hazardsSince:1})).toContain('hazard lights')
  expect(cue(s)).toContain('Signal right')
  expect(cue({...s,signal:'right'})).toMatch(/^Steer right/)
})

it.each(Object.values(variants))('completes $id by following the live controls without early steering',variant=>{
  let s=startNarrowStreet(85,variant), wheel=0, measured=false
  while(s.outcome==='driving') {
    const text=cue(s)
    const wait=/^Stay on your side|^B4: let|^B3: the oncoming/.test(text)
    const steer=text.startsWith('Steer left')?-1:text.startsWith('Steer right')?1:0
    if(!s.movedOut && steer<0) expect(s.outMirror && s.outShoulder && s.signal==='left').toBe(true)
    if(approachingLastCar(s) && steer>0)
      expect(s.backMirror && s.backShoulder && s.signal==='right' && parkedRowMargin(s)>0).toBe(true)
    measured ||= text.includes('Distance until rear clears')
    wheel=keyboardSteer(wheel,steer,s.speed)
    const input:Input={...neutral,brake:wait,gas:!wait && Math.round(s.speed*3.6)<28,steer:wheel}
    if(text.includes('(1)')) input.check='mirror-left'
    if(text.includes('(Q)')) input.check='shoulder-left'
    if(text.includes('(3)')) input.check='mirror-right'
    if(text.includes('(E)')) input.check='shoulder-right'
    if(text.includes('(Z)')) input.signal='left'
    if(text.includes('(X)')) input.signal='right'
    s=stepNarrowStreet(s,input)
  }
  expect(measured).toBe(true)
  expect(s.outcome).toBe('finished')
  expect(s.events).toEqual([])
})
