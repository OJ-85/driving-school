import map from '../../data/osm/kamppi-station-v1.json'
import type { LessonLanguage } from './lesson-translations'

export const stationId='helsinki-kamppi-v1-station'
export const stationFrom='Kaivokatu / Keskuskatu',stationTo='Asema-aukio / Postikatu'
export const stationMap=map
let distance=0
export const stationRoad=map.points.slice(1).map(([ex,ez],i)=>{
  const [x,z]=map.points[i],at=distance
  const length=Math.hypot(ex-x,ez-z),dx=(ex-x)/length,dz=(ez-z)/length
  distance+=length
  return {x,z,dx,dz,at,length,heading:Math.atan2(dx,-dz)}
})
const atNode=(id:number)=>stationRoad[map.nodes.indexOf(id)].at
export const stationFork=atNode(map.fork)
export const stationStart=21,stationFinish=distance-15
export const stationLights=map.controls.filter(c=>c.kind==='signals').map(c=>({id:c.id,at:atNode(c.id)}))
  .sort((a,b)=>a.at-b.at)
export const stationZebras=map.controls.filter(c=>c.markings==='zebra').map(c=>atNode(c.id))

export function stationPoint(at:number,right=0) {
  const s=stationRoad.find(l=>at<l.at+l.length) ?? stationRoad[stationRoad.length-1]
  return {x:s.x+s.dx*(at-s.at)-s.dz*right,z:s.z+s.dz*(at-s.at)+s.dx*right,heading:s.heading}
}

export function stationPosition(p:{x:number,z:number}) {
  let distance=Infinity,at=0,right=0
  for (const s of stationRoad) {
    const x=p.x-s.x,z=p.z-s.z
    const u=Math.min(s.length,Math.max(0,x*s.dx+z*s.dz))
    const d=(x-u*s.dx)**2+(z-u*s.dz)**2
    if (d>=distance) continue
    distance=d
    at=s.at+u
    right=z*s.dx-x*s.dz
  }
  return {at,right}
}

// The two-lane centreline branches into two single-lane ways at the fork.
// Ease the right lane onto its own centreline over the first 16 metres.
export function stationLane(at:number) {
  return 1.75*Math.min(1,Math.max(0,1-(at-stationFork)/16))
}

export const stationText={
  fi:{title:'Kaivokadulta Asema-aukiolle',brief:'Aja oikeaa kaistaa. Seuraa liikennevaloja, näytä suuntaa oikealle ennen haarautumista ja jatka Asema-aukiolle sinisten maalimerkkien väliin.',
    street:'Kaivokatu',station:'Asema-aukio',fork:'Pysy oikealla ja näytä suuntaa oikealle',follow:'Seuraa oikeaa kaistaa',finish:'Saavuit Asema-aukiolle',
    miss:'Reitti jäi kesken',kerb:'Auto poistui ajoradalta',review:'Tarkista uusinnasta liikennevalot, pysäytysviivat ja kaistanvalinta.',lane:'Asema-aukion haara jäi väliin',
    tip:'Valitse oikeanpuoleinen kaista ennen haarautumista.',lightStrength:'Noudatit liikennevaloja.'},
  sv:{title:'Från Brunnsgatan till Stationsplatsen',brief:'Kör i höger körfält. Följ trafikljusen, blinka höger före förgreningen och fortsätt till de blå målmarkeringarna på Stationsplatsen.',
    street:'Brunnsgatan',station:'Stationsplatsen',fork:'Håll till höger och blinka höger',follow:'Följ höger körfält',finish:'Du kom fram till Stationsplatsen',
    miss:'Rutten blev ofullständig',kerb:'Bilen lämnade körbanan',review:'Kontrollera trafikljusen, stopplinjerna och körfältsvalet i reprisen.',lane:'Du missade avfarten till Stationsplatsen',
    tip:'Välj höger körfält före förgreningen.',lightStrength:'Du följde trafikljusen.'},
  en:{title:'From Kaivokatu to Asema-aukio',brief:'Use the right lane. Watch the lights, signal right before the fork and continue between the blue finish markers on Asema-aukio.',
    street:'Kaivokatu',station:'Asema-aukio',fork:'Keep right and signal right',follow:'Follow the right lane',finish:'You reached Asema-aukio',
    miss:'Route incomplete',kerb:'The car left the carriageway',review:'Review the lights, stop lines and lane choice in the replay.',lane:'You missed the Asema-aukio branch',
    tip:'Choose the right lane before the fork.',lightStrength:'You followed the traffic lights.'},
}
export function stationLesson(language:LessonLanguage='fi') {
  const t=stationText[language]
  return {...t,id:stationId,kind:'Käsittelyharjoitus',area:language==='sv'?'Helsingfors':'Helsinki',place:t.street+' → '+t.station,
    scene:t.title,finished:t.finish,collision:t.kerb,other:''}
}
