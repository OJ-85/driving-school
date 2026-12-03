import type { Session } from '../src/sim/replay'
import { ruralPose,ruralSection,ruralTour } from '../src/sim/rural-tour'
import { ruralEntrySteering } from '../src/sim/rural-entry'
import type { Input } from '../src/sim/vehicle'
import routeDriver from './exam-driver'

export default function fullExamDriver(s:Session):Partial<Input> {
  const t=s.tick
  if(s.world==='course' && s.drill==='inspection'){
    const checks:Partial<Input>[]=[{cabin:'door'},{cabin:'belt'},{cabin:'seat-middle'},{check:'mirror-left'},
      {check:'mirror-center'},{check:'mirror-right'},{cabin:'finish'}]
    return checks[t]
  }
  if(s.world==='rural-entry') return {gas:t>=510 && s.speed<(s.establishedTick===null?4.4:21.8),
    steer:ruralEntrySteering(s),look:t===518?-1:t===528?1:0,signal:t===0?'right':undefined}
  if(s.world==='rural-tour'){
    const aim=ruralPose(s.distance+Math.max(14,s.speed),ruralTour.spawn.x)
    const desired=Math.atan2(aim.x-s.x,s.z-aim.z)
    const predicted=s.heading+.24*s.speed*Math.tan(s.steering)/2.65
    const limit=ruralTour.map.sections[ruralSection(s.distance+2.2)].limit
    const next=ruralTour.map.sections[ruralSection(s.distance+90)].limit
    const target=(Math.min(limit,next)-2)/3.6
    return {steer:predicted>desired+.012?-1:predicted<desired-.012?1:0,gas:s.speed<target,brake:s.speed>target+.5}
  }
  if(s.world==='signposted') return {brake:t<41,gas:t>=41&&t%52<9,signal:t===2894?'right':undefined,
    steer:t>=2922&&t<3016?1:0}
  if(s.world==='parking') return {signal:t===0?'right':undefined,check:t===2?'mirror-center':undefined,
    brake:t>=414,gas:t>=10&&t<414&&(t<75||t%60<12),steer:t>=200&&t<392?1:0,selectGear:t>=414&&s.speed===0?'P':undefined}
  if(s.world==='exam-road') return routeDriver(s)
  throw new Error('Unsupported exam stage')
}
