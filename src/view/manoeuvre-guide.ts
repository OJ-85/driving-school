import {reverseTrack,threePointTrack} from '../content/course-scenarios'
import type {LessonLanguage} from '../content/lesson-translations'
import {carHalfSize} from '../sim/collisions'
import {nearestCone} from '../sim/course-collisions'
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
  if(end?.world!=='course' || (end.variant!=='threePoint' && end.variant!=='reverseCorner')) return
  const {cones}=end.variant==='threePoint' ? threePointTrack : reverseTrack
  const copy=captions[language]
  const format=new Intl.NumberFormat(language,{minimumFractionDigits:2,maximumFractionDigits:2})
  const metres=(gap:number)=>gap>0 && gap<0.005 ? '< '+format.format(0.01)+' m' : format.format(gap)+' m'
  // Measure every tick, but keep only sparse bumper positions for drawing.
  const front:string[]=[],rear:string[]=[]
  const length=carHalfSize.y
  let minimum=Infinity,tick=0
  for(const frame of frames) {
    if(frame.world!=='course') return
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
  const timeline=[{key:'closest',tick,label:copy.closest+' · '+metres(minimum),view:'above' as const}]
  function describe(frame:PracticeState) {
    const reading=frame.contact==='cone' ? copy.contact : copy.nearest+' · '+metres(nearestCone(frame,cones)!.gap)
    return {message:copy.message,label:reading,reading}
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
  return {world:'course' as const,manoeuvre:true,title:copy.title,paths:copy.paths,timeline,observations:[],describe,project}
}
