import network from '../../data/osm/kallio-drive-network-v1.json'
import bans from '../../data/osm/kallio-turns-v1.osm.json'
import crossings from '../../data/osm/kallio-crossings-v1.json'
import signs from '../../data/osm/kallio-crossing-signs-v1.json'
import { busStopExclusions } from './kallio-bus-stops'
import { tramExclusions } from './kallio-tracks'
import { buildStreetGraph, findStreetRoute, junctionManeuver, routeSteps, placeName, type Leg } from './kallio-routing'
import type { LessonLanguage } from './lesson-translations'
import type { Pose } from '../sim/vehicle'

export const plannedKallioId = 'helsinki-kallio-v1-planned-route'
export interface KallioEndpoints { from:string; to:string }
export const defaultKallioRoute:KallioEndpoints = {from:'1525997431',to:'edge-75718296-2-1'}
export const plannedRoadWidth = 7
export function mappedSpeedLimit(road:Leg['road']) {
  const limit=Number(road.limit)
  if (!Number.isFinite(limit) || limit<=0) throw Error('Virheellinen nopeusrajoitus kadulla '+road.id)
  return limit
}
export function speedCue(limit:number,language:LessonLanguage) {
  return {fi:'Hidasta',sv:'Sänk farten',en:'Slow down'}[language]+' · '+limit+' km/h'
}
export function speedReading(speedKmh:number,limit:number,language:LessonLanguage) {
  const speed=speedKmh.toLocaleString(language,{maximumFractionDigits:1})
  const reading=Number(speedKmh.toFixed(1))===limit ? '> '+limit : speed
  return {fi:`Nopeutesi oli ${reading} km/h. Rajoitus oli ${limit} km/h.`,
    sv:`Din hastighet var ${reading} km/h. Hastighetsgränsen var ${limit} km/h.`,
    en:`Your speed was ${reading} km/h. The limit was ${limit} km/h.`}[language]
}
const graph = buildStreetGraph(network,bans)
export const plannedJunctionRadius=7
export const plannedJunctions=graph.places.filter(p=>!p.side)
const junctionIds=new Set(plannedJunctions.map(j=>j.id))
export const networkBuildings = network.buildings
export function routeLabel(selection:KallioEndpoints,language:LessonLanguage) {
  return [selection.from,selection.to].map(id=>placeName(graph.places.find(p=>p.id===id)!,language)).join(' → ')
}

function segment(leg:Leg,at:number) {
  const [x,z]=leg.start, dx=(leg.end[0]-x)/leg.length, dz=(leg.end[1]-z)/leg.length
  return {x,z,dx,dz,at,length:leg.length,heading:Math.atan2(dx,-dz),road:leg.road}
}
type Segment = ReturnType<typeof segment>
const directedLegs=[...graph.outgoing.values()].flat()
export const kallioTurnJunctions=plannedJunctions.map(j=>({
  id:j.id,x:j.point[0],z:j.point[1],
  entries:directedLegs.filter(l=>l.to===j.id).map(l=>({...segment(l,0),key:l.from+'>'+l.to})),
  exits:(graph.outgoing.get(j.id) ?? []).map(l=>segment(l,0)),
}))
// Walk upstream along actual street geometry. Stop at the preceding junction so a check
// for one intersection cannot carry through it to a second intersection on the same road.
const observationDistance=35
const approachStrips=directedLegs.filter(l=>plannedJunctions.some(j=>j.id===l.to)).flatMap(entry=>{
  const strips=[]
  let distance=0,leg:Leg|undefined=entry
  while (leg && distance<observationDistance) {
    distance+=leg.length
    strips.push({...segment(leg,-distance),key:entry.from+'>'+entry.to})
    const {from,to}:Leg=leg
    if (plannedJunctions.some(j=>j.id===from)) break
    leg=directedLegs.find(l=>l.to===from && l.from!==to && l.road.name===entry.road.name)
  }
  return strips
})

// OSM specifies the prohibited movement, not the location of the signpost.
// Place the exercise sign on the right, following the bend in the last 12 m.
export const kallioTurnBans=bans.filter(b=>b.restriction==='no_left_turn').map(b=>{
  const junction=kallioTurnJunctions.find(j=>j.id===String(b.via))!
  const entry=junction.entries.find(e=>e.road.id===b.from)!
  const exit=junction.exits.find(e=>e.road.id===b.to)!
  const setback=12
  const strip=approachStrips.find(s=>s.key===entry.key && s.at<=-setback && s.at+s.length>=-setback)!
  const u=-setback-strip.at,right=plannedRoadWidth/2+0.7
  return {id:b.id,junction:junction.id,entry:entry.key,exit:exit.road.id,
    from:entry.road,to:exit.road,code:'C18' as const,
    x:strip.x+strip.dx*u-strip.dz*right,z:strip.z+strip.dz*u+strip.dx*right,heading:strip.heading}
})

export function approachPosition(car:Pose) {
  let nearest=Infinity,position:{key:string;right:number;remaining:number;heading:number}|undefined
  for (const s of approachStrips) {
    if (Math.cos(car.heading-s.heading)<0.85) continue
    const x=car.x-s.x,z=car.z-s.z,u=projection(s,car)
    if (s.at+u < -observationDistance) continue
    const gap=(x-s.dx*u)**2+(z-s.dz*u)**2
    if (gap<=plannedRoadWidth**2/4 && gap<nearest) {
      nearest=gap
      position={key:s.key,right:z*s.dx-x*s.dz,remaining:-(s.at+u),heading:s.heading}
    }
  }
  return position
}
export const networkSegments:Segment[] = []
const seen = new Set<string>()
for (const row of graph.outgoing.values()) for (const leg of row) {
  const key = [leg.road.id,...[leg.from,leg.to].sort()].join('/')
  if (!seen.has(key)) { seen.add(key); networkSegments.push(segment(leg,0)) }
}

// Reserve the right lane on the final street. Project each modelled crossing
// onto the local road axes, including its full width on an oblique approach.
// The five metres before a crossing follow the direction of travel.
function stoppingBay(segments:Segment[],lastStreet:number,length:number,reserveTransitSpace:boolean) {
  const blocked:{start:number;end:number;tracks?:boolean}[]=[]
  const laneWidth=plannedRoadWidth/2
  for (const s of segments) {
    if (s.at+s.length<=lastStreet) continue
    const exclude=(start:number,end:number,tracks=false)=>{
      if (end>=0 && start<=s.length)
        blocked.push({start:s.at+Math.max(0,start),end:s.at+Math.min(s.length,end),tracks})
    }
    if (reserveTransitSpace) {
      for (const {start,end} of tramExclusions(s,laneWidth)) exclude(start,end,true)
      for (const {start,end} of busStopExclusions(s)) exclude(start,end)
    }
    for (const {point:[x,z],axis:[dx,dz]} of crossings) {
      const along=(x-s.x)*s.dx+(z-s.z)*s.dz, right=(z-s.z)*s.dx-(x-s.x)*s.dz
      const parallel=Math.abs(dx*s.dx+dz*s.dz), across=Math.abs(dz*s.dx-dx*s.dz)
      const halfAlong=laneWidth*parallel+1.5*across, halfAcross=laneWidth*across+1.5*parallel
      if (right+halfAcross>=0 && right-halfAcross<=laneWidth) exclude(along-halfAlong-5,along+halfAlong)
    }
    for (const {point:[x,z]} of plannedJunctions) {
      const along=(x-s.x)*s.dx+(z-s.z)*s.dz, right=(z-s.z)*s.dx-(x-s.x)*s.dz
      const gap=Math.max(0,-right,right-laneWidth)
      const radius=plannedJunctionRadius+5
      if (gap>=radius) continue
      const reach=Math.sqrt(radius*radius-gap*gap)
      exclude(along-reach,along+reach)
    }
  }
  let end=length-1
  let blockedByTracks=false
  for (const zone of blocked.sort((a,b)=>b.end-a.end)) {
    if (zone.start>end) continue
    if (zone.end<end-9-0.1) break
    end=Math.min(end,zone.start-0.1)
    if (zone.tracks) blockedByTracks=true
  }
  if (end-9>=Math.max(lastStreet,6)) return {bayStart:end-9,bayEnd:end,through:false,blockedByTracks:false}
  // A short final street can be entirely inside the junction/crossing buffers.
  return {bayStart:length-3,bayEnd:length-3,through:true,blockedByTracks}
}

type RouteLayout=2|45|51|57
function makeRoute(legs:Leg[],layout:RouteLayout) {
  let length=0
  const segments=legs.map(leg=>{
    const s=segment(leg,length)
    length+=s.length
    return s
  })
  let at=0
  // A street can continue through several junctions. The arrival belongs on the
  // final block, even when the previous block has the same street name.
  const steps=routeSteps(legs,layout>=57 ? junctionIds : undefined).map(step=>{
    const start=at
    at+=step.length
    return {...step,at:start}
  })
  const arrival=layout===2 ? {bayStart:length-10,bayEnd:length-1,through:false,blockedByTracks:false} :
    stoppingBay(segments,steps[steps.length-1].at,length,layout>=51)
  const walkingSites=legs.flatMap((leg,i)=>{
    const s=segments[i],at=s.at+s.length
    // Leave room to see the pedestrian after spawning and to finish the encounter before the arrival.
    if (at<=20 || at>=arrival.bayStart-12) return []
    const c=crossings.find(c=>String(c.id)===leg.to && !c.construction && c.roads.includes(leg.road.id))
    if (!c) return []
    // At crossings without mapped paint, the driver must see the front of a mapped
    // sign and drive across its walking line. A turn away at a shared node can miss it.
    const next=segments[i+1]
    const sign=!c.marked && next ? signs.find(p=>{
      if (p.crossing!==c.id || p.yaw===null) return false
      const nx=Math.sin(p.yaw),nz=Math.cos(p.yaw)
      return -(nx*s.dx+nz*s.dz)>=Math.SQRT1_2 && -(nx*next.dx+nz*next.dz)>=Math.SQRT1_2
    }) : undefined
    if (!c.marked && !sign) return []
    const right=c.axis[1]*s.dx-c.axis[0]*s.dz>=0 ? 1 : -1
    const axis=c.axis.map(v=>v*right)
    return [{id:c.id,point:c.point,axis,heading:Math.atan2(axis[1],axis[0]),at,street:leg.road.name,sv:leg.road.sv,
      ...(sign && {signId:sign.id})}]
  })
  const hasTurns=steps.some(s=>s.maneuver==='left' || s.maneuver==='right')
  const turnBans=legs.flatMap((leg,i)=>{
    const at=segments[i].at+leg.length
    const ban=kallioTurnBans.find(b=>b.entry===leg.from+'>'+leg.to)
    if (!ban || at>=arrival.bayStart) return []
    const straight=junctionManeuver(segments[i].heading,segments[i+1].heading)==='straight'
    return [{ban,at,straight}]
  })
  const cyclingSite=walkingSites.find(site=>site.id===1525997449)
  return {segments,steps,length,...arrival,arrivalAt:(arrival.bayStart+arrival.bayEnd)/2,walkingSites,cyclingSite,hasTurns,turnBans}
}
export type PlannedRoute = ReturnType<typeof makeRoute>
// The uninterrupted two-way approach from the north edge of Kaarlenkatu.
export function hasKallioOncoming(route:PlannedRoute) {
  const first=route.segments[0]
  return first.road.id===75731410 && first.road.direction===0 && first.dz>0 && first.length>=100
}
export const kallioMeetingText={
  fi:{preview:'Vastaantuleva auto Kaarlenkadulla',approach:'Auto tulee vastaan. Pysy oikealla.',braking:'Vastaantulija jarruttaa.',waiting:'Vastaantulija odottaa.',meeting:'Autot rinnakkain'},
  sv:{preview:'Mötande bil på Karlsgatan',approach:'Mötande bil. Håll till höger.',braking:'Den mötande bilen bromsar.',waiting:'Den mötande bilen väntar.',meeting:'Bilarna sida vid sida'},
  en:{preview:'Oncoming car on Kaarlenkatu',approach:'Oncoming car. Keep right.',braking:'The oncoming car is braking.',waiting:'The oncoming car is waiting.',meeting:'Cars side by side'},
}
export type RouteCrossing=PlannedRoute['walkingSites'][number]
const routes=new Map<string,PlannedRoute>()
export function plannedRoute(selection:KallioEndpoints,layout:RouteLayout=57):PlannedRoute {
  const key=selection.from+'/'+selection.to+'/v'+layout
  const cached=routes.get(key)
  if (cached) return cached
  if (!graph.places.some(p=>p.id===selection.from) || !graph.places.some(p=>p.id===selection.to))
    throw Error('Tuntematon Kallion reittipiste.')
  const legs=findStreetRoute(graph,selection.from,selection.to)
  if (!legs?.length) throw Error('Kallion pisteiden välillä ei ole ajoreittiä.')
  const result=makeRoute(legs,layout)
  routes.set(key,result)
  return result
}
export function recordedKallioRoute(state:{route?:KallioEndpoints;legacyBay?:true;reserveTransitSpace?:true;junctionSteps?:true}) {
  return plannedRoute(state.route!,state.junctionSteps ? 57 : state.legacyBay ? 2 : state.reserveTransitSpace ? 51 : 45)
}
export function routePoint(route:PlannedRoute,at:number,right=0) {
  const s=route.segments.find(s=>at<s.at+s.length) ?? route.segments[route.segments.length-1]
  return {x:s.x+s.dx*(at-s.at)-s.dz*right,z:s.z+s.dz*(at-s.at)+s.dx*right,heading:s.heading}
}
function projection(s:Segment,p:Pick<Pose,'x'|'z'>) {
  return Math.max(0,Math.min(s.length,(p.x-s.x)*s.dx+(p.z-s.z)*s.dz))
}
export function onCarriageway(p:Pick<Pose,'x'|'z'>) {
  if (inPlannedJunction(p)) return true
  return networkSegments.some(s=>{
    const u=projection(s,p)
    return (p.x-s.x-s.dx*u)**2+(p.z-s.z-s.dz*u)**2 <= (plannedRoadWidth/2)**2
  })
}
export function inPlannedJunction(p:Pick<Pose,'x'|'z'>) {
  return plannedJunctions.some(j=>(p.x-j.point[0])**2+(p.z-j.point[1])**2<=plannedJunctionRadius**2)
}
export function routePosition(route:PlannedRoute,p:Pick<Pose,'x'|'z'>) {
  return nearestPosition(route.segments,p)
}
function nearestPosition(segments:Segment[],p:Pick<Pose,'x'|'z'>) {
  let best=Infinity,at=0,right=0,segment=segments[0]
  for (const s of segments) {
    const u=projection(s,p),dx=p.x-s.x,dz=p.z-s.z
    const gap=(dx-s.dx*u)**2+(dz-s.dz*u)**2
    if (gap<best) { best=gap; at=s.at+u; right=dz*s.dx-dx*s.dz; segment=s }
  }
  return {at,right,segment,distance:Math.sqrt(best)}
}
export function opposingLane(car:Pose) {
  if (inPlannedJunction(car)) return
  const {segment,right,distance}=nearestPosition(networkSegments,car)
  const alignment=Math.cos(car.heading-segment.heading)
  if (segment.road.direction!==0 || distance>plannedRoadWidth/2 || Math.abs(alignment)<0.85) return
  const over=-right*Math.sign(alignment)
  if (over>0.5) return {street:segment.road.name,sv:segment.road.sv,over}
}
export function lanePositionTip(over:number,language:LessonLanguage,tip?:string) {
  const metres=over.toLocaleString(language,{maximumFractionDigits:1})
  const evidence={fi:`Auton keskikohta oli ${metres} m tien keskilinjan vasemmalla puolella.`,
    sv:`Bilens mitt var ${metres} m till vänster om vägens mittlinje.`,
    en:`The centre of your car was ${metres} m to the left of the centreline.`}[language]
  const guidance=tip ?? {fi:'Pidä auto kaksisuuntaisen kadun oikealla puolella.',
    sv:'Håll till höger på en dubbelriktad gata.',en:'Keep to the right on a two-way street.'}[language]
  return evidence+' '+guidance
}
export const plannedText = {
  fi:{title:'Aja suunniteltu reitti Kalliossa',brief:'Seuraa reittiohjeita kartassa merkittyyn päättymiskohtaan.',street:'Kallion reitti',finish:'Saavuit määränpäähän',kerb:'Auto poistui ajoradalta',miss:'Reitti jäi kesken',speed:'Nopeus ylitti 30 km/h',tip:'Seuraa seuraavaa katuohjetta ja pysy ajoradalla.',review:'Vertaa auton sijaintia annettuun reittiohjeeseen.',follow:'Seuraa katua',left:'Käänny vasemmalle',right:'Käänny oikealle',straight:'Jatka suoraan',bay:'Hidasta ja aja määränpään vihreään ruutuun.',stop:'Pysäytä auto tähän.'},
  sv:{title:'Kör den planerade rutten i Berghäll',brief:'Följ vägbeskrivningen till målet som visas på kartan.',street:'Rutten i Berghäll',finish:'Du kom fram till målet',kerb:'Bilen lämnade körbanan',miss:'Rutten blev ofullständig',speed:'Hastigheten översteg 30 km/h',tip:'Följ nästa anvisning och håll dig på körbanan.',review:'Jämför bilens läge med ruttanvisningen.',follow:'Följ gatan',left:'Sväng vänster',right:'Sväng höger',straight:'Fortsätt rakt fram',bay:'Sakta ner och kör in i den gröna rutan vid målet.',stop:'Stanna bilen här.'},
  en:{title:'Drive your planned Kallio route',brief:'Follow the directions to the finish shown on the map.',street:'Kallio route',finish:'You reached your destination',kerb:'The car left the carriageway',miss:'Route incomplete',speed:'Speed exceeded 30 km/h',tip:'Follow the next street instruction and stay on the carriageway.',review:'Compare the position of the car with the route instruction.',follow:'Follow',left:'Turn left',right:'Turn right',straight:'Continue straight',bay:'Slow down and pull into the green destination bay.',stop:'Stop the car here.'},
}
export const arrivalText={
  fi:{through:'Aja sinisten maalimerkkien välistä oikeaa kaistaa pitkin.',bay:'Pysähdy vihreään ruutuun',toB:'pisteeseen B'},
  sv:{through:'Kör mellan de blå målmarkeringarna i höger körfält.',bay:'Stanna i den gröna rutan',toB:'till punkt B'},
  en:{through:'Drive between the blue finish markers in the right lane.',bay:'Stop in the green bay',toB:'to point B'},
}
export function turnCheckTiming(delaySeconds:number,language:LessonLanguage) {
  if (!delaySeconds) return {fi:'Tarkistus osui käännöksen alkuhetkeen.',sv:'Kontrollen gjordes när svängen började.',en:'The check came as the turn began.'}[language]
  const seconds=delaySeconds.toLocaleString(language,{maximumFractionDigits:2})
  return {fi:`Tarkistus tehtiin ${seconds} s käännöksen alkamisen jälkeen.`,sv:`Kontrollen gjordes ${seconds} s efter att svängen började.`,
    en:`The check came ${seconds} s after the turn began.`}[language]
}
export const lateTurnChecks={
  fi:{mirror:'Peili tarkistettiin liian myöhään',left:'Vasen katve tarkistettiin liian myöhään',right:'Oikea katve tarkistettiin liian myöhään'},
  sv:{mirror:'Spegeln kontrollerades för sent',left:'Döda vinkeln på vänster sida kontrollerades för sent',right:'Döda vinkeln på höger sida kontrollerades för sent'},
  en:{mirror:'Mirror checked too late',left:'Left blind spot checked too late',right:'Right blind spot checked too late'},
}
export const turnObservationBrief={
  fi:'Tarkista peili ja kääntymissuunnan katve ennen kuin alat kääntää ohjauspyörää.',
  sv:'Kontrollera spegeln och döda vinkeln åt det håll du ska svänga innan du börjar vrida på ratten.',
  en:'Check your mirror and the blind spot on the side you are turning towards before you steer.',
}
export const turnPositionText={
  fi:{left:'Ryhmity keskilinjan oikealle puolelle.',right:'Ryhmity ajoradan oikeaan reunaan.',
    overlap:'Auto ulottui vastaantulevien puolelle ennen käännöstä',
    rightFault:'Lähestyit oikeaa käännöstä liian vasemmalla',strength:'Ryhmittyminen ennen käännöstä onnistui.',
    evidence:(metres:number,right:string)=>`Kun risteykseen oli ${metres} m, auton keskikohta oli ${right} m keskilinjan oikealla puolella.`},
  sv:{left:'Placera bilen strax till höger om mittlinjen.',right:'Håll mot körbanans högra kant.',
    overlap:'En del av bilen var på mötande trafiks sida före svängen',
    rightFault:'Du låg för långt till vänster före högersvängen',strength:'Du placerade bilen rätt före svängen.',
    evidence:(metres:number,right:string)=>`När det var ${metres} m till korsningen låg bilens mitt ${right} m till höger om mittlinjen.`},
  en:{left:'Position the car just to the right of the centreline.',right:'Keep towards the right edge of the road.',
    overlap:'Part of your car crossed the centreline before the turn',
    rightFault:'Too far left before a right turn',strength:'You positioned the car correctly before turning.',
    evidence:(metres:number,right:string)=>`With ${metres} m to the junction, the centre of your car was ${right} m to the right of the centreline.`},
}
export function turnSignalTiming(leadSeconds:number,language:LessonLanguage) {
  const seconds=Math.abs(leadSeconds).toLocaleString(language,{maximumFractionDigits:2})
  if (!leadSeconds) return {fi:'Vilkun ja käännöksen alku osuivat samalle hetkelle.',sv:'Blinkersen slogs på när svängen började.',en:'The signal came on as the turn began.'}[language]
  return {
    fi:leadSeconds>0 ? `Vilkku syttyi ${seconds} s ennen käännöksen alkua. Harjoituksen vähimmäisennakko on 0,5 s.` : `Vilkku syttyi ${seconds} s käännöksen alkamisen jälkeen.`,
    sv:leadSeconds>0 ? `Blinkersen slogs på ${seconds} s innan svängen började. Övningen kräver minst 0,5 s framförhållning.` : `Blinkersen slogs på ${seconds} s efter att svängen började.`,
    en:leadSeconds>0 ? `The signal came on ${seconds} s before the turn began. This exercise requires at least 0.5 s of advance notice.` : `The signal came on ${seconds} s after the turn began.`,
  }[language]
}
export function plannedLesson(language:LessonLanguage='fi') {
  const t=plannedText[language]
  return {...t,id:plannedKallioId,kind:'Käsittelyharjoitus',area:language==='sv'?'Helsingfors':'Helsinki',place:t.street,scene:t.title,finished:t.finish,collision:t.kerb,other:''}
}
export function arrivalDescription(route:PlannedRoute,language:LessonLanguage) {
  const t=arrivalText[language]
  if (route.through) return t.through+(route.blockedByTracks ? ' '+{fi:'Jätä raitiovaunukiskot vapaiksi.',sv:'Håll spårvagnsspåren fria.',en:'Keep the tram tracks clear.'}[language] : '')
  return t.bay+' · '+Math.round(route.length-route.arrivalAt)+' m '+t.toB
}
export function streetName(road:Leg['road'],language:LessonLanguage) {
  return (language==='sv' && road.sv || road.name) ?? ''
}
