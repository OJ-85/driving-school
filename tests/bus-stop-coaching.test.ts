import {beforeAll,expect,it} from 'vitest'
import {busRearGap,busStop,pastBus,startBusStop,stepBusStop} from '../src/sim/bus-stop'
import {prepareCollisions} from '../src/sim/collisions'
import {HZ,neutral} from '../src/sim/vehicle'
import {busDrivingCue,busInBay} from '../src/view/bus-stop-cue'

beforeAll(prepareCollisions)
const key=(name:string)=>'bound-'+name

it('waits until the rear corner of the turning bus clears the lane',()=>{
  const base=startBusStop(85,busStop.scenarios.arrival)
  const straight={...base,busX:base.x+3.1,speed:5,busSpeed:1,z:base.busZ+14}
  const turning={...straight,busHeading:.16}
  expect(busInBay(straight)).toBe(true)
  expect(busInBay(turning)).toBe(false)
  expect(busDrivingCue(straight,key,'en')).toMatch(/^Accelerate gently \(bound-gas\)/)
  expect(busDrivingCue(turning,key,'en')).toMatch(/^Brake \(bound-brake\)/)
})

it('distinguishes closing the same gap from following a bus that is pulling away',()=>{
  const base=startBusStop(85,busStop.scenarios.departure)
  const following={...base,phase:'route' as const,busX:base.x,speed:8,busSpeed:9,z:22}
  expect(busDrivingCue(following,key,'en')).not.toContain('bound-brake')
  expect(busDrivingCue({...following,busSpeed:6},key,'en')).toContain('bound-brake')
  expect(busDrivingCue({...following,z:42,busSpeed:6},key,'en')).not.toContain('bound-brake')
  expect(busDrivingCue({...following,speed:12},key,'en')).toContain('bound-brake')
})

it.each(['fi','sv','en'] as const)('in %s uses the actual controls and changes advice at both ends of a signalling bus',language=>{
  const start=startBusStop(85,busStop.scenarios.departure)
  const signal={...start,phase:'indicating' as const,approachingAtSignal:true,waiting:true,z:16}
  const cue=(s:typeof signal)=>busDrivingCue(s,key,language)
  expect(cue(signal)).toContain('(bound-brake)')
  expect(cue({...signal,speed:0})).toContain('(bound-brake)')
  expect(cue({...signal,speed:0})).not.toBe(cue(signal))
  const quiet=busDrivingCue(signal,key,language,false)
  expect(quiet).not.toContain('bound-')
  expect(quiet).not.toBe(busDrivingCue(start,key,language,false))
  const beside={...signal,z:8.2,approachingAtSignal:false}
  expect(busRearGap(beside.z,0)).toBeLessThanOrEqual(0)
  expect(cue(beside)).not.toContain('bound-brake')
  expect(cue({...beside,approachingAtSignal:true})).not.toBe(cue(beside))
  expect(cue({...beside,approachingAtSignal:true})).not.toContain('bound-brake')
  expect(pastBus(-8.2,0)).toBe(false)
  expect(pastBus(-8.21,0)).toBe(true)
  expect(cue({...beside,z:-8.21})).not.toBe(cue(beside))
})

it.each([0,5,10,15,20,30,45,60,75])('follows the prompts with a %i tick delay across all departure times',delay=>{
  const arrival=startBusStop(85,busStop.scenarios.arrival)
  const departure=startBusStop(85,busStop.scenarios.departure)
  const shortest=Math.round(busStop.scenarios.departure.traffic[0].dwellSeconds*HZ)
  const departures=Array.from({length:Math.round(.6*HZ)+1},(_,i)=>({...departure,dwellTicks:shortest+i}))
  for(let s of [arrival,...departures]){
    const queue:string[]=[],changes:string[]=[]
    let peak=0
    while(s.outcome==='driving'){
      const cue=busDrivingCue(s,key,'en')
      const action=cue.includes('(bound-brake)')?'brake':cue.startsWith('Accelerate gently (bound-gas)')?'go':'coast'
      if(changes.at(-1)!==action) changes.push(action)
      queue.push(action)
      const input=queue[s.tick-delay]
      s=stepBusStop(s,{...neutral,gas:input==='go',brake:input==='brake'})
      peak=Math.max(peak,s.speed*3.6)
    }
    const label=s.scenarioId+', dwell '+s.dwellTicks+', delay '+delay
    expect(s,label).toMatchObject({outcome:'finished',events:[]})
    expect(peak,label).toBeLessThanOrEqual(busStop.map.limit)
    expect(changes,label).toContain('go')
    expect(changes.includes('brake'),label).toBe(s.scenarioId===departure.scenarioId)
    expect(changes.length,label).toBeLessThanOrEqual(8)
  }
})
