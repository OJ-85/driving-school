import {cockpitGaze} from '../content/cockpit-language'
import {examRoadText} from '../content/exam-road-text'
import {handlingText} from '../content/handling-text'
import {junctionReplayText} from '../content/junction-replay-text'
import type {LessonLanguage} from '../content/lesson-translations'
import type {PracticeState} from '../sim/practice'
import type {Session} from '../sim/replay'
import {bodyPoint,type Pose} from '../sim/vehicle'
import {cyclistAlongsideFrom,driverDoor,exitConfig,exitCyclistZ,freshExitCheck,type VehicleExit} from '../sim/vehicle-exit'
import {drawTrace,sampleTrace} from './recorded-trace'

const captions={
  fi:{title:'Katseet ennen oven avaamista',early:'Liian aikaisin',behind:'Pyöräilijä lähestyy takaa',
    wait:'Odota, että pyöräilijä on ohittanut oven. Tarkista vasen sivupeili ja katve vielä ennen avaamista.',
    brake:'Seisontajarru jäi kytkemättä.',engine:'Moottori jäi käyntiin.'},
  sv:{title:'Blickar innan dörren öppnades',early:'För tidigt',behind:'Cyklisten närmar sig bakifrån',
    wait:'Vänta tills cyklisten har passerat dörren. Kontrollera vänster sidospegel och döda vinkeln igen innan du öppnar.',
    brake:'Parkeringsbromsen var inte åtdragen.',engine:'Motorn var fortfarande igång.'},
  en:{title:'Checks before opening the door',early:'Too early',behind:'Cyclist approaching from behind',
    wait:'Wait for the cyclist to pass the door. Check the left mirror and blind spot again before opening it.',
    brake:'The parking brake was off.',engine:'The engine was still running.'},
}

// Use the last observations at the instant of opening. Looking back after
// opening the door can change the final state but cannot amend the decision.
export function doorChecks(exit:VehicleExit,language:LessonLanguage,offset=0) {
  const opened=exit.openedAt
  if(opened===null) return []
  const check=(key:'mirror-left'|'shoulder-left',tick:number|null)=>{
    const label=cockpitGaze[language][key]
    if(tick===null) return {key,label,missing:junctionReplayText[language].missing}
    const early=!freshExitCheck(tick,opened)
    return {key,tick:offset+tick,label:early ? label+' · '+captions[language].early : label}
  }
  return [check('mirror-left',exit.mirrorTick),check('shoulder-left',exit.shoulderTick)]
}

export function cyclistStatus(z:number,language:LessonLanguage) {
  const text=handlingText[language]
  return z<exitConfig.cyclist.clearAt ? text.passed : z<=cyclistAlongsideFrom ? text.alongside : captions[language].behind
}

// The depot has its own clock. Restrict the trace to the part of the parked
// exercise in which the cyclist exists, and use the car's pose on the map.
export function projectExit(pose:Pose,car:PracticeState,last:number) {
  const exit=car.exit!,start=exit.startTick
  const rider=(elapsed:number)=>bodyPoint(pose,exitConfig.cyclist.lateral,exitCyclistZ(exit,start+elapsed))
  const {x,z}=rider(car.tick-start)
  document.getElementById('course-routes')!.setAttribute('display','inline')
  document.getElementById('exit-rider')!.setAttribute('transform','translate('+x+' '+z+')')
  drawTrace('trace-traffic',sampleTrace(rider,car.tick-start,last-start,1))
  // Same hinge, length and rotation as the 3D door, in car coordinates.
  const door=driverDoor,r=door.length
  const swing=document.getElementById('exit-swing')!
  swing.setAttribute('transform','translate('+pose.x+' '+pose.z+') rotate('+pose.heading*180/Math.PI+') translate('+door.x+' '+door.z+')')
  swing.setAttribute('d','M0 0 V'+r+' A'+r+' '+r+' 0 0 1 '+(-r*Math.sin(door.angle))+' '+r*Math.cos(door.angle)+' Z')
}

export function exitGuide(frames:readonly Session[],language:LessonLanguage) {
  const end=frames.at(-1)
  if(end?.world!=='course' || !end.exit) return
  const copy=captions[language],road=examRoadText[language],handling=handlingText[language]
  const {openedAt,leftAt}=end.exit
  const opening=openedAt===null ? undefined : frames[openedAt]
  const checks=opening?.world==='course' && opening.exit ? doorChecks(opening.exit,language) : []
  const timeline:{key:string,tick:number,label:string}[]=[]
  const bike=exitConfig.cyclist
  const last=end.tick
  const clear=frames.find(frame=>frame.world==='course' && frame.exit && exitCyclistZ(frame.exit,frame.tick)<bike.clearAt)
  if(clear) timeline.push({tick:clear.tick,key:'bike',label:handling.passed})
  if(openedAt!==null) timeline.push({tick:openedAt,key:'door',label:road.openedDoor})
  if(leftAt!==null) timeline.push({tick:leftAt,key:'left',label:road.exitMarker})
  const conflict=end.exit.events.find(event=>event.rule==='traffic')
  if(conflict) timeline.push({tick:conflict.tick,key:'blocked',label:road.blockedCyclist})
  timeline.sort((a,b)=>a.tick-b.tick)

  function describe(frame:PracticeState) {
    const exit=frame.exit!,z=exitCyclistZ(exit,frame.tick)
    const label=cyclistStatus(z,language)
    const notes:string[]=[]
    if(exit.events.some(e=>e.rule==='traffic')) notes.push(road.exitRules.traffic.tip)
    if(exit.events.some(e=>e.rule==='look')) notes.push(road.exitRules.look.tip)
    if(exit.leftAt!==null) {
      if(!exit.parkingBrake) notes.push(copy.brake)
      if(!exit.engineOff) notes.push(copy.engine)
    }
    const message=notes.length ? notes.join(' ') : exit.leftAt!==null ? road.safeExit :
      exit.openedAt!==null ? road.openedDoor : z<bike.clearAt ? road.checkExit : copy.wait
    return {message,label,reading:label}
  }

  function project(frame:PracticeState) {
    projectExit(frame,frame,last)
    drawTrace('trace-player',{past:[],future:[]})
  }
  return {world:'course' as const,title:copy.title,checks,timeline,observations:[],describe,project}
}
