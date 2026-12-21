import {beforeAll,expect,it} from 'vitest'
import {motorway} from '../src/content/motorway-road'
import {keyboardSteer,stickSteer} from '../src/controls/steering'
import {prepareCollisions} from '../src/sim/collisions'
import {motorwayLimit,startMotorway,stepMotorway,type MotorwayState} from '../src/sim/motorway'
import {mergeSpace} from '../src/sim/motorway-guidance'
import {HZ,neutral,type Signal} from '../src/sim/vehicle'
import {motorwayCue} from '../src/view/exercises'

beforeAll(prepareCollisions)
const {map,triggers,scenarios}=motorway
const start=startMotorway(85,scenarios.koivula)
const ready:MotorwayState={...start,traffic:[],tick:600,signal:'left',mirrorAt:565,shoulderAt:580}
const cue=(s:MotorwayState)=>motorwayCue(s,k=>k,'en')

it('does not invite a move into a closing, occupied or too short gap with an early signal',()=>{
  const actor=start.traffic[1]
  function withTraffic(dz:number,speed=actor.speed) {
    return {...ready,traffic:[{...actor,z:ready.z+dz,speed}]}
  }
  expect(cue({...start,signal:'left'})).toContain('Let the car behind pass')
  expect(cue(withTraffic(0))).toContain('Car alongside')
  const {frontTarget}=mergeSpace(withTraffic(-30))
  expect(cue(withTraffic(-frontTarget-4.39))).toContain('Wait for the gap')
  expect(cue(withTraffic(-frontTarget-4.41))).toContain('(steerLeft)')
  expect(cue(withTraffic(40))).not.toContain('(steerLeft)')
  expect(cue(withTraffic(40,18))).toContain('(steerLeft)')
  expect(cue(withTraffic(14,ready.speed))).not.toContain('(steerLeft)')
  expect(cue({...ready,speed:0})).not.toContain('(steerLeft)')
  expect(cue({...ready,traffic:start.traffic.filter(c=>c.x<0).map(c=>({...c,z:start.z}))})).toContain('(steerLeft)')
  const late=cue({...ready,z:map.entryTaperZ+20})
  expect(late).toContain('(retry)')
  expect(late).toContain('(brake)')
  expect(late).not.toContain('(steerLeft)')
  expect(cue({...ready,phase:'main',x:1.9,z:-130,traffic:[{...actor,z:-162,speed:8}]})).toContain('(brake)')
})

it.each(['fi','sv','en'] as const)('renews expiring checks and follows the selected controls in %s',lang=>{
  const label=(s:MotorwayState,coach=true)=>motorwayCue(s,(k,l)=>l+'-'+k,lang,coach,'direct')
  const stale=ready.tick-HZ*triggers.checkSeconds+10
  expect(label({...ready,mirrorAt:stale})).toContain(lang+'-mirror-left')
  expect(label({...ready,shoulderAt:stale})).toContain(lang+'-shoulder-left')
  expect(label({...ready,signal:'off'})).toContain(lang+'-signalLeft')
  expect(label({...ready,hazardsSince:510})).toContain(lang+'-hazardLights')
  expect(label(ready)).toContain(lang+'-steerLeft')
  expect(label(ready,false)).toBe(label(start,false))
  expect(label({...ready,gear:'N'})).toContain(lang+'-brake')
  expect(label({...ready,parkingBrake:true})).toContain(lang+'-parkingBrake')
  const exit:MotorwayState={...ready,phase:'main',signal:'right',x:1.9,z:map.exitFullZ}
  expect(label({...exit,z:exit.z+1})).not.toContain(lang+'-steerRight')
  expect(label({...exit,mirrorAt:stale})).toContain(lang+'-mirror-right')
  expect(label({...exit,shoulderAt:stale})).toContain(lang+'-shoulder-right')
  expect(label({...exit,signal:'left'})).toContain(lang+'-signalRight')
  expect(label(exit)).toContain(lang+'-steerRight')
  expect(label({...exit,z:map.splitZ+10})).not.toContain(lang+'-steerRight')
  expect(label(exit,false)).toContain('Koivula')
  expect(label(exit,false)).not.toContain(lang+'-')
})

for (const stick of [0,.35,1]) {
  const direct=stick!==0
  it.each(Object.values(scenarios))('completes $id from the prompts with delayed '+(stick?'stick '+stick:'keyboard')+' controls',v=>{
    for(const sample of [1,6])for(let delay=0;delay*sample<=(stick===1?10:18);delay++){
      const label='sample '+sample+' delay '+delay
      const hints:string[]=[]
      let s=startMotorway(85+delay*7919,v),k=0,peak=0,over=0
      let held:Signal|undefined
      const language=(['fi','sv','en'] as const)[delay%3]
      while(s.outcome==='driving'){
        if(s.tick%sample===0) hints.push(motorwayCue(s,k=>k,language,true,direct?'direct':'keyboard'))
        const hint=hints[Math.floor(s.tick/sample)-delay]??''
        const steer=hint.includes('(steerRight)')?1:hint.includes('(steerLeft)')?-1:0
        k=direct?stickSteer(steer*stick,s.speed):keyboardSteer(k,steer,s.speed)
        const signal=hint.includes('(signalLeft)')?'left':hint.includes('(signalRight)')?'right':undefined
        const check=(['mirror-left','shoulder-left','mirror-right','shoulder-right'] as const).find(id=>hint.includes('('+id+')'))
        const prev=s
        const request=held===signal ? undefined : signal===s.signal ? 'off' : signal
        s=stepMotorway(s,{...neutral,check,signal:request,analog:direct?true:undefined,
          steer:k,gas:hint.includes('(gas)'),brake:hint.includes('(brake)')})
        held=signal
        if(prev.phase==='entry' && s.phase==='merging') {
          expect(mergeSpace(prev).blocked,label).toBeUndefined()
          expect(prev.signal,label).toBe('left')
        }
        if(prev.phase==='main' && s.phase==='leaving')expect(prev.signal,label).toBe('right')
        peak=Math.max(peak,s.speed*3.6)
        over=Math.max(over,s.speed*3.6-motorwayLimit(s))
      }
      expect(s,label).toMatchObject({outcome:'finished',events:[],phase:'exit',signal:'off'})
      expect(peak,label).toBeGreaterThan(v===scenarios.winter?80:v.limit-7)
      expect(over,label).toBe(0)
    }
  },15000)
}
