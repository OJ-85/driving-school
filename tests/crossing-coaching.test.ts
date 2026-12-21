import {beforeAll,expect,it} from 'vitest'
import {crossingDraft} from '../src/content/authored-scenario'
import {prepareCollisions} from '../src/sim/collisions'
import {approachRange,crossingDistance,crossingEdge,crossings,startCrossing,stepCrossing,
  vanFront,vanStopStart,walkerOnFarPavement,type Crossing,type CrossingState} from '../src/sim/crossing'
import {neutral} from '../src/sim/vehicle'
import {crossingAction} from '../src/view/crossing-coaching'
import {crossingGuide} from '../src/view/crossing-guide'
import {crossingCue} from '../src/view/exercises'

beforeAll(prepareCollisions)

const languages=['fi','sv','en'] as const
const cue=(s:CrossingState,lang:typeof languages[number]='en')=>crossingAction(s,lang,(k,l)=>l+'-'+k)
const visibility=['dusk','night','lowSun','fog','slush','leaves','snowfall'] as const

it.each(visibility)('leaves the decision to go to the observer in %s',scenario=>{
  const initial=startCrossing(scenario,85)
  for(const s of [initial,{...initial,speed:3,z:25},{...initial,speed:0,z:25,approachStop:50}]){
    const changed={...s,walkerX:-5.4,walkSpeed:.01}
    expect(cue(s)).toEqual(cue(changed))
    expect(crossingCue(s,'en')).toEqual(crossingCue(changed,'en'))
  }
  expect(cue({...initial,z:25,speed:0,approachStop:50})).toContain('only when it is clear')
})

it('preserves child, editor and obscured glass tasks and recovers after using the parking brake',()=>{
  expect(cue(startCrossing('runningChild',85))).toBeUndefined()
  expect(cue(startCrossing('coldStart',85))).toBeUndefined()
  expect(cue(startCrossing('screened',85,crossingDraft('screened')))).toBeUndefined()
  const s=startCrossing('screened',85)
  expect(cue({...s,parkingBrake:true,speed:0})).toContain('(en-parkingBrake)')
  expect(cue({...s,outcome:'finished'})).toBeUndefined()
})

it('distinguishes an early stop, a rolling approach and a complete stop in the last metres',()=>{
  const s={...startCrossing('dusk',85),speed:.01}
  const brake={...neutral,brake:true}
  for(const distance of [-.01,approachRange+.01])expect(stepCrossing({...s,z:crossingEdge+2.2+distance},brake).approachStop).toBeUndefined()
  const near={...s,z:crossingEdge+2.7}
  expect(stepCrossing({...near,speed:1},brake).approachStop).toBeUndefined()
  const stopped=stepCrossing(near,brake)
  expect(stopped.approachStop).toBe(1)
  expect(stepCrossing(stopped,brake).approachStop).toBe(1)
  const guide=crossingGuide([near,stopped],'en')!
  expect(guide.observations).toContainEqual(expect.objectContaining({tick:1,label:'Stopped before the crossing'}))
  expect(guide.describe(stopped).message).toContain('how much room')
})

it('brakes sooner on snow and leaves than on a dry approach at the same speed',()=>{
  const start=(kind:Crossing)=>({...startCrossing(kind,1),speed:5,z:32})
  expect(cue(start('dusk'))).not.toContain('brake')
  for(const kind of ['snowfall','leaves'] as const)expect(cue(start(kind))).toContain('brake')
})

// Apply sampled prompts to the actual pedals. In reduced visibility the
// observer independently waits until the far kerb before choosing to proceed.
function drive(initial:CrossingState,sample:number,delay:number,analog:boolean,lang:typeof languages[number]){
  const queue:string[]=[]
  const van=initial.crossing==='screened'
  const independent=!van && initial.crossing!=='walking'
  let s=initial,stopped:number|undefined,early=false
  const label=[initial.crossing,sample,delay,analog,lang].join(' ')
  while(s.outcome==='driving'){
    if(s.tick%sample===0)queue.push(cue(s,lang)!)
    const hint=queue[Math.floor(s.tick/sample)-delay] ?? ''
    const go=hint.includes('('+lang+'-gas)')
    const wait=independent && s.approachStop!==undefined && !walkerOnFarPavement(s)
    const brake=wait || hint.includes('('+lang+'-brake)')
    if(stopped!==undefined && go && !wait && !walkerOnFarPavement(s))early=true
    const gas=go && !wait
    s=stepCrossing(s,{...neutral,gas:gas && analog ? .55 : gas,brake:brake && analog ? .7 : brake,
      analog:analog ? true : undefined})
    if(s.stoppedBeside || s.approachStop!==undefined)stopped??=crossingDistance(s)
  }
  expect(s.outcome,label).toBe('finished')
  expect(s.events,label).toEqual([])
  expect(early,label).toBe(false)
  expect(stopped,label).toBeGreaterThan(0)
  expect(stopped,label).toBeLessThanOrEqual(van?vanStopStart-vanFront:approachRange)
  expect(s.stoppedBeside,label).toBe(van)
  expect(s.approachStop===undefined,label).toBe(van)
}

it.each(['walking','screened',...visibility] as const)('drives %s on delayed keyboard and analogue prompts',scenario=>{
  for(const sample of [6,12])for(const delay of [0,12,24,36,48])
    for(const analog of [false,true])for(const [i,lang] of languages.entries()){
      const s=startCrossing(scenario,[85,1972,1280][i])
      drive(s,sample,delay/sample,analog,lang)
    }
},20000)

it('recovers after stopping short of the van while the pedestrian is still hidden',()=>{
  const s=startCrossing('screened',crossings.seed)
  for(const speed of [0,.5])drive({...s,z:vanStopStart+4,speed},6,3,false,'en')
})

it('retains a rolling pass and allows recovery once the pedestrian has crossed',()=>{
  const s=startCrossing('screened',85)
  const passed=stepCrossing({...s,z:vanFront+2.21},neutral)
  expect(passed.events.find(e=>e.rule==='pass')).toBeDefined()
  expect(cue({...passed,speed:0})).toContain('en-brake')
  expect(cue({...passed,speed:0,walkerX:-5.4})).toContain('en-gas')
})
