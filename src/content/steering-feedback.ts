import {gateCones,nearestCone} from '../sim/course-collisions'
import type {PracticeState} from '../sim/practice'
import {assessmentText} from './assessment-translations'
import {course} from './course-scenarios'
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

export function steeringFinding(s:PracticeState,language:LessonLanguage) {
  if(s.drill!=='steering') return
  const text=guidance[language],copy=assessmentText[language]
  if(s.contact==='edge') return {title:copy.edgeRule,tip:copy.contactTip}
  if(s.contact==='cone') {
    // The rear corner can strike a cone after the centre has crossed its gate.
    const cone=nearestCone(s,gateCones)!
    const index=course.steeringGates.findIndex(g=>g.z===cone.z)
    const side=cone.x<course.steeringGates[index].x ? text.left : text.right
    return {title:text.gate(index+1)+' · '+side+' · '+copy.coneRule,tip:copy.contactTip}
  }
  if(s.outcome!=='off-route') return
  const gate=course.steeringGates[s.gatesPassed]
  const tip=s.gear!=='D' ? text.gear : s.x>gate.x ? text.moveLeft : text.moveRight
  return {title:text.gate(s.gatesPassed+1)+' · '+copy.gateRule,tip}
}
