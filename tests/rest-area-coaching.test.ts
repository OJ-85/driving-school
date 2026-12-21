import {beforeAll,expect,it} from 'vitest'
import {keyboardSteer,stickSteer} from '../src/controls/steering'
import {prepareCollisions} from '../src/sim/collisions'
import {inRestArea,overtaking,passBody,startOvertaking,stepOvertaking,type OvertakingState} from '../src/sim/overtaking'
import {HZ,neutral} from '../src/sim/vehicle'
import {overtakingCue} from '../src/view/exercises'

beforeAll(prepareCollisions)
const {map,scenarios}=overtaking
const {northZ,southZ,width}=map.restArea
const start=startOvertaking(85,scenarios.fatigue)
const approach={...start,tick:start.distraction!.cueTick,z:40}
const beside:OvertakingState={...approach,z:-10,speed:9,signal:'right'}
const parked={...beside,x:map.roadHalfWidth+width/2,speed:0}
const cue=(s:OvertakingState)=>overtakingCue(s,k=>k,'en')

it('waits for the symptoms, signal and the back of the car to reach the opening',()=>{
  expect(cue({...approach,tick:approach.tick-1})).not.toContain('rest area')
  expect(cue(approach)).toMatch(/\(brake\).*Signal right \(signalRight\)/)
  expect(cue({...beside,hazardsSince:1})).toContain('(hazardLights)')
  expect(cue({...beside,signal:'left'})).not.toContain('(steerRight)')
  expect(cue({...beside,z:southZ-2.19})).not.toContain('(steerRight)')
  expect(cue({...beside,z:southZ-2.21})).toContain('(steerRight)')
  expect(cue({...beside,z:northZ+14})).toContain('(retry)')
  expect(cue({...beside,z:northZ+14})).not.toContain('(steerRight)')
})

it('only suggests Park when the whole stationary car fits, including rotated corners',()=>{
  expect(cue(parked)).toMatch(/Hold the brake down \(brake\) and select P \(park\)/)
  expect(cue({...parked,speed:.01})).toContain('(brake)')
  expect(cue({...parked,gear:'P'})).not.toContain('(park)')
  for(const s of [
    {...parked,speed:.01},
    {...parked,x:map.roadHalfWidth+.89},
    {...parked,x:map.roadHalfWidth+1.1,heading:.25},
    {...parked,x:map.roadHalfWidth+width-.89},
    {...parked,z:southZ-2.19},
    {...parked,z:northZ+2.19},
  ])expect(cue(s)).not.toContain('(park)')
  expect(cue({...beside,speed:0,gear:'P'})).toContain('(drive)')
  expect(cue({...beside,parkingBrake:true})).toContain('(parkingBrake)')
})

it.each(['fi','sv','en'] as const)('uses the selected bindings and instructor level in %s',language=>{
  const label=(s:OvertakingState,coach=true)=>overtakingCue(s,(k,l)=>l+'-'+k,language,coach,'direct')
  expect(label(approach)).toContain(language+'-signalRight')
  expect(label(beside)).toContain(language+'-steerRight')
  expect(label(parked)).toContain(language+'-brake')
  expect(label(parked)).toContain(language+'-park')
  for(const state of [approach,beside,parked])expect(label(state,false)).toBe(label(start,false))
})

function drive(power:number,sample:number,delay:number,wait=0,initial=start){
  const language=(['fi','sv','en'] as const)[delay%3]
  const run='power '+power+' sample '+sample+' delay '+delay+' wait '+wait
  const queue:string[]=[]
  let s=initial,k=0,steered=false,signalled=false,early=false,parkAt=-1,stopAt=-1
  while(s.outcome==='driving'){
    const t=s.tick-initial.tick
    if(t%sample===0){
      const hint=overtakingCue(s,k=>k,language,true,power?'direct':'keyboard')
      if(hint.includes('(park)') && parkAt<0)parkAt=s.tick
      if(hint.includes('(steerRight)') && s.z+passBody(s.heading).halfZ>southZ)early=true
      queue.push(hint)
    }
    const c=queue[Math.floor(t/sample)-delay]??''
    const steer=c.includes('(steerRight)')?1:c.includes('(steerLeft)')?-1:0
    steered ||= steer===1
    k=power?stickSteer(steer*power,s.speed):keyboardSteer(k,steer,s.speed)
    const signal=t>=wait && c.includes('(signalRight)')?'right':undefined
    signalled ||= signal==='right'
    const selectGear=c.includes('(park)')?'P':c.includes('(drive)')?'D':undefined
    s=stepOvertaking(s,{...neutral,signal,selectGear,steer:k,analog:power?true:undefined,gas:c.includes('(gas)'),brake:c.includes('(brake)')})
    if(s.speed===0 && inRestArea(s) && stopAt<0)stopAt=s.tick
  }
  expect(early,run).toBe(false)
  expect(steered,run).toBe(true)
  expect(signalled,run).toBe(true)
  expect(s,run).toMatchObject({outcome:'finished',speed:0,gear:'P',events:[]})
  expect(inRestArea(s),run).toBe(true)
  expect(stopAt,run).toBeGreaterThan(s.distraction!.enteredAt!)
  expect(parkAt,run).toBeGreaterThanOrEqual(stopAt)
  expect(s.tick,run).toBeGreaterThan(parkAt)
}

for(const power of [0,.35,.6,1]){
  const mode=power ? power*100+'% stick' : 'keyboard'
  it('parks from the displayed controls at up to half a second of delay with '+mode,()=>{
    for(const sample of [1,6])for(let delay=0;delay*sample<=HZ/2;delay++)drive(power,sample,delay)
  })
  it('handles a delayed signal or a restart from Park with '+mode,()=>{
    for(const delay of [0,2,4,5])drive(power,6,delay,554)
    for(const sample of [1,6])for(let delay=0;delay*sample<=HZ/2;delay++)
      drive(power,sample,delay,0,{...beside,signal:'off',gear:'P',speed:0,brake:1})
  })
}
