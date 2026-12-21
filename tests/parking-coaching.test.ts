import {beforeAll,expect,it} from 'vitest'
import {parkingRoads} from '../src/content/road-scenarios'
import {keyboardSteer} from '../src/controls/steering'
import {prepareCollisions} from '../src/sim/collisions'
import {parking,parkingSignAt,startParking,stepParking,type ParkingState} from '../src/sim/parking'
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

const streets=['junction','crosswalk','passenger','shopping','disc'] as const
function atKerb(name:typeof streets[number],z:number):ParkingState {
  const s=startParking(parking.scenarios[name])
  return {...s,x:parkingRoads.get(s.scenarioId)!.target.x,z,beganTurn:true}
}

it('waits for the rear bumper to clear the preceding sign and distinguishes drop-off from shopping',()=>{
  expect(cue(atKerb('passenger',.31))).toMatch(/past C38.*C37 No stopping/)
  expect(cue(atKerb('passenger',.29))).toMatch(/P \(park\).*C38.*Brief stop/)
  for(const name of ['shopping','disc'] as const) {
    for(const z of [.29,-5,-7.19]){
      const state=atKerb(name,z)
      expect(cue(state)).toMatch(/past E2.*C38 No parking/)
      expect(cue(state)).not.toContain('(park)')
      expect(cue({...state,speed:1})).not.toContain('(brake)')
    }
    expect(cue(atKerb(name,-7.21))).toMatch(/P \(park\).*E2 Parking/)
  }
})

it.each(['fi','sv','en'] as const)('shows exact clearance at either junction edge and before the crossing in %s',language=>{
  for(const [name,z] of [['crosswalk',-.3],['junction',10.2],['junction',-10.2]] as const) {
    const hint=(s:ParkingState)=>parkingCue(s,k=>k,language)
    const valid=atKerb(name,z)
    expect(hint(valid)).toMatch(/\(brake\).*P \(park\).*5 m/)
    for(const wrong of [{speed:.1},{x:1.9},{heading:.25}]){
      expect(hint({...valid,...wrong})).not.toContain('(park)')
    }
    const close=hint({...valid,z:z+(name==='junction' && z<0 ? .001 : -.001)})
    expect(close).not.toContain('(park)')
    expect(close).toContain(language==='en'?'4.99 m':'4,99 m')
  }
})

it('guides past the side street but never through the crossing to find a place',()=>{
  const approaching={...atKerb('junction',10.3),speed:1,brake:.1}
  expect(cue(approaching)).not.toContain('(brake)')
  expect(cue(atKerb('junction',0))).toMatch(/\(gas\).*far side.*Car in the junction/)
  expect(cue(atKerb('junction',-9))).toContain('past the junction')
  const late={...atKerb('crosswalk',4.9),x:1.9}
  expect(cue(late)).toContain('(steerRight)')
  expect(cue({...late,z:0})).toContain('Try the exercise again')
  expect(cue(atKerb('crosswalk',-9))).toMatch(/Try the exercise again.*Car on the crossing/)
  expect(cue(atKerb('crosswalk',-17))).not.toMatch(/\(gas\)|\(park\)/)
  expect(cue({...atKerb('shopping',-8),speed:.3})).not.toContain('(park)')
})

for(const direct of [false,true]) {
  it.each([...bays,...streets])('completes %s using prompts with up to half a second of delay ('+(direct?'direct':'keyboard')+')',name=>{
    for(let delay=0;delay<=HZ/2;delay++) {
      let s=startParking(parking.scenarios[name])
      let steer=0
      const prompts:string[]=[]
      const language=(['fi','sv','en'] as const)[delay%3]
      while(s.outcome==='driving' && s.tick<4500) {
        prompts.push(parkingCue(s,k=>k,language,true,direct?'direct':'keyboard'))
        const c=prompts[s.tick-delay]??''
        const d=c.includes('(steerRight)')?1:c.includes('(steerLeft)')?-1:0
        steer=direct?d:keyboardSteer(steer,d,s.speed)
        const input:Input={...neutral,analog:direct?true:undefined,steer,
          brake:c.includes('(brake)'),gas:c.includes('(gas)'),
          check:c.includes('(mirror-center)')?'mirror-center':undefined,
          signal:c.includes('(signalRight)')?'right':undefined,
          selectGear:c.includes('(park)')?'P':c.includes('(reverse)')?'R':undefined,
          parkingDisc:s.disc?.arrival}
        s=stepParking(s,input)
      }
      expect(s.events,'delay '+delay).toEqual([])
      expect(s.outcome,'delay '+delay+' last cue '+prompts.at(-1)).toBe('finished')
      if(name==='passenger') expect(parkingSignAt(s)).toBe('C38')
      if(name==='shopping'||name==='disc') expect(parkingSignAt(s)).toBe('E2')
    }
  })
}
