import { freeCrossing, freeCycleCrossing } from '../content/free-driving'
import { kallioWalker, kallioWalkerPoint } from '../content/kallio-crossings'
import { cyclistPathEnd, cyclistStopAt, kallioRiderPose } from '../sim/kallio-cyclist'
import { neighbourPoseAhead } from '../sim/free-traffic'
import { queuePose } from '../sim/kamppi-traffic'
import { cityRoute, cityTraffic } from '../content/city-drives'
import { pathPoint, vehiclePoses } from '../content/city-traffic'
import { inView } from '../sim/city-traffic'
import { cityWalkerPoint, crossingOf } from '../sim/city-drive'
import { stationWalkerPoint } from '../sim/kamppi-crossings'
import {exitFrame,exitConfig} from '../sim/vehicle-exit'
import { ruralTraffic } from '../sim/rural-tour'
import { overtaking } from '../sim/overtaking'
import { busCues } from '../sim/bus-stop'
import type { Session } from '../sim/replay'
import { controllerX, roadworks } from '../sim/roadworks'
import { HZ, bodyPoint } from '../sim/vehicle'
import { turningCarPose } from '../sim/unsignaled-turn'
import { circulatingPose } from '../sim/roundabout-road'
import { cycleTurn } from '../sim/cycle-turn'
import { leftTurn } from '../sim/left-turn'
import { crossingRoad } from '../content/road-scenarios'
import { childrenAt } from '../sim/school-zone'
import { examFile, examVariants } from '../content/exam-scenarios'
import { roadPose, route } from '../sim/exam-road'
import { visibleOncoming } from '../sim/exam-route'
import { animalNames, nightRoad } from '../sim/night-road'
import type { Point } from './debug-network'

export interface TrafficIntent {
  name: string
  number?: number
  action: string
  position: Point
  path: Point[] // Direction along the intended route at the frame's current speed.
  waiting: boolean
}

export function debugTraffic(s: Session) {
  const actors: TrafficIntent[] = []
  function add(name: string, action: string, position: Point, path: Point[], waiting = false) {
    actors.push({ name, action, position, path, waiting })
  }
  function carAction(speed: number, braking: boolean, following = false) {
    return braking ? (speed > 0 ? 'Jarruttaa oman auton vuoksi' : 'Odottaa omaa autoa') :
      following ? 'Säilyttää välin edellä ajavaan' : speed > 0 ? 'Jatkaa ajolinjaa' : 'Paikallaan'
  }
  function car(name: string, x: number, z: number, dx: number, dz: number, speed: number, braking: boolean, following = false) {
    add(name, carAction(speed,braking,following), {x,z}, [{x:x+2*speed*dx, z:z+2*speed*dz}], braking || following || speed === 0)
  }
  function walker(name: string, at: (x: number) => Point, x: number, speed: number, waiting: boolean, activated: boolean, endX = -5.4) {
    const moving = activated && !waiting && x > endX && speed > 0
    const action = moving ? 'Ylittää suojatietä' : waiting ? 'Odottaa auton väistämistä' : x <= endX ? 'Ylitys päättynyt' : 'Odottaa'
    add(name, action, at(x), moving ? [at(Math.max(endX, x - 2*speed))] : [], !moving)
  }
  function pupils(clock: number, children: Parameters<typeof childrenAt>[1], locate: (p: Point) => Point) {
    const next = childrenAt(clock + 2*HZ, children)
    childrenAt(clock, children).forEach((p, i) => {
      const walking = clock > 0 && clock / HZ >= children[i].startDelay && p.x > children[i].x - children[i].walkDistance && children[i].speed > 0
      add('Koululainen ' + (i+1), walking ? 'Kävelee kohti reunakiveä' : 'Odottaa jalkakäytävällä', locate(p),
        walking ? [locate(next[i])] : [], !walking)
    })
  }
  const parked=exitFrame(s)
  if(parked && parked.z> -24){
    const bike=exitConfig.cyclist, at=(z:number)=>bodyPoint(s,bike.lateral,z)
    add('Ohittava pyöräilijä','Ohittaa kuljettajan oven',at(parked.z),[at(parked.z-2*bike.speed)])
  }
  switch (s.world) {
    case 'street':
      if (s.tram) {
        const {x,z,speed,yielding,arrivedAt,dwellTicks} = s.tram
        const atStop = arrivedAt !== null && s.tick < arrivedAt + dwellTicks
        add('Raitiovaunu', yielding ? 'Jarruttaa oman auton vuoksi' : atStop ? 'Pysäkillä' : 'Kulkee kiskoilla', {x,z}, [{x:x+2*speed,z}], yielding || atStop)
      }
      if (s.turner) {
        const car = s.turner
        const action = car.turnStartedAt === null ? 'Lähestyy risteystä' : car.heading > Math.PI / 2 ? 'Kääntyy ilman vilkkua' : 'Lehmustiellä'
        add('Vastaantulija', action, {x:car.x,z:car.z}, [0.5, 1, 1.5, 2].map(t => turningCarPose(car.distance + t * car.speed, car.radius)))
      }
      s.traffic.forEach((a,i) => {
        car(a.ambulance ? 'Ambulanssi hälytysajossa' : 'Risteävä auto ' + ((a.id ?? i)+1), a.x, a.z, a.direction, 0, a.speed, a.yielding || !!a.yieldingAtSign, a.following)
        if (a.id !== undefined) actors[i].number = a.id+1
        if (a.yieldingAtSign) actors[i].action = 'Väistää etuajo-oikeutettua tietä'
      })
      break
    case 'free-drive': {
      for (const actor of [s.neighbour,...s.districtTraffic?.cars ?? []]) {
        if (!actor) continue
        const name=actor.district==='market' ? 'Eteläkadun auto' : actor.district==='library' ? 'Kirjastokadun auto' : 'Torikatua kiertävä auto'
        let action=carAction(actor.speed,actor.braking)
        if (actor.brakingForStop) action=actor.speed===0 ? 'Pysähtynyt pysäytysviivalle' : 'Jarruttaa STOP-merkille'
        else if (actor.brakingForTraffic) action='Väistää muuta liikennettä'
        if (actor.signalling) action+=' · Vilkuttaa vasemmalle'
        const path=actor.speed===0 ? [] : [0.5,1,1.5,2].map(seconds=>{
          const {x,z}=neighbourPoseAhead(actor,seconds)
          return {x,z}
        })
        add(name,action,{x:actor.x,z:actor.z},path,actor.braking || actor.speed===0)
      }
      if (s.cyclist) {
        const {x,speed,braking}=s.cyclist, {z,endX}=freeCycleCrossing
        add('Keskuskadun pyöräilijä',s.cyclist.entry && !s.cyclist.entry.committed && (braking || speed===0) ? 'Väistää ajoradan liikennettä' : braking ? 'Jarruttaa oman auton vuoksi' : x===endX ? 'Ylitys päättynyt' : speed>0 ? 'Ajaa pyörätietä' : 'Odottaa',
          {x,z},[{x:Math.min(endX,x+2*speed),z}],braking || speed===0)
      }
      if (s.walker) walker('Keskuskadun jalankulkija',x=>({x,z:freeCrossing.z}),s.walker.x,s.walker.speed,s.walker.blocked,s.walker.started,freeCrossing.endX)
      break
    }
    case 'left-turn':
      s.traffic.forEach((a,i) => car('Vastaantuleva ' + (i+1), leftTurn.map.laneX, a.z, 0, 1, a.speed, a.brakingForPlayer, a.brakingForLead))
      break
    case 'city-drive': {
      const route=cityRoute(s.scenarioId)
      s.walkers.forEach(({crossing,walker:w},i)=>walker('Jalankulkija '+(i+1),x=>cityWalkerPoint(route,crossing,x),w.x,w.speed,w.blocked,w.started,-crossingOf(route,crossing).half-0.8))
      s.traffic?.forEach((actor,i)=>{
        if (!inView(actor)) return
        const spec=cityTraffic(s.scenarioId).actors[i],waiting=actor.speed===0
        add((spec.kind==='tram' ? 'Raitiovaunu ' : 'Auto ')+(i+1),waiting ? 'Odottaa' : actor.braking ? 'Jarruttaa' : 'Jatkaa ajolinjaa',vehiclePoses(spec,actor.at)[0],
          waiting ? [] : [1,2].map(t=>pathPoint(spec,actor.at+t*actor.speed)),waiting || actor.braking)
      })
      break
    }
    case 'kamppi':
      s.pedestrians?.forEach(({site,walker:w},i)=>walker('Jalankulkija '+(i+1),x=>stationWalkerPoint(site,x),w.x,w.speed,w.blocked,w.started,site.endX))
      s.traffic?.forEach((actor,i)=>{
        const action=actor.speed===0 ? 'Odottaa jonossa' : actor.braking ? 'Jarruttaa' :
          actor.signalling ? 'Näyttää suuntaa oikealle' : 'Seuraa kaistaa'
        add('Auto '+(i+1),action,actor,[queuePose(actor.at+actor.speed),queuePose(actor.at+2*actor.speed)],actor.braking)
      })
      break
    case 'kallio':
      if (s.oncoming) {
        const {x,z,heading,speed,braking}=s.oncoming
        car('Kaarlenkadun vastaantulija',x,z,Math.sin(heading),-Math.cos(heading),speed,braking)
      }
      if (s.cyclist) {
        const {at,speed,committed}=s.cyclist
        const end=committed ? cyclistPathEnd : cyclistStopAt
        const action=at===cyclistPathEnd ? 'Ylitys päättynyt' : committed ? 'Ylittää ajorataa' :
          speed>0 ? 'Lähestyy ajorataa pyörätietä pitkin' : at>0 ? 'Odottaa ylitysvuoroa' : 'Odottaa pyörätiellä'
        add('Agricolankadun pyöräilijä',action,kallioRiderPose(at),
          speed>0 ? [0.5,1,1.5,2].map(t=>kallioRiderPose(Math.min(end,at+t*speed))) : [],speed===0)
      }
      for (const actor of s.pedestrians ?? []) {
        const {site,walker:person}=actor
        walker('Jalankulkija · '+site.street,x=>kallioWalkerPoint(x,site),person.x,person.speed,person.blocked,person.started,kallioWalker.endX)
      }
      if (s.walker) walker('Itäisen Papinkadun jalankulkija',kallioWalkerPoint,s.walker.x,s.walker.speed,s.walker.blocked,s.walker.started,kallioWalker.endX)
      break
    case 'cycle-turn': car(s.riderKind === 'scooter' ? 'Sähköpotkulautailija' : 'Pyöräilijä', cycleTurn.map.trackX, s.cyclistZ, 0, -1, s.cyclistSpeed, s.yielding); break
    case 'rural-tour':
      ruralTraffic(s,200).forEach((a,i)=>car('Vastaantuleva '+(i+1),a.x,a.z,Math.sin(a.heading),-Math.cos(a.heading),a.speed,false))
      break
    case 'overtaking':
      if (s.hardBrake && s.tick >= s.hardBrake.startTick && s.tick < s.hardBrake.releaseTick) {
        const {x}=overtaking.spawn
        const stoppingDistance=s.lead.speed**2/(2*s.hardBrake.deceleration)
        add('Edellä ajava auto',s.lead.speed>0 ? 'Jarruttaa voimakkaasti' : 'Pysähtynyt',{x,z:s.lead.z},
          [{x,z:s.lead.z-stoppingDistance}],true)
      } else car(s.hardBrake ? 'Edellä ajava auto' : 'Hitaampi auto',overtaking.spawn.x,s.lead.z,0,-1,s.lead.speed,s.lead.braking)
      s.oncoming.forEach((a,i)=>car('Vastaantuleva '+(i+1),-overtaking.spawn.x,a.z,0,1,a.speed,a.braking))
      break
    case 'motorway':
      s.traffic.forEach((a,i)=>car('Moottoritien auto '+(i+1),a.x,a.z,0,a.direction,a.speed,a.braking))
      break
    case 'rural-entry':
      s.traffic.forEach(a=>car(a.direction > 0 ? 'Auto lännestä' : 'Auto idästä',a.x,a.z,a.direction,0,a.speed,a.braking))
      break
    case 'shared-street': {
      const cyclist=s.sign==='E28',x=s.actorX,z=s.actorZ
      add(cyclist?'Pyöräilijä':'Jalankulkija',s.waiting?'Odottaa auton väistämistä':s.actorSpeed===0?'Paikallaan':cyclist?'Ajaa pyöräkatua':'Ylittää katua',
        {x,z},s.actorSpeed===0?[]:[cyclist?{x,z:z-2*s.actorSpeed}:{x:x-2*s.actorSpeed,z}],s.actorSpeed===0)
      break
    }
    case 'roadworks':
      car('Työmaan vastaantulija',-roadworks.map.halfWidth/2,s.oncomingZ,0,1,s.oncomingSpeed,false)
      add('Liikenteenohjaaja',s.released ? 'Antaa ajoluvan' : 'Näyttää pysäytysmerkkiä',
        {x:controllerX(s.released),z:roadworks.map.controllerZ},[])
      break
    case 'railway':
      if (s.train) add('Juna','Kulkee raidetta pitkin',{x:s.train.x,z:0},[{x:s.train.x+2*s.train.direction*s.train.speed,z:0}])
      break
    case 'bus-stop':
      add('Linja 11',s.waiting ? 'Odottaa ajokaistan vapautumista' : busCues[s.phase],{x:s.busX,z:s.busZ},
        [{x:s.busX+2*s.busSpeed*Math.sin(s.busHeading),z:s.busZ-2*s.busSpeed*Math.cos(s.busHeading)}],s.busSpeed === 0)
      break
    case 'lane-change':
      car('Viereisen kaistan auto', s.trafficX, s.trafficZ, 0, -1, s.trafficSpeed, s.trafficBraking)
      if (s.rearAmbulance) car('Ambulanssi hälytysajossa',s.rearAmbulance.x,s.rearAmbulance.z,0,-1,s.rearAmbulance.speed,s.rearAmbulance.braking)
      if (s.zipper) car('Tilaa jättävä auto', s.trafficX, s.zipper.followerZ, 0, -1, s.zipper.followerSpeed,false,s.zipper.followerSpeed < s.zipper.cruise)
      break
    case 'departure': car('Takaa tuleva', s.trafficX, s.trafficZ, 0, -1, s.trafficSpeed, s.trafficBraking); break
    case 'narrow-street':
      car('Vastaantuleva', s.oncomingX, s.oncomingZ, 0, 1, s.oncomingSpeed, s.braking)
      if (s.yieldingAtSign) actors[0].action = s.oncomingSpeed > 0 ? 'Hidastaa B4-merkin kohdalla' : 'Odottaa B4-merkin kohdalla'
      break
    case 'roundabout':
      add(s.dual ? 'Ulkokaistan auto' : 'Kiertoliittymän auto', s.braking ? 'Jarruttaa' : 'Seuraa kiertoliittymän ajolinjaa', circulatingPose(s.trafficDistance,s.scenarioId),
        [0.5,1,1.5,2].map(t => circulatingPose(s.trafficDistance + t*s.trafficSpeed,s.scenarioId)), s.braking)
      break
    case 'night-road': {
      if (s.animal) {
        const {species,x,z,startedAt} = s.animal
        const {endX} = nightRoad.scenarios[species].animal
        const waiting = startedAt === null || x === endX
        add(animalNames[species],waiting ? 'Paikallaan' : 'Ylittää tietä',{x,z},[{x:endX,z}],waiting)
        break
      }
      const {walker,oncoming} = s.meetingTraffic ?? nightRoad.traffic
      car('Vastaantuleva',oncoming.x,s.oncomingZ,0,1,oncoming.speed,false)
      add('Jalankulkija','Kävelee pientareella',{x:walker.x,z:s.walkerZ},[{x:walker.x,z:s.walkerZ+2*walker.speed}])
      break
    }
    case 'crossing':
      walker(s.runStartedAt === undefined ? 'Jalankulkija' : 'Lapsi', x => ({x, z:crossingRoad.centerZ}),
        s.walkerX, s.walkSpeed, s.waitingForCar, s.runStartedAt !== null, crossingRoad.endX)
      break
    case 'school': pupils(s.walkingTicks, s.children, p => p); break
    case 'exam-road': {
      visibleOncoming(s).forEach((a,i) => add('Vastaantuleva ' + (i+1), a.speed > 0 ? 'Seuraa vastaantulevaa kaistaa' : 'Paikallaan',
        a, [1,2].map(t => roadPose(a.at - t*a.speed, a.lateral)), a.speed === 0))
      s.walkers.forEach((w,i) => walker('Jalankulkija ' + (i+1), x => roadPose(w.at, x), w.x, w.speed, w.waitingForCar,
        s.distance >= w.at - examFile.triggers.walkStartDistance))
      const gate = roadPose(route.schoolGate)
      pupils(s.schoolTicks, examVariants[s.variant].traffic.children, p => bodyPoint(gate, p.x, p.z))
      break
    }
    case 'course': break
  }
  return actors
}
