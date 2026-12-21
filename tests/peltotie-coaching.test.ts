import {beforeAll,expect,it} from 'vitest'
import {prepareCollisions} from '../src/sim/collisions'
import {overtaking,passBody,passDistances,startOvertaking,stepOvertaking,type OvertakingState} from '../src/sim/overtaking'
import {followingMotion,passPreparation} from '../src/sim/peltotie-guidance'
import {HZ,neutral} from '../src/sim/vehicle'
import {overtakingCue} from '../src/view/exercises'

beforeAll(prepareCollisions)
const {scenarios,triggers}=overtaking
const pass=startOvertaking(85,scenarios.pass)
const ready:OvertakingState={...pass,oncoming:[],signal:'left',tick:400,leftMirror:362,leftShoulder:389}
const cue=(s:OvertakingState)=>overtakingCue(s,k=>k,'en')

it('requires space for both vehicles, the approach and the return before guiding left',()=>{
  expect(cue(ready)).toMatch(/^Steer left \(steerLeft\)/)
  const car=pass.oncoming[0]
  for(const s of [
    {...ready,solid:true},
    {...ready,oncoming:[car]},
    {...ready,oncoming:[{...car,z:ready.z+4.39}]},
    {...ready,oncoming:[{...car,z:ready.z+12},car]},
    {...ready,lead:{...ready.lead,speed:overtaking.map.limit/3.6}},
    {...ready,z:triggers.finishZ+40,lead:{...ready.lead,z:triggers.finishZ-40}},
    {...ready,lead:{...ready.lead,z:ready.z-50}},
  ])expect(cue(s)).not.toContain('(steerLeft)')
  expect(passPreparation({...ready,oncoming:[{...car,z:ready.z+4.41}]})).toBe('outbound')
  // Enough time at the theoretical limit can still force the oncoming
  // driver to brake when accelerating and following the displayed cues.
  expect(passPreparation({...ready,oncoming:[{...car,z:-850}]})).toBe('wait')
  const open={...ready,oncoming:[{...car,z:-1000}]}
  expect(passPreparation(open)).toBe('outbound')
  expect(passPreparation({...open,speed:5})).toBe('wait')
  expect(passPreparation({...ready,oncoming:[{...car,z:-760}]})).toBe('wait')
})

it.each(['fi','sv','en'] as const)('shows current controls and renews expiring checks in %s',language=>{
  const label=(s:OvertakingState,coach=true)=>overtakingCue(s,(key,lang)=>lang+'-'+key,language,coach)
  const expiring=ready.tick-HZ*triggers.checkSeconds+1
  expect(label({...ready,hazardsSince:1})).toContain(language+'-hazardLights')
  expect(label({...ready,leftMirror:expiring})).toContain(language+'-mirror-left')
  expect(label({...ready,leftShoulder:null})).toContain(language+'-shoulder-left')
  expect(label({...ready,leftShoulder:expiring})).toContain(language+'-shoulder-left')
  expect(label({...ready,signal:'off'})).toContain(language+'-signalLeft')
  expect(label(ready)).toContain(language+'-steerLeft')
  for(const variant of Object.values(scenarios)){
    const start=startOvertaking(85,variant)
    expect(label(start,false)).not.toContain(language+'-')
    expect(label(start,false)).toBe(label({...start,signal:'left',tick:240},false))
  }
})

it('reacts to actual braking, not a future timestamp, and compares bumper clearance with forward speed',()=>{
  const s=startOvertaking(85,scenarios.suddenStop)
  expect(cue({...s,tick:s.hardBrake!.startTick})).not.toContain('brake lights')
  const lit={...s,lead:{...s.lead,braking:true}}
  expect(cue(lit)).toMatch(/Brake to a stop \(brake\).*brake lights/)
  expect(cue({...lit,speed:0})).toContain('Keep the brake down (brake)')
  expect(cue({...s,speed:18})).toContain('Brake to slow down (brake)')
  expect(cue({...s,speed:11})).toContain('(gas)')
  const turned={...s,heading:.25}
  const {front,target}=followingMotion(turned)
  expect(front).toBeCloseTo(s.z-s.lead.z-2.2-2.2*Math.cos(.25)-.9*Math.sin(.25))
  expect(target).toBeCloseTo(s.speed*Math.cos(.25)*triggers.followingSeconds)
})

for(const direct of [false,true]) {
  it.each(['meet','choice','suddenStop'] as const)('follows the displayed pedals in %s ('+(direct?'direct':'keyboard')+')',name=>{
    for(const sample of [1,6])for(let delay=0;delay*sample<=HZ/2;delay++){
      const language=(['fi','sv','en'] as const)[delay%3]
      let s=startOvertaking(85+delay*7919,scenarios[name])
      let reserve=Infinity,stopped=false,steered=false
      const cues:string[]=[]
      while(s.outcome==='driving'){
        if(s.tick%sample===0)cues.push(overtakingCue(s,k=>k,language))
        const c=cues[Math.floor(s.tick/sample)-delay]??''
        steered ||= c.includes('(steerLeft)')||c.includes('(steerRight)')
        s=stepOvertaking(s,{...neutral,analog:direct?true:undefined,gas:c.includes('(gas)'),brake:c.includes('(brake)')})
        const front=passDistances(s.z,passBody(s.heading).halfZ,s.lead.z).front
        reserve=Math.min(reserve,front-s.speed*triggers.followingSeconds)
        stopped ||= s.speed===0 && s.lead.braking
      }
      const run='sample '+sample+', delay '+delay
      expect(s,run).toMatchObject({outcome:'finished',events:[],passed:false})
      expect(steered,run).toBe(false)
      expect(stopped,run).toBe(name==='suddenStop')
      expect(reserve,run).toBeGreaterThanOrEqual(0)
    }
  })
}
