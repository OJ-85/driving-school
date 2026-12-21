import {drives,sampleSeconds,type DriveSample} from '../../scripts/gpu-budget'
import {advanceSession,newRecording,startRecording,type Session} from '../sim/replay'
import {postedLimit} from '../sim/school-zone'
import {HZ,neutral,type Input} from '../sim/vehicle'
import {nextPitch} from '../view/body-pitch'
import {examStages} from '../learning/short-exam'
import {route as examRoad,streetIndex} from '../sim/exam-road'
import {visibleOncoming} from '../sim/exam-route'
import {activeExam} from '../content/road-scenarios'

export const deviceTests={standard:['course','school','rural'],exam:['exam']} as const
export type DeviceTest=keyof typeof deviceTests
export const routes=[...deviceTests.standard,...deviceTests.exam] as const
export type Route=typeof routes[number]
export const qualities=['standard','low'] as const
export type Quality=typeof qualities[number]
export const mirrors=['mirror-left','mirror-center','mirror-right'] as const
export type Mirror=typeof mirrors[number]

// Keep the full user agent out of reports. Windows WebKit identifies itself
// as Safari even when the browser is running on a Windows machine.
export function browserVersion(agent:string,platform:string) {
  const match=agent.match(/Edg\/[\d.]+|Firefox\/[\d.]+/) ?? agent.match(/Chrome\/[\d.]+/)
  if(match) return match[0]
  const safari=agent.match(/Version\/([\d.]+).*Safari/)
  if(!safari) return 'unknown'
  if(platform.startsWith('Win')) return 'Windows WebKit/'+safari[1]
  return (platform.startsWith('Mac')?'Safari/':'WebKit/')+safari[1]
}

// Run the production simulator at its normal tick rate. The benchmark never
// opens the learner account or adds these inputs to a saved practice drive.
export function deviceDrive(route:Route) {
  const exercise=drives[route]
  const recording=newRecording(route==='exam'?undefined:85,exercise)
  let state=startRecording(recording),pitch=0,accumulator=0
  let launched=false
  function ready() {
    if(state.world==='course') return launched
    if(state.world==='rural-tour') return state.distance>=20
    if(state.world==='exam-road') return state.distance>=8
    return state.tick>=15
  }
  function advance(milliseconds:number) {
    accumulator+=Math.min(150,milliseconds)*HZ/1000
    while(accumulator>=1) {
      let input:Input=neutral
      if(state.world==='course' && !launched) {
        input=state.gear==='P' ? {...neutral,brake:true,selectGear:'D'} : {...neutral,gas:true}
      }
      // Match the short-exam GPU fixture through the crossing and first meeting.
      if(state.world==='exam-road' && state.speed*3.6<16) input={...neutral,gas:true}
      const speed=state.speed
      state=advanceSession(state,input,recording.version)
      if(state.outcome!=='driving') throw Error('Drive ended before the sample was complete')
      if(state.world==='course' && state.speed*3.6>=12) launched=true
      pitch=nextPitch(pitch,speed,state.speed)
      accumulator--
    }
    return {state,pitch,ready:ready()}
  }
  return {advance,version:recording.version,exercise}
}

const progress=(s:Session)=>s.world==='exam-road'?Math.round(s.distance):s.world==='rural-tour'?s.distance:-s.z
const street=(s:Session)=>s.world==='exam-road'?examRoad.streets[streetIndex(s.distance+2.2)].name:''

// Exam traffic moves at a fixed speed. Match by lane and route position
// at the same tick, since the visible list can change order as cars enter it.
function metOncoming(initial:Session,end:Session) {
  if(initial.world!=='exam-road' || end.world!=='exam-road') return false
  const elapsed=(end.tick-initial.tick)/HZ
  const behind=visibleOncoming(end).filter(car=>car.at<end.distance)
  return visibleOncoming(initial).some(car=>car.at>initial.distance && behind.some(other=>
    car.lateral===other.lateral && car.speed===other.speed && Math.abs(car.at-elapsed*car.speed-other.at)<.01))
}

export function measureDrive(route:Route,quality:Quality,renderer:string,initial:Session,start:number) {
  const exercise=drives[route],duration=sampleSeconds(exercise)
  const frames:number[]=[],updates=mirrors.map(()=>[] as number[])
  let minimumKmh=Infinity,visibleMirrors=3
  const stage=examStages.findIndex(task=>task.id===exercise)
  const onRoad=(s:Session)=>s.world==='exam-road' && s.variant===activeExam && s.outcome==='driving' && !s.parking
  const exam=route==='exam'?{stage:(stage+1)+'/'+examStages.length,street:street(initial),
    active:stage>=0 && onRoad(initial),from:progress(initial)}:undefined
  // The warm-up frame defines time zero. Count the next second's completed
  // renders through its end, including a frame finishing exactly at 1000 ms.
  const bins=(times:number[])=>Array.from({length:duration},(_,i)=>
    times.filter(t=>t>start+i*1000 && t<=start+(i+1)*1000).length)
  function mirror(id:Mirror,time:number) {
    updates[mirrors.indexOf(id)].push(time)
  }
  function frame(state:Session,time:number,visible:number) {
    if(exam) exam.active &&= onRoad(state) && street(state)===exam.street
    frames.push(time)
    minimumKmh=Math.min(minimumKmh,state.speed*3.6)
    visibleMirrors=Math.min(visibleMirrors,visible)
    return time-start>=duration*1000
  }
  function result(state:Session,pixels:number[],foreground:boolean,contextLost:boolean):DriveSample {
    const milliseconds=frames.at(-1)!-start
    const intervals=frames.map((t,i)=>t-(frames[i-1]??start)).sort((a,b)=>a-b)
    const school=route==='school'
    return {exercise,quality,renderer,pixels,minimumKmh,foreground,contextLost,
      metres:progress(state)-progress(initial),
      exam:exam?{...exam,to:progress(state),metOncoming:metOncoming(initial,state)}:undefined,
      schoolLimits:school?[postedLimit(initial.z),postedLimit(state.z)]:undefined,
      frames:frames.length,milliseconds,seconds:bins(frames),fps:frames.length*1000/milliseconds,
      p95Milliseconds:intervals[Math.ceil(intervals.length*.95)-1],
      visibleMirrors,mirrorUpdates:updates.map(row=>row.length),mirrorSeconds:updates.map(bins)}
  }
  return {mirror,frame,result}
}
