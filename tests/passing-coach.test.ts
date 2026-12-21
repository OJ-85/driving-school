import {beforeAll,expect,it} from 'vitest'
import {keyboardSteer,stickSteer} from '../src/controls/steering'
import {prepareCollisions} from '../src/sim/collisions'
import {overtaking,passBody,passDistances,startOvertaking,stepOvertaking,type OvertakingState} from '../src/sim/overtaking'
import {passingMotion} from '../src/sim/peltotie-guidance'
import {HZ,neutral} from '../src/sim/vehicle'
import {overtakingCue} from '../src/view/exercises'

beforeAll(prepareCollisions)
const {scenarios,triggers}=overtaking
const start=startOvertaking(85,scenarios.pass)
const target=start.lead.speed*triggers.returnSeconds
const passing:OvertakingState={...start,x:-start.x,tick:1200,phase:'passing',speed:21,
  reachedLeft:true,signal:'right',backMirror:1180,oncoming:[],z:start.lead.z-4.4-target-.01}
const cue=(s:OvertakingState)=>overtakingCue(s,k=>k,'en')

it('requires actual bumper clearance before steering right, even with an early signal and check',()=>{
  expect(cue(passing)).toMatch(/^Steer right \(steerRight\)/)
  const early={...passing,z:passing.z+.02}
  expect(cue(early)).toContain('Rear gap 51 / 52 m')
  expect(cue(early)).not.toContain('(steerRight)')
  expect(cue({...passing,z:passing.lead.z})).toContain('Hold your line')
  expect(cue({...passing,lead:{...passing.lead,speed:14}})).not.toContain('(steerRight)')
  expect(cue({...passing,speed:23})).toContain('(brake)')
  expect(cue({...passing,hazardsSince:1190})).toContain('(hazardLights)')
  expect(cue({...passing,signal:'left'})).toContain('(signalRight)')
  expect(cue({...passing,signal:'off',phase:'returning'})).toContain('(signalRight)')
})

it.each(['fi','sv','en'] as const)('renews mirror checks and honours remapped controls in %s',language=>{
  const label=(s:OvertakingState,coach=true)=>overtakingCue(s,(k,l)=>l+'-'+k,language,coach,'direct')
  const stale=passing.tick-HZ*triggers.checkSeconds+1
  for(const backMirror of [null,stale]){
    const hint=label({...passing,backMirror})
    expect(hint).toContain(language+'-mirror-right')
    expect(hint).toContain(language+'-mirror-center')
    expect(hint).not.toContain(language+'-steerRight')
  }
  expect(label({...passing,signal:'off'})).toContain(language+'-signalRight')
  expect(label(passing)).toContain(language+'-steerRight')
  expect(label(passing,false)).toBe(label(start,false))
})

it('waits for following space and a mirror check when falling back behind the lead',()=>{
  const behind={...passing,z:start.lead.z+70}
  expect(passingMotion(behind,false)).toMatchObject({stage:'drop',action:'slow'})
  expect(cue(behind)).not.toContain('(steerRight)')
  expect(cue({...behind,speed:12,backMirror:null})).toContain('(mirror-center)')
  expect(cue({...behind,speed:12})).toContain('(steerRight)')
  expect(cue({...behind,signal:'left',oncoming:[start.oncoming[0]]})).toContain('(brake)')
})

for(const mode of ['keyboard','stick','full stick'] as const){
  const direct=mode!=='keyboard'
  it.each(['pass','choice'] as const)('completes %s following the displayed controls with delayed '+mode+' input',name=>{
    // Exercise rapid full-stick corrections separately from the gentle steering cue.
    const maxDelay=mode==='full stick'?10:18
    for(const sample of [1,6])for(let delay=0;delay*sample<=maxDelay;delay++){
      drive(name,sample,delay,false)
    }
  })
  if(mode!=='full stick')it.each(['pass','choice'] as const)('can abandon %s using '+mode+' input',name=>{
    for(const sample of [1,6])for(let delay=0;delay*sample<=6;delay++)drive(name,sample,delay,true)
  })
  if(mode!=='full stick')it.each(['pass','choice'] as const)('leaves room to finish or declines a late start in %s with '+mode,name=>{
    for(const wait of [320,350,400,480,590])drive(name,6,1,false,wait)
  })
  function drive(name:'pass'|'choice',sample:number,delay:number,abort:boolean,wait=0){
    let s=startOvertaking(85+delay*7919,scenarios[name])
    let peak=0,k=0,turned=false
    const queue:string[]=[]
    const language=(['fi','sv','en'] as const)[delay%3]
    const run='sample '+sample+' delay '+delay+' wait '+wait
    while(s.outcome==='driving'){
      if(s.tick%sample===0){
        let hint=overtakingCue(s,k=>k,language,true,direct?'direct':'keyboard')
        // The second-car exercise leaves the decision to the learner.
        if(s.tick<wait)hint=hint.replace('(mirror-left)','')
        else if(name==='choice' && s.leftMirror===null && s.oncoming[0]?.z>s.z)hint+='(mirror-left)'
        queue.push(hint)
      }
      const c=queue[Math.floor(s.tick/sample)-delay]??''
      const steer=c.includes('(steerRight)')?1:c.includes('(steerLeft)')?-1:0
      k=direct?stickSteer(steer*(mode==='stick'?.35:1),s.speed):keyboardSteer(k,steer,s.speed)
      const signal=abort && s.phase==='passing' ? 'right' : c.includes('(signalLeft)')?'left':c.includes('(signalRight)')?'right':undefined
      const mirror=delay%2?'mirror-center':'mirror-right'
      const check=(['mirror-left','shoulder-left',mirror] as const).find(id=>c.includes('('+id+')'))
      const previous=s
      s=stepOvertaking(s,{...neutral,check,signal,analog:direct?true:undefined,steer:k,gas:c.includes('(gas)'),brake:c.includes('(brake)')})
      peak=Math.max(peak,s.speed*3.6)
      if(s.phase==='returning' && previous.phase!=='returning'){
        const {front,rear}=passDistances(s.z,passBody(s.heading).halfZ,s.lead.z)
        expect(previous.signal,run).toBe('right')
        expect(previous.backMirror,run).not.toBeNull()
        if(abort)expect(front,run).toBeGreaterThanOrEqual(s.speed*triggers.followingSeconds)
        else expect(rear,run).toBeGreaterThanOrEqual(s.lead.speed*triggers.returnSeconds)
        turned=true
      }
    }
    if(!wait || abort)expect(turned,run).toBe(true)
    if(wait===590)expect(turned,run).toBe(false)
    const passed=turned && !abort
    expect(s,run).toMatchObject({phase:'home',passed,events:[],outcome:!passed && name==='pass'?'off-route':'finished'})
    expect(peak,run).toBeLessThanOrEqual(overtaking.map.limit)
  }
}
