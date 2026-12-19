import map from '../../data/osm/kamppi-station-v1.json'
import type { LessonLanguage } from './lesson-translations'

export const stationId='helsinki-kamppi-v1-station'
export const stationQueueId='helsinki-kamppi-v1-queue'
export const stationWalkId='helsinki-kamppi-v1-crossings'
export const stationChangeId='helsinki-kamppi-v1-change'
export const stationSpeedLimit=30
export const queueTargetSeconds=2
// Every historical version belongs to one exercise. Only the latest is used for new drives.
const recordings=[
  [58,stationId],[59,stationQueueId],[60,stationWalkId],[61,stationChangeId],
  [62,stationQueueId],[63,stationChangeId],
] as const
export const stationRecordingIds:ReadonlyMap<number,string>=new Map(recordings)
export const stationVersions:ReadonlyMap<string,typeof recordings[number][0]>=new Map(recordings.map(([version,id])=>[id,version]))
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
export function queueDistance(gap:{metres:number,seconds?:number},language:LessonLanguage) {
  const label={fi:'Väli',sv:'Avstånd',en:'Gap'}[language]
  const format=(n:number)=>n.toFixed(1).replace('.',language==='en' ? '.' : ',')
  // Avoid rounding a short headway up to the two-second training target.
  const seconds=gap.seconds===undefined ? '' : gap.seconds<queueTargetSeconds && gap.seconds>=queueTargetSeconds-.05
    ? '< '+queueTargetSeconds : format(gap.seconds)
  return label+' '+format(gap.metres)+' m'+(seconds ? ' ('+seconds+' s)' : '')
}
export const queueText={
  fi:{
    target:`Harjoituksessa tavoite on vähintään ${queueTargetSeconds} s. Väli jäi tavoitetta lyhyemmäksi vähintään sekunnin ajaksi.`,
    title:'Jonossa Asema-aukiolle',other:'Kaksi autoa edellä',start:'Aja jonossa Asema-aukiolle',
    brief:'Seuraa kahta autoa oikealla kaistalla. Tavoittele ajossa vähintään kahden sekunnin turvaväliä. Tarkista jokainen valo itse ja näytä suuntaa oikealle ennen haaraa.',
    braking:'Edellä ajava jarruttaa',waiting:'Jono pysähtyi',moving:'Jono lähtee liikkeelle',
    gap:'Kasvata turvaväliä',contact:'Törmäys toiseen autoon',tip:'Seuraa jarruvaloja ja jätä tilaa pysähtyä ennen edellä ajavaa.',
    review:'Vertaa omaa jarrutustasi edellä ajavan jarruvaloihin ja tarkista valot ennen liikkeellelähtöä.',
  },
  sv:{
    target:`Målet i övningen är minst ${queueTargetSeconds} s. Avståndet låg under målet i minst en sekund.`,
    title:'I kö till Stationsplatsen',other:'Två bilar framför dig',start:'Kör i kö till Stationsplatsen',
    brief:'Följ två bilar i höger körfält. Sikta på minst två sekunders avstånd under körningen. Kontrollera varje trafikljus själv och blinka höger före förgreningen.',
    braking:'Bilen framför bromsar',waiting:'Kön har stannat',moving:'Kön börjar röra sig',
    gap:'Öka avståndet',contact:'Kollision med en annan bil',tip:'Håll uppsikt över bromsljusen och lämna plats att stanna bakom bilen framför.',
    review:'Jämför din inbromsning med bromsljusen framför dig och kontrollera trafikljuset innan du kör iväg.',
  },
  en:{
    target:`The exercise target is at least ${queueTargetSeconds} s. Your gap stayed below it for at least one second.`,
    title:'In traffic to Asema-aukio',other:'Two cars ahead',start:'Drive in traffic to Asema-aukio',
    brief:'Follow two cars in the right lane. Aim for at least a two-second gap while moving. Check each light yourself and signal right before the fork.',
    braking:'Car ahead braking',waiting:'Queue stopped',moving:'Queue moving off',
    gap:'Leave more space',contact:'Collision with another car',tip:'Watch the brake lights and leave room to stop behind the car ahead.',
    review:'Compare your braking with the brake lights ahead. Check the signal before moving off.',
  },
}
export const stationCarLabels={
  fi:['Punainen auto','Sininen auto'],
  sv:['Röd bil','Blå bil'],
  en:['Red car','Blue car'],
}
export const stationWalkText={
  fi:{
    title:'Kaksi suojatietä matkalla Asema-aukiolle',start:'Harjoittele suojateitä',other:'Kaksi jalankulkijaa',
    brief:'Seuraa oikeaa kaistaa ja näytä suuntaa oikealle ennen haaraa. Tarkista suojatie myös valon vaihtuessa vihreäksi. Anna jalankulkijan ylittää tie esteettä.',
    left:'Jalankulkija lähtee vasemmalta',right:'Jalankulkija lähtee oikealta',crossing:'Jalankulkija suojatiellä',green:'Vihreä valo, jalankulkija vielä suojatiellä',
    clear:'Jalankulkija ylitti tien',blocked:'Jalankulkija joutui pysähtymään',walk:'Jalankulkijan vihreä valo',wait:'Jalankulkijan punainen valo',
    review:'Tarkista, missä jalankulkija oli oman valosi vaihtuessa vihreäksi.',
  },
  sv:{
    title:'Två övergångsställen på väg till Stationsplatsen',start:'Öva vid övergångsställen',other:'Två fotgängare',
    brief:'Följ höger körfält och blinka höger före förgreningen. Kontrollera övergångsstället även när ljuset slår om till grönt. Ge fotgängaren fri passage.',
    left:'Fotgängaren börjar gå från vänster',right:'Fotgängaren börjar gå från höger',crossing:'Fotgängare på övergångsstället',green:'Grönt ljus, fotgängaren är kvar på övergångsstället',
    clear:'Fotgängaren har korsat gatan',blocked:'Fotgängaren måste stanna',walk:'Grönt för fotgängare',wait:'Rött för fotgängare',
    review:'Kontrollera var fotgängaren var när du fick grönt ljus.',
  },
  en:{
    title:'Two crossings on the way to Asema-aukio',start:'Practise pedestrian crossings',other:'Two pedestrians',
    brief:'Follow the right lane and signal right before the fork. Check the crossing even when your light turns green. Give pedestrians room to finish crossing.',
    left:'Pedestrian sets off from the left',right:'Pedestrian sets off from the right',crossing:'Pedestrian on the crossing',green:'Green light, pedestrian still crossing',
    clear:'Pedestrian clear of the road',blocked:'Pedestrian forced to stop',walk:'Pedestrian signal green',wait:'Pedestrian signal red',
    review:'Check where the pedestrian was when your light turned green.',
  },
}
export const stationChangeText={
  fi:{
    title:'Kaistanvaihto Kaivokadulla',start:'Harjoittele kaistanvaihtoa',other:'Auto lähestyy oikealta takaa',
    brief:'Lähde vasemmalta kaistalta. Anna oikealla ajavan auton ohittaa. Tarkista oikea peili ja katve, näytä suuntaa ja vaihda oikealle, kun tilaa on riittävästi. Vilkuta uudelleen ennen haaraa.',
    wait:'Anna oikealla ajavan ohittaa',check:'Tarkista oikea peili ja katve, vilkuta oikealle',move:'Vaihda oikealle, kun tilaa on',changing:'Kaistanvaihto oikealle alkoi',
    passed:'Toinen auto ohitti',settled:'Kaistanvaihto päättyi',strength:'Tarkistit oikean peilin ja katveen ennen kaistanvaihtoa.',
    review:'Vertaa peili- ja katvetarkistuksia kaistanvaihdon alkuun ja tarkista väli toiseen autoon.',
  },
  sv:{
    title:'Körfältsbyte på Brunnsgatan',start:'Öva körfältsbyte',other:'En bil närmar sig bakifrån till höger',
    brief:'Starta i vänster körfält. Låt bilen till höger passera. Kontrollera höger spegel och döda vinkeln, blinka och byt till höger när det finns plats. Blinka igen före förgreningen.',
    wait:'Låt bilen till höger passera',check:'Kontrollera höger spegel och döda vinkeln, blinka höger',move:'Byt till höger när det finns plats',changing:'Körfältsbytet åt höger började',
    passed:'Den andra bilen passerade',settled:'Körfältsbytet avslutades',strength:'Du kontrollerade höger spegel och döda vinkeln före körfältsbytet.',
    review:'Jämför blickarna i spegeln och över axeln med när du började byta körfält. Kontrollera avståndet till den andra bilen.',
  },
  en:{
    title:'Changing lanes on Kaivokatu',start:'Practise changing lanes',other:'Car approaching from behind on the right',
    brief:'Start in the left lane. Let the car on your right pass. Check the right mirror and blind spot, signal and move right when there is room. Signal again before the fork.',
    wait:'Let the car on your right pass',check:'Check right mirror and blind spot, signal right',move:'Move right when there is room',changing:'Right lane change started',
    passed:'Other car passed',settled:'Lane change complete',strength:'You checked the right mirror and blind spot before changing lanes.',
    review:'Compare your mirror and blind spot checks with the start of the lane change. Check the gap to the other car.',
  },
}
export function stationLesson(language:LessonLanguage='fi',id=stationId) {
  const t=stationText[language]
  const variant=id===stationQueueId ? queueText[language] : id===stationWalkId ? stationWalkText[language] :
    id===stationChangeId ? stationChangeText[language] : undefined
  return {...t,...variant,id,kind:'Käsittelyharjoitus',area:language==='sv'?'Helsingfors':'Helsinki',place:t.street+' → '+t.station,
    scene:variant?.title ?? t.title,finished:t.finish,collision:t.kerb,other:variant?.other ?? ''}
}
