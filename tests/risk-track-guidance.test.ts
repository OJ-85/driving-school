import {beforeAll,expect,it} from 'vitest'
import {course} from '../src/content/course-scenarios'
import {keyboardSteer,stickSteer} from '../src/controls/steering'
import {prepareCollisions} from '../src/sim/collisions'
import {startPractice,stepPractice} from '../src/sim/practice'
import {bendPace,clearedBypass} from '../src/sim/risk-track-guidance'
import {neutral} from '../src/sim/vehicle'
import {riskTrackAction} from '../src/view/handling-cues'
import {bendSpeed} from '../src/view/instructor'

beforeAll(prepareCollisions)

it('waits for the rear corner to clear the cones before aiming at the return gate',()=>{
  const first=course.avoidance.gates[0]
  const s={...startPractice('avoidanceSnow'),gatesPassed:1,x:first.x,z:first.z-2.5,speed:5}
  expect(clearedBypass({...s,heading:.25})).toBe(false)
  expect(clearedBypass({...s,heading:-.25})).toBe(false)
  expect(clearedBypass(s)).toBe(true)
  expect(riskTrackAction({...s,z:first.z-2},'en',k=>k,false)).not.toContain('steerLeft')
  expect(riskTrackAction(s,'en',k=>k,false)).toContain('steerLeft')
})

it('uses the icy floor as the approach target even on the snowy shoulder and retires the tip at entry',()=>{
  const ice=startPractice('cornerIce')
  const ruts=startPractice('cornerRuts')
  expect(bendPace(ice)).toBeLessThan(bendPace(startPractice('cornerSnow')))
  expect(bendPace(ice)).toBe(bendPace({...ruts,cornerRun:{entry:null,edge:null,ruts:{grip:3,onFloor:0,firstChange:1}}}))
  expect(bendSpeed(ice,'all')).toBe(15)
  expect(bendSpeed(ice,'serious')).toBeUndefined()
  expect(bendSpeed(ice,'off')).toBeUndefined()
  expect(bendSpeed({...ice,cornerRun:{entry:{tick:1,speedKmh:15},edge:null}},'all')).toBeUndefined()
})

it.each(['fi','sv','en'] as const)('uses the learner’s bindings and recovers after a stop in %s',language=>{
  const ice=startPractice('cornerIce')
  const action=(s:typeof ice)=>riskTrackAction(s,language,(k,l)=>l+'-'+k,false)
  expect(action(ice)).toContain(language+'-brake')
  expect(action({...ice,speed:0})).toContain(language+'-gas')
  expect(action({...ice,gear:'N',speed:0})).toContain(language+'-drive')
  expect(action({...ice,parkingBrake:true})).toContain(language+'-parkingBrake')
  expect(action({...ice,speed:4,z:1})).toContain(language+'-steerRight')
  expect(action({...ice,outcome:'finished'})).toBeUndefined()
  expect(action(startPractice('combined'))).toBeUndefined()
})

const variants=['avoidanceDry','avoidanceSnow','avoidanceIce','assistComparison',
  'cornerDry','cornerSnow','cornerIce','cornerRuts'] as const

// Exercise the actual visible controls, including smoothed keyboard inputs,
// intermediate analogue deflections and shorter full-stick corrections.
it.each(variants)('drives %s from the prompts with delayed keyboard and stick inputs',variant=>{
  for(const stick of [0,.45,.6,1]) for(const sample of [1,6,10,12])
    for(let delay=0;delay*sample<=(stick===1?10:24);delay++){
      const label='stick '+stick+' sample '+sample+' delay '+delay
      const language=(['fi','sv','en'] as const)[delay%3]
      let s=startPractice(variant),k=0
      if(s.assists){s.assists.abs=!(delay%2);s.assists.esc=!(delay%3)}
      const hints:string[]=[]
      while(s.outcome==='driving'){
        if(s.tick%sample===0) hints.push(riskTrackAction(s,language,k=>k,!!stick)!)
        const hint=hints[Math.floor(s.tick/sample)-delay]??''
        const steer=hint.includes('(steerRight)')?1:hint.includes('(steerLeft)')?-1:0
        k=stick?stickSteer(steer*stick,s.speed):keyboardSteer(k,steer,s.speed)
        s=stepPractice(s,{...neutral,gas:hint.includes('(gas)'),brake:hint.includes('(brake)'),
          steer:k,analog:stick?true:undefined})
      }
      expect(s.outcome,label).toBe('finished')
      if(s.cornerRun) {
        expect(s.cornerRun.entry!.speedKmh,label).toBeLessThanOrEqual(bendPace(s)*3.6+.1)
        expect(s.cornerRun.edge,label).toBeNull()
      } else {
        expect(s.gatesPassed,label).toBe(2)
        expect(s.contact,label).toBeNull()
        if(s.surface!=='dry')expect(s.avoidanceStart!.speedKmh,label).toBeLessThan(30)
      }
    }
},20000)
