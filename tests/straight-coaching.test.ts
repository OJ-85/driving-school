import {beforeAll,expect,it} from 'vitest'
import type {LessonLanguage} from '../src/content/lesson-translations'
import type {Action} from '../src/controls/bindings'
import {keyboardSteer} from '../src/controls/steering'
import {prepareCourseCollisions} from '../src/sim/course-collisions'
import {startPractice,stepPractice} from '../src/sim/practice'
import {stopMargins} from '../src/sim/stop-bay'
import {neutral} from '../src/sim/vehicle'
import {straightBayGuidance} from '../src/view/handling-cues'

beforeAll(prepareCourseCollisions)
type Exercise='stop'|'reverse'|'combined'
type Mistake='drift'|'early'|'late'

// Execute only the displayed controls, with a configurable reading interval
// and reaction delay. Gear keys act once, pedals and steering stay held.
function drive(exercise:Exercise,lang:LessonLanguage,interval:number,delay:number,pedal:true|number,mistake?:Mistake) {
  let s=startPractice(exercise)
  const pending:string[]=[],gears:string[]=[]
  const analog=typeof pedal==='number'
  let cue='',last='',steer=0,early=false,late=false,corrected=false
  while (s.outcome==='driving' && s.tick<3600) {
    if (s.tick%interval===0) {
      cue=straightBayGuidance(s,lang,(name,language)=>{
        if(language!==lang) throw Error('Wrong binding language')
        return name
      }).action
      if(!cue) throw Error('Missing controls')
      if(cue.includes('(park)')) {
        expect(s.reverseEntry).toBe(true)
        expect(Math.abs(s.speed)).toBe(0)
        expect(cue).toContain('(brake)')
      }
      if(mistake==='early' && !early && (exercise==='reverse'?s.z>=0:s.z<=5)){
        cue='(brake)'
        early=s.speed===0
      }
      if(mistake==='late' && !late && s.gear===(exercise==='reverse'?'R':'D')){
        late=exercise==='reverse' ? s.z>8.5 : s.z< -7
        if(!late) cue='(gas)'
      }
    }
    pending.push(cue)
    const current=pending.length>delay ? pending.shift()! : ''
    const on=(key:Action)=>current.includes('('+key+')')
    const press=(key:Action)=>on(key) && !last.includes('('+key+')')
    let direction:-1|0|1=on('steerRight')?1:on('steerLeft')?-1:0
    if(direction) corrected=true
    if(mistake==='drift'){
      if(exercise==='reverse' && s.tick>=250 && s.tick<288) direction=-1
      if(exercise!=='reverse' && s.tick>=125 && s.tick<141) direction=1
    }
    steer=analog ? direction : keyboardSteer(steer,direction,s.speed)
    const previous=s
    s=stepPractice(s,{...neutral,gas:on('gas') && pedal,brake:on('brake'),steer,analog:analog||undefined,
      check:on('mirror-center')?'mirror-center':on('shoulder-right')?'shoulder-right':undefined,
      selectGear:press('drive')?'D':press('reverse')?'R':press('park')?'P':undefined})
    if(s.gear!==previous.gear) gears.push(s.gear)
    if(s.phase!==previous.phase) {
      expect(stopMargins(s,'yellow').inside).toBe(true)
      expect(s).toMatchObject({gear:'D',sawMirror:false,sawShoulder:false})
    }
    last=current
  }
  expect(s.outcome,JSON.stringify({exercise,interval,delay,pedal,mistake,last})).toBe('finished')
  expect(s.eventTick).toBeNull()
  expect(stopMargins(s,exercise==='stop'?'yellow':'blue').inside).toBe(true)
  if(exercise!=='stop')expect(s).toMatchObject({sawMirror:true,sawShoulder:true,reverseEntry:true})
  if(mistake==='early')expect(early).toBe(true)
  if(mistake==='drift')expect(corrected).toBe(true)
  return gears
}

for(const exercise of ['stop','reverse','combined'] as const) {
  const gears=exercise==='stop'?['D']:exercise==='reverse'?['R','P']:['D','R','P']
  it.each(['fi','sv','en'] as const)('guides '+exercise+' using only the assigned controls in %s',lang=>{
    for(const pedal of [true,1,.5] as const)for(const interval of [1,6,12])for(const delay of [0,12,24,30])
      expect(drive(exercise,lang,interval,delay,pedal)).toEqual(gears)
  },15000)

  it('recovers from early and late stops in '+exercise,()=>{
    expect(drive(exercise,'en',6,24,true,'early')).toEqual(gears)
    const correction=exercise==='reverse'?['R','D']:['D','R']
    expect(drive(exercise,'fi',6,24,true,'late')).toEqual([...correction,...gears])
  })

  it('corrects drifting off the approach line in '+exercise,()=>{
    for(const pedal of [true,1] as const)expect(drive(exercise,'sv',6,24,pedal,'drift')).toEqual(gears)
  })
}

it('asks for fresh checks after moving forward and stops before shifting out of neutral',()=>{
  let s=startPractice('reverse')
  const cue=()=>straightBayGuidance(s,'en',key=>key).action
  s=stepPractice(s,{...neutral,check:'mirror-left'})
  s=stepPractice(s,{...neutral,check:'shoulder-left'})
  expect(cue()).toContain('(reverse)')
  s=stepPractice(s,{...neutral,brake:true,selectGear:'D'})
  for(let i=0;i<30;i++)s=stepPractice(s,{...neutral,gas:true})
  s=stepPractice(s,{...neutral,selectGear:'N'})
  expect(cue()).toContain('(brake)')
  for(let i=0;i<60;i++)s=stepPractice(s,{...neutral,brake:true})
  expect(cue()).toContain('(mirror-center)')
  s=stepPractice(s,{...neutral,check:'mirror-center'})
  expect(cue()).toContain('(shoulder-right)')
})
