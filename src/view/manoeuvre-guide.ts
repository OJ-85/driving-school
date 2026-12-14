import {reverseTrack,threePointTrack} from '../content/course-scenarios'
import {handlingText} from '../content/handling-text'
import {steeringFinding} from '../content/steering-feedback'
import type {LessonLanguage} from '../content/lesson-translations'
import {carHalfSize} from '../sim/collisions'
import {gateCones,nearestCone} from '../sim/course-collisions'
import type {PracticeState} from '../sim/practice'
import type {Session} from '../sim/replay'
import {bodyPoint,type Pose} from '../sim/vehicle'

const captions={
  fi:{
    title:'Etäisyys kartioon',closest:'Pienin väli',nearest:'Lähin kartio',contact:'Kartiokosketus',
    paths:'Näytä puskurien ajolinjat ja lähin kartio ylhäältä',
    message:'Keltainen viiva seuraa etupuskurin keskikohtaa ja sininen katkoviiva takapuskurin keskikohtaa. Valkoinen viiva näyttää välin auton korista kartioon.',
  },
  sv:{
    title:'Avstånd till konen',closest:'Minsta avstånd',nearest:'Närmaste kon',contact:'Kontakt med en kon',
    paths:'Visa stötfångarnas spår och närmaste kon uppifrån',
    message:'Den gula linjen följer mitten av den främre stötfångaren och den blå streckade linjen mitten av den bakre. Den vita linjen visar avståndet från karossen till konen.',
  },
  en:{
    title:'Cone clearance',closest:'Smallest gap',nearest:'Nearest cone',contact:'Cone contact',
    paths:'Show bumper paths and nearest cone from above',
    message:'The yellow line tracks the centre of the front bumper. The dashed blue line tracks the rear bumper. The white line shows the gap from the car body to the cone.',
  },
}

const el=(id:string)=>document.getElementById(id)!
const point=({x,z}:{x:number,z:number})=>x.toFixed(3)+' '+z.toFixed(3)

export function manoeuvreGuide(frames:readonly Session[],language:LessonLanguage) {
  const end=frames.at(-1)
  if(end?.world!=='course' || (end.variant!=='threePoint' && end.variant!=='reverseCorner' && end.variant!=='steering')) return
  const cones=end.variant==='steering' ? gateCones : end.variant==='threePoint' ? threePointTrack.cones : reverseTrack.cones
  const copy=captions[language]
  const finding=steeringFinding(end,language)
  const timeline:{key:string,tick:number,label:string,view:'above'}[]=[]
  const handling=handlingText[language]
  const format=new Intl.NumberFormat(language,{minimumFractionDigits:2,maximumFractionDigits:2})
  const metres=(gap:number)=>gap>0 && gap<0.005 ? '< '+format.format(0.01)+' m' : format.format(gap)+' m'
  // Measure every tick, but keep only sparse bumper positions for drawing.
  const front:string[]=[],rear:string[]=[]
  const length=carHalfSize.y
  let minimum=Infinity,tick=0,passed=0
  for(const frame of frames) {
    if(frame.world!=='course') return
    if(frame.drill==='steering' && frame.gatesPassed>passed) {
      passed=frame.gatesPassed
      timeline.push({key:'gate-'+passed,tick:frame.tick,label:handling.gate(passed),view:'above'})
    }
    const near=nearestCone(frame,cones)
    if(!near) return
    if(frame.contact==='cone' || near.gap<minimum) {
      minimum=frame.contact==='cone' ? 0 : near.gap
      tick=frame.tick
    }
    if(frame.tick%4===0) {
      front.push(point(bodyPoint(frame,0,-length)))
      rear.push(point(bodyPoint(frame,0,length)))
    }
  }
  if(end.drill==='steering' && (finding || end.outcome==='finished'))
    timeline.push({key:finding?'fault':'target',tick:end.tick,label:finding?.title ?? handling.target,view:'above'})
  const closest=copy.closest+' · '+metres(minimum)
  const shared=timeline.find(marker=>marker.tick===tick)
  if(shared) shared.label+=' · '+closest
  else timeline.push({key:'closest',tick,label:closest,view:'above'})
  timeline.sort((a,b)=>a.tick-b.tick)
  const last=end.tick
  function describe(frame:PracticeState) {
    const reading=frame.contact==='cone' ? copy.contact : copy.nearest+' · '+metres(nearestCone(frame,cones)!.gap)
    return {message:frame.tick===last && finding ? finding.tip : copy.message,label:reading,reading}
  }
  function trace(points:string[],cursor:Pose & {tick:number},offset:number) {
    const past=points.slice(0,Math.ceil(cursor.tick/4))
    past.push(point(bodyPoint(cursor,0,offset)))
    return 'M'+past.join(' L')
  }
  function project(frame:PracticeState) {
    const {x,z,body,edge}=nearestCone(frame,cones)!
    el('front-trace').setAttribute('d',trace(front,frame,-length))
    el('rear-trace').setAttribute('d',trace(rear,frame,length))
    el('nearest-cone').setAttribute('transform','translate('+x+' '+z+')')
    el('cone-gap').setAttribute('d','M'+point(body)+' L'+point(edge))
  }
  return {world:'course' as const,courseOverlay:'manoeuvre' as const,title:copy.title,paths:copy.paths,timeline,observations:[],describe,project}
}
