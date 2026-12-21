import {beforeAll,expect,it} from 'vitest'
import {parkingRoads} from '../src/content/road-scenarios'
import {keyboardSteer} from '../src/controls/steering'
import {prepareCollisions} from '../src/sim/collisions'
import {parking,startParking,stepParking,type ParkingState} from '../src/sim/parking'
import {HZ,neutral,type Input} from '../src/sim/vehicle'
import {parkingCue} from '../src/view/exercises'

beforeAll(prepareCollisions)
const parallel={...startParking(parking.scenarios.parallel),signal:'right' as const}
const cue=(s:ParkingState)=>parkingCue(s,k=>k,'en')

it.each(['mirror-center','shoulder-left','shoulder-right'] as const)('checks the age of %s at the next reversing frame',check=>{
  const checked=stepParking(parallel,{...neutral,check})
  const last=checked.tick+parking.triggers.rearCheckSeconds*HZ
  expect(cue({...checked,tick:last-1})).toMatch(/\(brake\).*R \(reverse\)/)
  const expired={...checked,tick:last,gear:'R' as const}
  expect(cue(expired)).toContain('again (mirror-center)')
  expect(cue({...expired,speed:-.45})).not.toContain('mirror-center')
  expect(cue({...expired,speed:-.45,gear:'N'})).toBe('Brake to a stop (brake).')
})

it.each(['fi','sv','en'] as const)('uses the assigned keys only at full coaching level in %s',language=>{
  const hint=(s:ParkingState,coach=true)=>parkingCue(s,(key,lang)=>lang+'-'+key,language,coach)
  expect(hint({...parallel,hazardsSince:0})).toContain(language+'-hazardLights')
  expect(hint({...parallel,signal:'off'})).toContain(language+'-signalRight')
  expect(hint(parallel)).toContain(language+'-mirror-center')
  expect(hint({...parallel,rearCheckTick:0,parkingBrake:true})).toContain(language+'-parkingBrake')
  for(const variant of Object.values(parking.scenarios)){
    const start=startParking(variant)
    expect(hint(start,false)).not.toContain(language+'-')
    expect(hint(start,false)).toBe(hint({...start,signal:'right'},false))
  }
})

it('offers P only once stopped and aligned after reversing into the parallel space',()=>{
  const {x,z,heading}=parkingRoads.get(parallel.scenarioId)!.target
  const parked={...parallel,x,z,heading,beganTurn:true,reversedIntoSpace:true}
  expect(cue(parked)).toMatch(/\(brake\).*P \(park\)/)
  expect(cue({...parked,speed:-.1})).toBe('Brake to a stop (brake).')
  expect(cue({...parked,heading:.25})).not.toContain('(park)')
  expect(cue({...parked,reversedIntoSpace:false})).toContain('reverse in again')
  expect(cue({...parked,z:-2,gear:'D'})).not.toContain('(gas)')
})

const bays=['square','angled','parallel'] as const
it.each(bays)('stops after missing the turn into the %s bay',name=>{
  const reverse=name==='parallel'
  const late:ParkingState={...startParking(parking.scenarios[name]),z:reverse?-3:1,signal:'right',gear:reverse?'R':'D'}
  expect(cue({...late,speed:reverse?-.6:.6})).toBe('Brake to a stop (brake).')
  expect(cue(late)).toContain('another approach')
})

for(const direct of [false,true]) {
  it.each(bays)('parks in the %s bay using only prompts with up to half a second of delay ('+(direct?'direct':'keyboard')+')',name=>{
    for(let delay=0;delay<=HZ/2;delay++) {
      let s=startParking(parking.scenarios[name])
      let steer=0
      const prompts:string[]=[]
      const language=(['fi','sv','en'] as const)[delay%3]
      while(s.outcome==='driving' && s.tick<1600) {
        prompts.push(parkingCue(s,k=>k,language,true,direct?'direct':'keyboard'))
        const c=prompts[s.tick-delay]??''
        const d=c.includes('(steerRight)')?1:c.includes('(steerLeft)')?-1:0
        steer=direct?d:keyboardSteer(steer,d,s.speed)
        const input:Input={...neutral,analog:direct?true:undefined,steer,
          brake:c.includes('(brake)'),gas:c.includes('(gas)'),
          check:c.includes('(mirror-center)')?'mirror-center':undefined,
          signal:c.includes('(signalRight)')?'right':undefined,
          selectGear:c.includes('(park)')?'P':c.includes('(reverse)')?'R':undefined}
        s=stepParking(s,input)
      }
      expect(s.events,'delay '+delay).toEqual([])
      expect(s.outcome,'delay '+delay+' last cue '+prompts.at(-1)).toBe('finished')
    }
  })
}
