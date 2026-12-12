import crossings from '../../data/osm/kallio-crossings-v1.json'
import crossingSigns from '../../data/osm/kallio-crossing-signs-v1.json'
import { approachWidth, kallioBlock, kallioLesson } from './kallio-approach'
import type { LessonLanguage } from './lesson-translations'

export { crossings as kallioCrossings, crossingSigns as kallioCrossingSigns }

const roadsideSigns=crossingSigns.flatMap(({point:[x,z],crossing,yaw})=>{
  if (yaw===null) return []
  const roads=crossings.find(c=>c.id===crossing)!.roads
  return [{x,z,yaw,roads}]
})
const churchSigns=roadsideSigns.filter(sign=>sign.roads.some(id=>kallioBlock.wayIds.includes(id)))
export function kallioRoadsideSigns(planned:boolean) {
  return planned ? roadsideSigns : churchSigns
}

export const kallioYieldId='helsinki-kallio-v1-church-crossing'
export const churchCrossing=crossings.find(c=>c.id===315726910)!
export const kallioWalker={z:0,halfWidth:approachWidth/2,startX:4.3,endX:-4.3,triggerDistance:18,yieldDistance:30}
export const crossingHeading=Math.atan2(churchCrossing.axis[1],churchCrossing.axis[0])

export const signedCrossingText={
  fi:{label:'E1-merkistä tunnistettavia suojateitä',tip:'E1-merkki osoittaa tässä suojatien.'},
  sv:{label:'Övergångsställen att känna igen på märke E1',tip:'Märke E1 visar var övergångsstället finns här.'},
  en:{label:'Crossings to recognize by the E1 sign',tip:'The E1 sign identifies this pedestrian crossing.'},
}

export const kallioCyclistText={
  fi:{preview:'Pyöräilijä Agricolankadun suojatien kohdalla',approach:'Seuraa myös pyörätieltä lähestyvää pyöräilijää.',crossing:'Pyöräilijä ylittää ajorataa.',contact:'Osuma pyöräilijään'},
  sv:{preview:'Cyklist vid övergångsstället på Agricolagatan',approach:'Håll också uppsikt över cyklisten som närmar sig på cykelbanan.',crossing:'Cyklisten korsar körbanan.',contact:'Kollision med en cyklist'},
  en:{preview:'Cyclist at the Agricolankatu crossing',approach:'Watch the cyclist approaching on the shared path.',crossing:'The cyclist is crossing the road.',contact:'Contact with a cyclist'},
}

export function kallioWalkerPoint(offset:number,site:Pick<typeof churchCrossing,'point'|'axis'>=churchCrossing) {
  const {point:[x,z],axis:[dx,dz]}=site
  return {x:x+offset*dx,z:z+offset*dz}
}

export const kallioYieldText={
  fi:{title:'Väistä jalankulkijaa Kalliossa',brief:'Aja Itäistä Papinkatua. Anna oikealta tulevalle jalankulkijalle esteetön kulku ja pysäytä auto suojatien jälkeen vihreään ruutuun.',cue:'Anna jalankulkijalle esteetön kulku suojatiellä.',contact:'Osuma jalankulkijaan',strength:'Annoit jalankulkijan ylittää tien esteettä.'},
  sv:{title:'Väj för en fotgängare i Berghäll',brief:'Kör längs Östra Prästgatan. Ge fotgängaren från höger fri passage och stanna i den gröna rutan efter övergångsstället.',cue:'Ge fotgängaren fri passage på övergångsstället.',contact:'Kollision med en fotgängare',strength:'Du lät fotgängaren gå över gatan obehindrat.'},
  en:{title:'Give way to a pedestrian in Kallio',brief:'Follow Itäinen Papinkatu. Give the pedestrian approaching from the right room to cross, then stop in the green bay beyond the crossing.',cue:'Give the pedestrian room to cross.',contact:'Contact with a pedestrian',strength:'You let the pedestrian cross unhindered.'},
}
export function kallioYieldLesson(language:LessonLanguage='fi') {
  const t=kallioYieldText[language]
  return {...kallioLesson(language),id:kallioYieldId,title:t.title,brief:t.brief,scene:t.title}
}

// Modelled paint dimensions on the seven-metre carriageway. The path supplies
// the direction across the street, perpendicular to the long side of each bar.
export const mappedCrossingStripes = crossings.filter(c=>c.marked && !c.construction).flatMap(({roads,point:[x,z],axis:[dx,dz]})=>{
  const pitch=approachWidth/8
  return Array.from({length:8},(_,i)=>{
    const offset=(i-3.5)*pitch
    return {roads,x:x+dx*offset,z:z+dz*offset,heading:Math.atan2(dz,dx),width:0.44,length:3}
  })
})
export const approachCrossingStripes=mappedCrossingStripes.filter(s=>s.roads.some(id=>kallioBlock.wayIds.includes(id)))
