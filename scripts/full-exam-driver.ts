import type { Session } from '../src/sim/replay'
import { ruralRoad,ruralTour } from '../src/sim/rural-tour'
import { ruralEntrySteering } from '../src/sim/rural-entry'
import type { Input } from '../src/sim/vehicle'
import routeDriver from './exam-driver'

export default function fullExamDriver(s:Session):Partial<Input> {
  const t=s.tick
  if(s.world==='course' && s.drill==='inspection'){
    const checks:Partial<Input>[]=[{cabin:'door'},{cabin:'belt'},{cabin:'seat-middle'},{check:'mirror-left'},
      {check:'mirror-center'},{check:'mirror-right'}]
    if(t<checks.length) return checks[t]
    const pending=s.cabin.technical?.find(c=>!c.answer)
    if(!pending) return {cabin:'finish'}
    return {cabin:!pending.observed?'inspect-component':pending.fault?'hold-component':'approve-component'}
  }
  if(s.world==='rural-entry') return {gas:t>=510 && s.speed<(s.establishedTick===null?4.4:21.8),
    steer:ruralEntrySteering(s),look:t===518?-1:t===528?1:0,signal:t===0?s.turn:undefined}
  if(s.world==='rural-tour'){
    const {pose,sectionAt,sections}=ruralRoad(s)
    const aim=pose(s.distance+Math.max(14,s.speed),ruralTour.spawn.x)
    const desired=Math.atan2(aim.x-s.x,s.z-aim.z)
    const predicted=s.heading+.24*s.speed*Math.tan(s.steering)/2.65
    const limit=sections[sectionAt(s.distance+2.2)].limit
    const next=sections[sectionAt(s.distance+90)].limit
    const target=(Math.min(limit,next)-2)/3.6
    return {steer:predicted>desired+.012?-1:predicted<desired-.012?1:0,gas:s.speed<target,brake:s.speed>target+.5}
  }
  if(s.world==='signposted') {
    const left=s.destination==='Koskela', turnAt=left ? 2978 : 2922
    return {brake:t<41,gas:t>=41&&t%52<9,signal:t===turnAt-28 ? (left?'left':'right') : undefined,
      steer:t>=turnAt && t<turnAt+94 ? (left?-1:1) : 0}
  }
  if(s.world==='parking') {
    const [turn,straighten,stop]=s.scenarioId==='koivula-parking-angled' ? [201,302,442] : [200,392,414]
    return {signal:t===0?'right':undefined,check:t===2?'mirror-center':undefined,
      brake:t>=stop,gas:t>=10&&t<stop&&(t<75||t%60<12),steer:t>=turn&&t<straighten?1:0,selectGear:t>=stop&&s.speed===0?'P':undefined}
  }
  if(s.world==='exam-road') return routeDriver(s)
  throw new Error('Unsupported exam stage')
}
