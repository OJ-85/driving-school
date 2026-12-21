import {beforeAll,expect,it} from 'vitest'
import {keyboardSteer} from '../src/controls/steering'
import {prepareCollisions} from '../src/sim/collisions'
import {startRoundabout,stepRoundabout} from '../src/sim/roundabout'
import {circularPose,dualStartAngle,roundabout} from '../src/sim/roundabout-road'
import {outerLanePreparation} from '../src/sim/two-lane-roundabout'
import {HZ,neutral,type Input} from '../src/sim/vehicle'
import {roundaboutCue} from '../src/view/exercises'

beforeAll(prepareCollisions)
const variant=roundabout.scenarios.twoLane
const key=(action:string)=>action
function situation(separation:number,angle=dualStartAngle) {
  const s=startRoundabout(85,variant)
  return {...s,...circularPose(variant.layout.innerLaneRadius,angle),tick:400,
    trafficDistance:(angle-dualStartAngle)*variant.layout.laneRadius-separation,
    dual:{...s.dual!,mirrorAt:360,shoulderAt:390}}
}

it('checks relative speed, both bumper gaps and the wrap around the north exit',()=>{
  const behind=situation(12)
  expect(outerLanePreparation(behind).conflict).toBe('behind')
  expect(outerLanePreparation({...behind,trafficSpeed:4}).ready).toBe(true)
  expect(outerLanePreparation(situation(24)).ready).toBe(true)
  expect(outerLanePreparation(situation(-8)).ready).toBe(true)
  expect(outerLanePreparation({...situation(-8),speed:8}).conflict).toBe('ahead')
  for(const angle of [Math.PI-.03,-Math.PI+.03,3*Math.PI]) {
    expect(outerLanePreparation(situation(-6,angle)).conflict).toBe('ahead')
    expect(outerLanePreparation(situation(9,angle)).conflict).toBe('behind')
    for(const separation of [-4,0,4]) {
      const s=situation(separation,angle)
      const cue=roundaboutCue(s,key,'en')
      expect(cue).toContain('alongside')
      expect(roundaboutCue({...s,signal:'right'},key,'en')).toBe(cue)
      expect(cue).not.toContain('signalRight')
    }
  }
})

it.each(['fi','sv','en'] as const)('guides late or missing checks with the bound controls in %s',language=>{
  const s=situation(-15)
  const cue=(mirrorAt:number|null,shoulderAt:number|null,signal:'right'|'off'='off')=>
    roundaboutCue({...s,signal,dual:{...s.dual,mirrorAt,shoulderAt}},key,language)
  expect(cue(null,null)).toContain('(mirror-right)')
  expect(cue(219,380)).toContain('(mirror-right)')
  expect(cue(220,219)).toContain('(shoulder-right)')
  expect(cue(220,350)).toContain('(signalRight)')
  expect(cue(380,null,'right')).toBe(cue(380,null))
  expect(cue(380,390,'right')).not.toContain('(signalRight)')
  const tight={...situation(9),speed:5.85}
  expect(roundaboutCue(tight,key,language)).toContain('(gas)')
  expect(roundaboutCue(tight,key,language,false)).not.toContain('(')
  expect(roundaboutCue({...s,signal:'right',hazardsSince:380},key,language)).toContain('(hazardLights)')
})

it('keeps the full five seconds for actual scoring even after the instructor requests a fresh check',()=>{
  const s={...situation(-20),...circularPose(variant.layout.innerLaneRadius+1.3,dualStartAngle),signal:'right' as const}
  const oldest=s.tick+1-5*HZ
  for(const mirrorAt of [oldest,oldest-1]){
    const crossing={...s,dual:{...s.dual,mirrorAt}}
    expect(roundaboutCue(crossing,key,'en')).toContain('mirror again (mirror-right)')
    const next=stepRoundabout(crossing,neutral)
    expect(next.dual!.changeAt).toBe(next.tick)
    expect(next.events.map(e=>e.rule)).toEqual(mirrorAt===oldest?[]:['outerCheck'])
  }
})

it.each([12,15,19,21,24,27,30])('can follow prompts with delayed controls at a requested %i km/h',speed=>{
  for(const keyboard of [true,false]) for(const delay of [0,12,30,45,60]) {
    let s=startRoundabout(85,variant)
    let steering=0, previous='', held=0, eased=false
    const accelerator:boolean[]=[]
    while(s.outcome==='driving'){
      const cue=roundaboutCue(s,key,'en')
      const action=(['mirror-right','shoulder-right','signalRight'] as const).find(k=>cue.includes('('+k+')'))??''
      if(action!==previous){previous=action;held=0}
      const dir=cue.startsWith('Steer left')?-1:cue.startsWith('Steer right')?1:0
      steering=keyboard?keyboardSteer(steering,dir,s.speed):dir
      accelerator.push(cue.includes('(gas)'))
      const release=accelerator.length>delay && accelerator.shift()
      if(release) eased=true
      const input:Input={...neutral,gas:s.speed*3.6<speed && !release,steer:steering}
      if(action && held++===delay){
        if(action==='signalRight') input.signal='right'
        else input.check=action
      }
      s=stepRoundabout(s,input)
    }
    const label='keyboard='+keyboard+' delay='+delay
    if(speed===21) expect(eased,label).toBe(true)
    expect(s,label).toMatchObject({outcome:'finished',events:[],dual:{exiting:true}})
    expect(s.dual!.outerAt!,label).toBeGreaterThan(s.dual!.changeAt!)
  }
})
