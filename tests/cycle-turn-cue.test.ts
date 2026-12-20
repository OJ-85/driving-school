import {beforeAll,expect,it} from 'vitest'
import {authoredRiderVariant,cycleTurnDraft} from '../src/content/authored-turns'
import {turnRoads} from '../src/content/road-scenarios'
import {keyboardSteer} from '../src/controls/steering'
import {prepareCollisions,riderFootprints} from '../src/sim/collisions'
import {cycleTurn,startCycleTurn,stepCycleTurn,type CycleTurnState} from '../src/sim/cycle-turn'
import {neutral,type Input} from '../src/sim/vehicle'
import {turnCue} from '../src/view/exercises'

beforeAll(prepareCollisions)
const variants=cycleTurn.scenarios
const cue=(s:CycleTurnState)=>turnCue(s,undefined,'en')
const ready={mirrorChecked:true,shoulderChecked:true,signal:'right' as const}
const road=turnRoads['cycle-turn']

it('requires the right mirror, right shoulder and right signal even at the steering point',()=>{
  const prompt=(s:CycleTurnState)=>turnCue(s,(action,lang)=>lang+'-'+action,'sv')
  const s={...startCycleTurn(),z:7,cyclistZ:road.northEdge-2}
  const wrong=stepCycleTurn(s,{...neutral,check:'mirror-center'})
  expect(prompt(wrong)).toContain('sv-mirror-right')
  expect(prompt(wrong)).not.toContain('sv-steerRight')
  const mirror=stepCycleTurn(wrong,{...neutral,check:'mirror-right'})
  expect(prompt(mirror)).toContain('sv-shoulder-right')
  expect(prompt(mirror)).not.toContain('sv-mirror')
  const shoulder=stepCycleTurn(mirror,{...neutral,check:'shoulder-right'})
  expect(prompt({...shoulder,hazardsSince:1})).toContain('sv-hazardLights')
  expect(prompt({...shoulder,signal:'left'})).toContain('sv-signalRight')
  const indicated=stepCycleTurn(shoulder,{...neutral,signal:'right'})
  expect(prompt(indicated)).toContain('sv-steerRight')
  expect(prompt(stepCycleTurn(indicated,{...neutral,signal:'off'}))).toContain('sv-signalRight')
})

it('allows for steering buildup only when using the keyboard',()=>{
  const s={...startCycleTurn(),...ready,speed:3.8,z:7.9,cyclistZ:road.northEdge-2}
  expect(cue(s)).toMatch(/^Steer right/)
  expect(turnCue(s,undefined,'en',true,'direct')).not.toContain('Steer right')
  expect(turnCue({...s,z:7.5},undefined,'en',true,'direct')).toMatch(/^Steer right/)
})

it.each(['standard','scooter'] as const)('holds the %s warning until the rear clears the far edge',template=>{
  const s={...startCycleTurn(85,variants[template]),...ready,z:7}
  const half=riderFootprints[s.riderKind].y
  const exit=road.northEdge-half
  const at=(cyclistZ:number)=>cue({...s,cyclistZ})
  expect(at(road.southEdge+half+0.1)).toMatch(/approaching.*Wait/)
  expect(at(road.southEdge+half-0.01)).toMatch(/crossing the road.*Wait/)
  expect(at(exit+0.001)).toMatch(/crossing the road.*Wait/)
  expect(at(exit-0.001)).toMatch(/^Steer right/)
  const slow=authoredRiderVariant({...cycleTurnDraft(template),riderDistanceM:20,riderKmh:1})
  expect(cue({...startCycleTurn(85,slow),...ready,z:7})).toMatch(/^Steer right/)
  for(const lang of ['fi','sv','en'] as const) {
    const quiet=(turning:boolean)=>turnCue({...s,turning,cyclistZ:0},()=>{throw Error('Detailed coaching disabled')},lang,false)
    expect(quiet(false)).toContain('Lehmustie')
    expect(quiet(true)).toBe(quiet(false))
  }
})

it.each(['standard','scooter'] as const)('restarts after the %s rider without crossing the lane edge',template=>{
  for(const [sample,delay] of [[1,0],[1,30],[2,60],[4,88],[6,42],[8,40]]) {
    let s=startCycleTurn(85,variants[template]),wheel=0
    let warning:number|undefined,stopped=false,steered=false
    while(s.outcome==='driving') {
      const prompt=cue(s)
      const wait=prompt.includes('Wait')
      if(wait) warning ??= s.tick
      const occupied=s.cyclistZ+riderFootprints[s.riderKind].y>=road.northEdge
      if(warning!==undefined && occupied && !wait) throw Error('Wait withdrawn at '+s.tick)
      if(wait && s.speed===0) stopped=true
      const right=prompt.startsWith('Steer right')
      if(right && occupied) throw Error('Early steering at '+s.tick)
      steered ||= right
      const brake=wait && warning!==undefined && s.tick>=warning+delay
      const input:Input={...neutral,brake,gas:!brake && Math.round(s.speed*3.6)<14}
      if(prompt.includes('right mirror')) input.check='mirror-right'
      if(prompt.includes('right shoulder')) input.check='shoulder-right'
      if(prompt.includes('Signal right')) input.signal='right'
      for(let i=0;i<sample && s.outcome==='driving';i++) {
        wheel=keyboardSteer(wheel,right?1:prompt.startsWith('Steer left')?-1:0,s.speed)
        s=stepCycleTurn(s,{...input,steer:wheel})
      }
    }
    expect({stopped,steered,outcome:s.outcome,events:s.events},'sample '+sample+', delay '+delay)
      .toEqual({stopped:true,steered:true,outcome:'finished',events:[]})
  }
})
