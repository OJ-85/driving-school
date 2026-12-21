import {courseEdgePoint,gateCones,nearestCone} from '../sim/course-collisions'
import type {PracticeState} from '../sim/practice'
import {assessmentText} from './assessment-translations'
import {course,practiceTrack} from './course-scenarios'
import {avoidanceText} from './avoidance-feedback'
import type {LessonLanguage} from './lesson-translations'

const guidance={
  fi:{
    gate:(n:number)=>'Portti '+n,left:'vasen kartio',right:'oikea kartio',
    moveLeft:'Vie ajolinjaa vasemmalle ennen porttia. Tähtää kartioiden keskelle.',
    moveRight:'Vie ajolinjaa oikealle ennen porttia. Tähtää kartioiden keskelle.',
    gear:'Valitse D pysähdyksissä ja aja portin läpi eteenpäin.',
  },
  sv:{
    gate:(n:number)=>'Port '+n,left:'vänster kon',right:'höger kon',
    moveLeft:'Flytta körlinjen åt vänster före porten. Sikta mitt mellan konerna.',
    moveRight:'Flytta körlinjen åt höger före porten. Sikta mitt mellan konerna.',
    gear:'Välj D när bilen står stilla och kör framåt genom porten.',
  },
  en:{
    gate:(n:number)=>'Gate '+n,left:'left cone',right:'right cone',
    moveLeft:'Move your line to the left before the gate. Aim midway between the cones.',
    moveRight:'Move your line to the right before the gate. Aim midway between the cones.',
    gear:'Select D while stationary and drive forwards through the gate.',
  },
}

type Finding={title:string,tip:string,point?:{x:number,z:number},gate?:number}

export function steeringFinding(s:PracticeState,language:LessonLanguage):Finding|undefined {
  const avoidance=s.drill==='avoidance'
  if(!avoidance && s.drill!=='steering') return
  const text=guidance[language],copy=assessmentText[language]
  const track=avoidanceText[language]
  const gates=avoidance ? course.avoidance.gates : course.steeringGates
  if(avoidance && s.contact==='edge') {
    const point=courseEdgePoint(s,course.avoidance.length)
    if(!point) return {title:copy.edgeRule,tip:track.stay}
    const side=Math.abs(point.x)>=course.width/2-1e-5 ? point.x<0?0:1 : point.z>0?2:3
    return {title:track.edge[side]+' · '+copy.edgeRule,tip:track.stay,point}
  }
  if(s.contact==='edge') return {title:copy.edgeRule,tip:copy.contactTip}
  if(s.contact==='cone') {
    // The rear corner can strike a cone after the centre has crossed its gate.
    const cone=nearestCone(s,avoidance?practiceTrack(undefined,true).cones:gateCones)!
    if(avoidance && cone.gap>1e-5) return {title:copy.coneRule,tip:copy.contactTip}
    if(avoidance && course.avoidance.obstacle.some(([x,z])=>x===cone.x && z===cone.z))
      return {title:track.row+' · '+copy.coneRule,tip:track.approach,point:cone.body,gate:0}
    const index=gates.findIndex(g=>g.z===cone.z)
    const left=cone.x<gates[index].x
    const side=left ? text.left : text.right
    if(avoidance) {
      const tip=s.gatesPassed>index ? index===0?track.hold:track.finish : left?text.moveRight:text.moveLeft
      return {title:[index===0?track.bypass:track.back,side,copy.coneRule].join(' · '),tip,point:cone.body,gate:index}
    }
    return {title:text.gate(index+1)+' · '+side+' · '+copy.coneRule,tip:copy.contactTip}
  }
  if(s.outcome!=='off-route') return
  const gate=gates[s.gatesPassed]
  const tip=s.gear!=='D' ? text.gear : s.x>gate.x ? text.moveLeft : text.moveRight
  if(avoidance) {
    const reason=s.gear!=='D' ? track.gear : track.wrongSide[s.x>gate.x?1:0]
    return {title:[s.gatesPassed===0?track.bypass:track.back,copy.gateRule,reason].join(' · '),tip,gate:s.gatesPassed}
  }
  return {title:text.gate(s.gatesPassed+1)+' · '+copy.gateRule,tip}
}
