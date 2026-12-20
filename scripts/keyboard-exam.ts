import {keyboardSteer,keyboardSteeringDelay} from '../src/controls/steering'
import {examStagesFor,examVerdict,finishExamStage} from '../src/learning/exam'
import {packReplay} from '../src/learning/history'
import {prepareCollisions} from '../src/sim/collisions'
import {advanceSession,newRecording,startRecording,type Session} from '../src/sim/replay'
import {ruralEntrySteering} from '../src/sim/rural-entry'
import {ruralRoad} from '../src/sim/rural-tour'
import {HZ,neutral,type Input} from '../src/sim/vehicle'
import driver from './full-exam-driver'

// Seed 61 selects the left entry, Koskela and angled parking. These timings
// describe key presses, before the game ramps the steering towards full lock.
function keyboardInput(state:Session):Input {
  const t=state.tick
  if(state.world==='rural-entry') return {...neutral,...driver(state),
    steer:ruralEntrySteering(state,keyboardSteeringDelay(state.speed)),
    gas:t>=510 && Math.round(state.speed*3.6)<(state.establishedTick===null?16:79)}
  if(state.world==='signposted') {
    const turn=2966
    return {...neutral,...driver(state),signal:t===turn-28?'left':undefined,steer:t>=turn && t<turn+107?-1:0}
  }
  if(state.world==='parking') return {...neutral,signal:t===0?'right':undefined,check:t===2?'mirror-center':undefined,
    gas:t>=10 && t<430 && (t<75 || t%60<12),brake:t>=430,steer:t>=185 && t<291?1:0,selectGear:t===480?'P':undefined}
  return {...neutral,...driver(state)}
}

export async function keyboardExam() {
  await prepareCollisions()
  const seed=61
  let roadTicks=0,highwayTicks=0,used80=false
  const drives=examStagesFor('full',seed).map(plan=>{
    const seeded=plan.id==='koivula-rural-tour-generated-v1' || plan.id==='course-inspection-exam'
    const record=newRecording(seeded?seed:undefined,plan.id)
    let state=startRecording(record)
    const inputs:Input[]=[]
    let wheel=0,keys=neutral
    while(state.outcome==='driving'){
      if(state.tick>60*60*HZ) throw Error('Timed out driving '+plan.id)
      const cruising=state.world==='rural-tour' || (state.world==='exam-road' && !state.parking)
      if(cruising || state.world==='rural-entry' || state.world==='signposted') roadTicks++
      if(state.world==='rural-tour'){
        const road=ruralRoad(state)
        const limit=road.sections[road.sectionAt(state.distance)].limit
        if(limit>=60) highwayTicks++
        if(limit===80) used80=true
      }
      // Sample long road sections every eight ticks, as in the browser driver.
      if(!cruising || state.tick%8===0) keys=keyboardInput(state)
      inputs.push(keys)
      let input=keys
      if('gear' in state){
        const direction=keys.steer ?? 0
        if(direction!==0 && direction!==-1 && direction!==1) throw Error('Expected digital steering')
        wheel=keyboardSteer(wheel,direction,state.speed)
        input={...keys,steer:wheel}
      }
      record.inputs.push(input)
      state=advanceSession(state,input,record.version)
    }
    const result=finishExamStage(state,record)
    if(state.outcome!=='finished' || result.assessment.events.length)
      throw Error(plan.id+' '+state.outcome+' '+JSON.stringify(result.assessment.events))
    const controls={id:plan.id,title:plan.title,ticks:state.tick,runs:packReplay({...record,inputs}).runs}
    return {result,controls}
  })
  const results=drives.map(drive=>drive.result)
  const verdict=examVerdict(results,'full',seed)
  if(drives.length!==6 || !verdict.complete || verdict.reason || roadTicks<45*60*HZ || highwayTicks*3<roadTicks || !used80)
    throw Error('Full exam requirements not met '+JSON.stringify({verdict,roadTicks,highwayTicks,used80}))
  return {results,controls:{seed,stages:drives.map(drive=>drive.controls),roadTicks,highwayTicks,used80}}
}
