import { freeRoad, freeStops, freeLimitSigns, freeCycleCrossing, unsignedPathEnds, cycleTableHeight, freeCrossing, freeCrossingPaint } from '../content/free-driving'
import { cyclePractice } from '../content/cycle-crossing-practice'
import { webglFrame } from './webgl-frame'
import { approachKerbs, approachPoint, approachWidth, kallioBlock, stopZone } from '../content/kallio-approach'
import { kallioSharedPaths, sharedPathWidth } from '../content/kallio-shared-paths'
import { kallioBusStops, stopSidewalkWidth } from '../content/kallio-bus-stops'
import { kallioRails } from '../content/kallio-tracks'
import { kallioRiderPose } from '../sim/kallio-cyclist'
import { stationFinish, stationFork, stationLane, stationLights, stationMap, stationPoint, stationZebras } from '../content/kamppi-station'
import { stationPhase } from '../sim/kamppi'
import { cityRoute, cityTraffic } from '../content/city-drives'
import { cityTrafficScene } from './city-traffic'
import { cityWalkerPoint, crossingOf, walkerSide } from '../sim/city-drive'
import { nearLine } from '../content/city-route'
import { cityDriveScenery } from './city-drive'
import { crossingPhase, stationSites, stationWalkerPoint, type StationPedestrian } from '../sim/kamppi-crossings'
import { approachCrossingStripes, mappedCrossingStripes, kallioRoadsideSigns, kallioWalker, kallioWalkerPoint, crossingHeading } from '../content/kallio-crossings'
import { kallioTurnBans, networkBuildings, networkSegments, plannedJunctions, plannedJunctionRadius, plannedRoadWidth, recordedKallioRoute, routePoint, type PlannedRoute } from '../content/kallio-route-drive'
import { postedSign, signFace, speedFace } from './traffic-sign'
import type { HeadPose } from '../sim/observation'
import type { LessonLanguage } from '../content/lesson-translations'
import { ambulanceBody, emergencySignalPhase } from '../sim/emergency-vehicle'
import { tramHalfLength, tramHalfWidth } from '../content/tram-road'
import { tramRoad } from '../content/road-scenarios'
import { priorityRoad } from '../content/priority-road'
import { practiceTrack, reverseTrack, threePointTrack } from '../content/course-scenarios'
import { cornerPavement, cornerInner, cornerOuter, cornerEdges, cornerFinish, cornerRuts, ruts } from '../content/corner-track'
import { seasonalPatches, type SeasonalSurface } from '../content/seasonal-crossing'
import { brakingSurfaces, isBrakingSurface, type BrakingSurface } from '../content/braking-surfaces'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { junctions, lightsAt, lineZ } from '../sim/intersection'
import { signalJunction } from './junction-lights'
import { junctionWinter, type WinterJunction } from '../content/winter-junction'
import { sharedStreet,endSign,type SharedStreetState } from '../sim/shared-street'
import { roadworks, closedLane, controllerX } from '../sim/roadworks'
import { railway, trainBody } from '../sim/railway'
import { thawOutline, thawRoad } from '../sim/gravel-thaw'
import { ruralTour, ruralRoad, ruralTraffic } from '../sim/rural-tour'
import { carriageway, motorway, motorwayEntrySign, motorwayRampSign, motorwayBoardLimit, winterMotorway, opposingRoad, rampShift } from '../content/motorway-road'
import { destinationBoard } from './destination-board'
import { aboveFocus, courseBayFraming, cycleTurnFraming, kallioFraming, leftTurnFraming, narrowStreetFraming, parkingBayFraming, roundaboutFraming, stationFraming } from './world-views'
import { signedRoadFor, overtakingRoads, ruralEntryRoad, parkingRoads, busRoad, laneChangeRoad, crossingRoad, departureRoad, junctionNetwork, schoolRoad, narrowRoad, roundaboutNetwork, twoLaneRoundabout, turnRoads } from '../content/road-scenarios'
import type { RoadGround, RoadStrip } from '../content/road-network'
import { junctionSign } from './junction-sign'
import { leftTurn } from '../sim/left-turn'
import { overtaking } from '../sim/overtaking'
import { ruralEntry } from '../sim/rural-entry'
import { busLaneSection, laneChange, laneChangeFinish, zipperTaper } from '../sim/lane-change'
import { protectedTurnLights } from '../sim/traffic-lights'
import { schoolZone, childrenAt } from '../sim/school-zone'
import { roundabout, circulatingPose } from '../sim/roundabout-road'
import { roundaboutSigns } from './roundabout-signs'
import {driverDoor,exitFrame,exitConfig} from '../sim/vehicle-exit'
import { bicycle,createCycleway } from './cycleway'
import { course, gateCones } from '../sim/practice'
import { crossings, crossingEnvironment } from '../sim/crossing'
import { nightRoad, type Species } from '../sim/night-road'
import { wildlifeModel } from './wildlife'
import { createSnowfall } from './snowfall'
import { createFogLights } from './fog-lights'
import { createLowSun, lowSunDirection } from './low-sun'
import { createMistedWindows } from './condensation'
import { createRain } from './rain'
import { createBloom, gradeFor } from './bloom'
import { createSpray, createTyreTracks, type Mover } from './road-wake'
import { createStreetLighting, streetLamps } from './street-lighting'
import { bodyPoint, driverEye, halfWheelTrack } from '../sim/vehicle'
import type { Session } from '../sim/replay'
import { createMirrors, type MirrorRendered } from './mirrors'
import { roadLabel } from './road-label'
import { freeStreetSigns } from './free-street-signs'
import { freeLandmarks } from './free-landmarks'
import { freeNeighbourhood } from './free-neighbourhood'
import { paintVertices, solidPaint } from './free-model'
import { examScenery } from './exam-road'
import { examVariants } from '../content/exam-scenarios'
import { visibleOncoming } from '../sim/exam-route'
import { examCrosswalk, roadPose, route } from '../sim/exam-road'
import { comfort, easeTurn } from '../controls/comfort'
import { createHorizon } from './horizon'
import { createGpuSweep } from './gpu-sweep'
import { personModel } from './people'
import { litWindows, setWind, swaying } from './night'
import { reflectSky } from './sky'
import { cabinFrame, carModel, bodyTypes, updateLearnerLights, type BodyType } from './vehicles'
import { setWetness, surfaceDetail, surfaceFor } from './surfaces'

type View = 'overview' | 'driver' | 'above'
const paint = new Map<number, T.MeshStandardMaterial>()
// Only opaque, uniform paints created here are interchangeable. Glass,
// textured surfaces, signs and vehicle materials keep their own shaders.
const foliagePaint = swaying(new T.MeshStandardMaterial({vertexColors:true,flatShading:true}))
const batchPaint = new Map<T.Material,T.MeshStandardMaterial>()
const windowGlass = 0x54737a
const crownColours = new Set([0x2f5340, 0x3a5f45, 0x426a4b, 0x4b7352, 0x527a57, 0x6f9450, 0x86a65d, 0x7a9c55, 0xb47c32, 0xce9742, 0xa8692a, 0x878668, 0xa3a384, 0x8f8f72])
function material(color: number) {
  if (!paint.has(color)) {
    // Road greys, pavements, grass and snow get surface texture (B-86); wet asphalt also reflects (B-87).
    const plain = new T.MeshStandardMaterial({ color, flatShading: true }), kind = surfaceFor(color)
    if (crownColours.has(color)) swaying(plain)
    // Window glass reflects the sky by day and some windows light up after dark (B-91).
    if (color === windowGlass) plain.roughness = 0.15
    if (!kind && color !== windowGlass) batchPaint.set(plain,crownColours.has(color)?foliagePaint:solidPaint)
    paint.set(color, kind ? surfaceDetail(plain, kind, color === brakingSurfaces.wet.color) :
      color === windowGlass ? litWindows(reflectSky(plain), 'cell') : plain)
  }
  return paint.get(color)!
}
const cube = new T.BoxGeometry()
function part(parent: T.Object3D, geometry: T.BufferGeometry, color: number,
  x: number, y: number, z: number, width: number, height: number, depth: number) {
  const mesh = new T.Mesh(geometry, material(color))
  mesh.position.set(x, y, z)
  mesh.scale.set(width, height, depth)
  // Paint and other flat ground layers only receive shadows; a cast shadow makes them read as raised kerbs.
  mesh.castShadow = !(height <= 0.03 && y < 0.6)
  mesh.receiveShadow = true
  parent.add(mesh)
  return mesh
}
function box(parent: T.Object3D, color: number, x: number, y: number, z: number,
  w: number, h: number, d: number) {
  return part(parent, cube, color, x, y, z, w, h, d)
}

// Every car shares one wheel shape. Lamps glow a little: Finnish law keeps dipped
// headlights on whenever a car is driven, so lit lamps are right in all conditions.
const carWheel = new T.CylinderGeometry(0.35, 0.35, 0.19, 10)
const headLamp = new T.MeshStandardMaterial({ color: 0xffe6ae, emissive: 0xffe2a0, emissiveIntensity: 0.9, flatShading: true })
// Keep the running lights dimmer than the bright brake overlay in daylight.
const tailLamp = new T.MeshStandardMaterial({ color: 0x8c2021, emissive: 0xa61612, emissiveIntensity: 0.4, flatShading: true })
/** A soft dark patch under cars and people grounds them where shadows are off or faint (B-88). */
let contactShade: T.MeshBasicMaterial | undefined
function contactShadeMaterial() {
  if (contactShade) return contactShade
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const ctx = canvas.getContext('2d')!
  const fade = ctx.createRadialGradient(32, 32, 4, 32, 32, 32)
  fade.addColorStop(0, 'rgba(0,0,0,0.62)')
  fade.addColorStop(0.55, 'rgba(0,0,0,0.38)')
  fade.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = fade
  ctx.fillRect(0, 0, 64, 64)
  contactShade = new T.MeshBasicMaterial({ map: new T.CanvasTexture(canvas), transparent: true, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
  return contactShade
}
const shadePlane = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
function groundShade(parent: T.Object3D, width: number, length: number, y = 0.025) {
  const shade = new T.Mesh(shadePlane, contactShadeMaterial())
  shade.scale.set(width, 1, length)
  shade.position.y = y
  shade.renderOrder = 1
  parent.add(shade)
  return shade
}
// Choose bodies by role or position in the traffic queue. The same replay
// must have the same sight lines regardless of which scenes loaded first.
function trafficBody(index:number) {
  return bodyTypes[(index+1)%bodyTypes.length]
}
function car(color: number, type: BodyType) {
  const group = carModel(color, type, headLamp, tailLamp)
  groundShade(group, 2.5, 5.2)
  return group
}

function ambulanceModel() {
  const group = new T.Group(), yellow = 0xffdb4c, green = 0x26765c
  const w = ambulanceBody.x*2
  box(group,0x353b3a,0,0.42,0,w-0.18,0.25,5.5)
  box(group,yellow,0,1.39,0.4,w,1.95,4.90)
  box(group,yellow,0,0.88,-2.36,w-0.12,0.86,0.98)
  box(group,0x40545a,0,1.72,-1.8,w-0.18,0.82,0.62)
  for (const side of [-1,1]) {
    box(group,0x40545a,side*ambulanceBody.x,1.89,-1.28,0.035,0.63,0.94)
    box(group,green,side*ambulanceBody.x,1.26,0.45,0.04,0.23,4.65)
    roadLabel(group,'ENSIHOITO',side*(ambulanceBody.x+0.026),1.96,0.94,1.8,0.43).rotation.y = side*Math.PI/2
    for (const z of [-0.45,0.65,1.75]) box(group,green,side*ambulanceBody.x,1.48,z,0.04,0.22,0.55)
    for (const z of [-1.88,1.82]) {
      const wheel = new T.CylinderGeometry(0.39,0.39,0.17,10)
      part(group,wheel,0x242c2e,side*(ambulanceBody.x-0.08),0.39,z,1,1,1).rotation.z = Math.PI/2
    }
    box(group,0xfff0be,side*0.71,0.9,-2.86,0.40,0.22,0.04)
    box(group,0xb13c32,side*0.82,0.88,2.86,0.22,0.33,0.04)
  }
  const lamps = [-1,1].map(side => {
    const light = box(group,0x116cdd,side*0.64,2.50,-1.4,0.58,0.23,0.46)
    light.material = new T.MeshStandardMaterial({color:0x176cdd,emissive:0x248bff})
    return light.material
  })
  return {group, flash(tick: number) {
    const active = emergencySignalPhase(tick)
    lamps.forEach((lamp,index) => { lamp.emissiveIntensity = index === active ? 2.4 : 0.02 })
  }}
}

function parkedExitModels() {
  const group=new T.Group(), door=new T.Group(), {bike,legs}=bicycle()
  // Hinge at the front of the driver's door. Positive local z points behind the car.
  door.position.set(driverDoor.x,0,driverDoor.z)
  door.rotation.y=-driverDoor.angle
  box(door,0xdf9a36,0,.68,driverDoor.length/2,.07,.48,driverDoor.length)
  box(door,0x456372,0,1.08,driverDoor.length/2,.045,.36,1.08)
  const {person}=pedestrian()
  person.position.set(-1.65,0,-.4)
  group.add(bike,door,person)
  return {group,update(z:number,opened:boolean,left:boolean) {
    door.visible=opened && !left
    person.visible=left
    bike.visible=z> -24
    bike.position.set(exitConfig.cyclist.lateral,0,z)
    for(const {leg,side} of legs) leg.rotation.x=side*Math.sin(z*2.5)*.36
  }}
}

function cityBus() {
  const group = new T.Group()
  box(group,0x126e75,0,1.58,0,2.50,2.50,12)
  box(group,0xe4e9dc,0,2.94,0,2.45,0.27,11.95)
  box(group,0x274551,0,2.03,-5.99,2.28,1.25,0.05)
  box(group,0x274551,0,2.12,5.99,2.19,1.08,0.05)
  roadLabel(group,'11',0,2.38,6.03,0.80,0.40)
  const indicators = [-1,1].map(side => {
    for (let z=-4.8; z<5.7; z+=1.72) box(group,0x314d57,side*1.25,2.13,z,0.03,1.11,1.55)
    for (const z of [-3.65,3.55]) {
      const wheel = new T.CylinderGeometry(0.50,0.50,0.25,12)
      part(group,wheel,0x242c2e,side*1.15,0.5,z,1,1,1).rotation.z = Math.PI/2
    }
    const lamps = new T.Group()
    group.add(lamps)
    for (const end of [-1,1]) {
      box(group,end === 1 ? 0xb83c36 : 0xe9e9cf,side*0.94,0.84,end*6,0.38,0.22,0.04)
      box(lamps,0xffac20,side*1.02,1.14,end*6.02,0.30,0.25,0.05)
      box(lamps,0xffac20,side*1.27,1.1,end*4.8,0.04,0.18,0.30)
    }
    return lamps
  })
  return {group,indicators}
}

function tramScene() {
  const group = new T.Group(), vehicle = new T.Group()
  group.add(vehicle)
  const {start, end, stopX, z, kerbZ} = tramRoad
  for (const offset of [-0.5, 0.5]) {
    box(group,0x353c3b,(start+end)/2,0.023,z+offset,end-start,0.026,0.15)
    box(group,0xb7bfba,(start+end)/2,0.04,z+offset,end-start,0.014,0.07)
  }
  box(group,0x394040,(start+end)/2,5.25,z,end-start,0.032,0.032)
  for (let x = start+10; x < end; x+=26) {
    box(group,0x62706d,x,2.77,kerbZ+1.6,0.12,5.54,0.12)
    box(group,0x62706d,x,5.42,(kerbZ+1.6+z)/2,0.08,0.1,kerbZ+1.6-z+0.2)
  }
  const platformEdge = z + tramHalfWidth + 0.12
  box(group,0xb5b5a8,stopX,0.14,platformEdge+1.05,21,0.28,2.1)
  box(group,0xf0dda0,stopX,0.29,platformEdge+0.18,20.8,0.016,0.15)
  box(group,0x45625c,stopX,2.7,kerbZ+1.1,5,0.15,1.8)
  for (const offset of [-2,2]) box(group,0x667772,stopX+offset,1.45,kerbZ+1.8,0.1,2.6,0.1)
  const stop = postedSign(signFace('E7',1,0.55))
  stop.position.set(stopX+7.5,0.28,kerbZ+0.4)
  stop.rotation.y = -Math.PI/2
  group.add(stop)
  const cream = 0xffe6a3, green = 0x22614d, glass = 0x283e45
  for (const center of [-4.6,4.6]) {
    box(vehicle,green,center,1.52,0,8.8,2.62,2*tramHalfWidth)
    box(vehicle,cream,center,2.36,0,8.8,1.14,2*tramHalfWidth+0.01)
    for (const side of [-1,1]) for (const offset of [-3.35,-1.7,0,1.7,3.35])
      box(vehicle,glass,center+offset,2.34,side*tramHalfWidth,1.35,0.94,0.035)
    box(vehicle,0x65706b,center,2.9,0,8.7,0.24,2.2)
  }
  box(vehicle,0x404a46,0,1.68,0,0.55,2.36,2.16)
  for (const side of [-1,1]) {
    box(vehicle,glass,side*tramHalfLength,2.28,0,0.04,1.16,1.98)
    for (const offset of [-0.78,0.78]) box(vehicle,side>0?0xffefaf:0xc74738,side*tramHalfLength,0.85,offset,0.05,0.21,0.32)
  }
  for (const [x,y,angle] of [[-1.6,3.6,0.57],[-1.6,4.67,-0.57]]) {
    box(vehicle,0x3f4544,x,y,0,2.06,0.08,0.1).rotation.z = angle
  }
  box(vehicle,0x3f4544,-2.46,5.21,0,0.16,0.08,1.1)
  const doors = [-4.6,4.6].flatMap(center => {
    box(vehicle,0x292f30,center,1.36,tramHalfWidth+0.025,1.18,2.12,0.05)
    return [-1,1].map(side => {
      const door = new T.Group()
      vehicle.add(door)
      box(door,cream,0,1.36,0,0.57,2.10,0.05)
      box(door,glass,0,1.76,0.035,0.39,0.91,0.035)
      door.position.z = tramHalfWidth+0.075
      return {door,center,side}
    })
  })
  return {group, position(x: number, open: boolean) {
    vehicle.visible = x < end + tramHalfLength
    vehicle.position.set(x,0,z)
    for (const {door,center,side} of doors) door.position.x = center + side*(open ? 0.85 : 0.29)
  }}
}

function busStopScene() {
  const ground = makeWorld(busRoad,busRoad.bay.width)
  const stop = postedSign(signFace('E6',1.0,0.55))
  stop.position.set(busRoad.outerEdge+0.45,0,-5.5)
  ground.add(stop)
  const x = busRoad.outerEdge+1.1
  box(ground,0x526c6a,x,2.65,3,1.85,0.17,4.7)
  for (const z of [1,5]) box(ground,0x526c6a,x+0.72,1.32,z,0.12,2.64,0.12)
  box(ground,0xa5764f,x+0.2,0.51,3,0.60,0.16,3.1)
  for (const z of [1.8,4.2]) box(ground,0x596561,x+0.2,0.26,z,0.35,0.52,0.12)
  drawSpeedSigns(ground,[{x:busRoad.outerEdge+0.5,z:34,limit:busRoad.lane.street.limit}])
  const bus = cityBus()
  ground.add(bus.group)
  return {ground,bus}
}

const roofShape = new T.Shape()
roofShape.moveTo(-0.5, 0)
roofShape.lineTo(0, 1)
roofShape.lineTo(0.5, 0)
roofShape.closePath()
const roof = new T.ExtrudeGeometry(roofShape, { depth: 1, bevelEnabled: false })
roof.translate(0, 0, -0.5)

function house(world: T.Group, x: number, z: number, color: number, angle: number, snow = false) {
  const home = new T.Group()
  home.position.set(x, 0, z)
  home.rotation.y = angle
  world.add(home)
  box(home, 0xc3b9a2, 0, 0.22, 0, 7.8, 0.45, 10.1)
  box(home, color, 0, 2.1, 0, 7.6, 3.5, 10)
  part(home, roof, snow ? 0xdfebe9 : 0x545851, 0, 3.85, 0, 8.6, 2.6, 10.9)
  box(home, 0x845d4e, 1.6, 5.42, 2.8, 0.75, 2.2, 0.85)
  for (const side of [-1, 1]) {
    for (const wz of [-3.1, 0.2, 3.15]) {
      box(home, 0xffedce, side * 3.82, 2.2, wz, 0.12, 1.65, 1.65)
      box(home, 0x54737a, side * 3.90, 2.2, wz, 0.055, 1.37, 1.38)
      box(home, 0xffedce, side * 3.94, 2.2, wz, 0.04, 1.4, 0.08)
    }
    box(home, 0xebddc0, side * 2.2, 2.2, 5.02, 1.45, 1.55, 0.1)
    box(home, 0x54737a, side * 2.2, 2.2, 5.1, 1.22, 1.32, 0.06)
  }
  box(home, 0x58685d, 0, 1.4, 5.04, 1.05, 2.2, 0.12)
}

// Finnish trees (B-93): birches with white trunks and a crown of several lobes, and spruces
// with five tiers on a dark trunk. Shapes vary a little with the position; crowns sway.
const trunkShape = new T.CylinderGeometry(0.11, 0.17, 1, 6)
const lobe = new T.IcosahedronGeometry(1, 1)
const tier = new T.ConeGeometry(1, 1, 8)
function tree(world: T.Group, x: number, z: number, size: number, pine: boolean, season?: SeasonalSurface) {
  const seed = Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1
  if (pine) {
    part(world, trunkShape, 0x5b4a3a, x, 1.6 * size, z, 1.2, 3.2 * size, 1.2)
    for (let i = 0; i < 5; i++) {
      const width = (1.95 - i * 0.36) * size * (0.92 + seed * 0.16)
      part(world, tier, [0x2f5340, 0x3a5f45, 0x426a4b, 0x4b7352, 0x527a57][i],
        x, (2.2 + i * 1.25) * size, z, width, 2.7 * size, width).rotation.y = seed * 6 + i
    }
    return
  }
  part(world, trunkShape, 0xe7dfc5, x, 2.2 * size, z, 1, 4.4 * size, 1)
  const greens = season === 'leaves' ? [0xb47c32, 0xce9742, 0xa8692a] : season === 'slush' ? [0x878668, 0xa3a384, 0x8f8f72] : [0x6f9450, 0x86a65d, 0x7a9c55]
  const lobes = [[0, 4.6, 0, 1.75], [0.85, 5.3, 0.35, 1.25], [-0.75, 5.05, -0.4, 1.3], [0.15, 6.0, -0.2, 1.05]]
  lobes.forEach(([dx, y, dz, r], i) => {
    const turn = seed * Math.PI * 2
    const ox = dx * Math.cos(turn) - dz * Math.sin(turn), oz = dx * Math.sin(turn) + dz * Math.cos(turn)
    part(world, lobe, greens[i % greens.length], x + ox * size, y * size, z + oz * size, r * size, r * 1.15 * size, r * size)
  })
}

function drawRoad(world: T.Group, network: RoadGround, surface: BrakingSurface = 'dry') {
  const snow = surface === 'snow'
  const asphalt = brakingSurfaces[surface].color
  function draw(strip: RoadStrip, color: number, y: number, height: number) {
    box(world, color, strip.x, y, strip.z, strip.width, height, strip.length).rotation.y = -strip.heading
  }
  for (const strip of network.surfaces) draw(strip, asphalt, -0.05, 0.1)
  for (const walk of network.pavements) draw(walk, snow ? 0xf1f3eb : 0xbeb9a6, 0.045, 0.13)
  if (!snow) for (const mark of network.markings) draw(mark, 0xeee9cd, 0.022, 0.018)
  if (!snow) for (const strip of network.surfaces) carriagewayDetail(world, strip)
  else for (const strip of network.surfaces) wornTracks(world, strip)
}

// Earlier traffic has packed greyer wheel paths into a snowy road, two per lane (B-87).
function wornTracks(world: T.Group, strip: Pick<RoadStrip, 'x' | 'z' | 'width' | 'length' | 'heading'>) {
  const lanes = Math.max(1, Math.round(strip.width / 3.5))
  const c = Math.cos(strip.heading), s = Math.sin(strip.heading)
  for (let lane = 0; lane < lanes; lane++) {
    const centre = (lane + 0.5) * strip.width / lanes - strip.width / 2
    for (const wheel of [-0.82, 0.82]) {
      const u = centre + wheel
      box(world, 0xb1bec1, strip.x + u * c, 0.003, strip.z + u * s, 0.42, 0.004, strip.length).rotation.y = -strip.heading
      box(world, 0xc1cccd, strip.x + u * c, 0.002, strip.z + u * s, 0.8, 0.003, strip.length).rotation.y = -strip.heading
    }
  }
}

// Manhole covers in the lanes and gully gratings by the kerbs (B-95). Flat, shadowless and
// batched with the road, so they cost two draw calls per world at most.
const coverShape = new T.CylinderGeometry(0.32, 0.32, 1, 14)
function carriagewayDetail(world: T.Group, strip: RoadStrip) {
  if (strip.width < 5 || strip.length < 20) return
  const c = Math.cos(strip.heading), s = Math.sin(strip.heading)
  const at = (u: number, v: number) => [strip.x + u * c - v * s, strip.z + u * s + v * c]
  for (let v = -strip.length / 2 + 6, i = 0; v < strip.length / 2 - 6; v += 19, i++) {
    const side = i % 2 ? 1 : -1
    const [gx, gz] = at(side * (strip.width / 2 - 0.3), v)
    box(world, 0x262a2b, gx, 0.004, gz, 0.42, 0.012, 0.62).rotation.y = -strip.heading
    if (i % 2 === 0) {
      const [mx, mz] = at(side * strip.width * 0.18, v + 7)
      part(world, coverShape, 0x2e3133, mx, 0.004, mz, 1, 0.012, 1)
    }
  }
}

function drawSeasonalPatch(world:T.Group, season:SeasonalSurface) {
  const {startZ,endZ} = seasonalPatches[season]
  const right = crossingRoad.open.right
  const length = startZ - endZ
  let seed = 85
  function random() {
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0
    return seed / 2**32
  }
  if (season === 'leaves') {
    // Use one reusable faceted leaf shape. The static scene batches these meshes by colour.
    const leaf = new T.SphereGeometry(1,5,2)
    const shades = [0xab792e,0x95602e,0xcba04a,0x79502d]
    for (let i=0; i<650; i++) {
      const x = .14 + random()*(right-.28), z = endZ+.13+random()*(length-.26)
      const size = .07 + random()*.06
      part(world,leaf,shades[i%shades.length],x,.032,z,size,.017,size*.68).rotation.y = random()*Math.PI
    }
    return
  }
  // Dirty meltwater between the slush ridges leaves darker wheel tracks.
  const ridge = new T.SphereGeometry(1,8,3)
  const laneCentre = crossings.spawn.x
  const trackHalfWidth = .21
  const strips = [[.08,laneCentre-halfWheelTrack-trackHalfWidth],
    [laneCentre-halfWheelTrack+trackHalfWidth,laneCentre+halfWheelTrack-trackHalfWidth],
    [laneCentre+halfWheelTrack+trackHalfWidth,right-.08]]
  for (const [left,edge] of strips) {
    for (let i=0; i<40; i++) {
      const z = endZ+1.1 + (length-2.2)*i/39
      const x = (left+edge)/2 + (random()-.5)*.12
      const width = (edge-left)*(.40+.12*random())
      part(world,ridge,i%3 ? 0x9ca9a8 : 0xaebbb8,x,.015,z,width,.018+random()*.012,.6+random()*.5)
    }
  }
}

function addSnowbank(world: T.Group, bank: WinterJunction['bank']) {
  // The middle ring matches the sight-test footprint at the cockpit eye height.
  const rings = [[0, 0.9, 0.8], [1.38, 0, 0], [bank.height, -bank.width * 0.31, -bank.length * 0.08]]
  const positions: number[] = []
  const vertices = rings.map(([y,w,d]) => [[-1,-1],[-1,1],[1,1],[1,-1]].map(([i,j]) =>
    [bank.x + i * (bank.width/2+w), y, bank.z + j * (bank.length/2+d)]))
  for (let h=1; h<vertices.length; h++) {
    for (let i=0; i<4; i++) {
      const j = (i+1)%4, lower = vertices[h-1], upper = vertices[h]
      positions.push(...lower[i], ...lower[j], ...upper[j], ...lower[i], ...upper[j], ...upper[i])
    }
  }
  const top = vertices[2]
  positions.push(...top[0], ...top[1], ...top[2], ...top[0], ...top[2], ...top[3])
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.computeVertexNormals()
  const bankMesh = new T.Mesh(geometry,new T.MeshStandardMaterial({color:0xf2f5f4, side:T.DoubleSide}))
  bankMesh.castShadow = bankMesh.receiveShadow = true
  world.add(bankMesh)
}

function makeWorld(network: RoadGround, extraLaneWidth = 0, surface: BrakingSurface = 'dry', bank?: WinterJunction['bank'], season?: SeasonalSurface) {
  const winter = surface === 'snow'
  const world = new T.Group()
  box(world, winter ? 0xe7eeed : season ? 0x90885d : 0x92a775, 0, -0.34, 0, 360, 0.5, 360)
  drawRoad(world, network, surface)
  if (season) drawSeasonalPatch(world,season)
  if (bank) addSnowbank(world, bank)
  const vergeWidth = (z: number) => network === departureRoad && Math.abs(z-departureRoad.bay.z) <= departureRoad.bay.length/2+4
    ? departureRoad.bay.width : extraLaneWidth
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const distance = 15 + i * 16
      const colors = [0xc28065, 0xe6cc99, 0x9caeaa, 0xb0957f]
      house(world, sx * (15 + (i % 2) * 2), sz * distance, colors[(i + (sx > 0 ? 1 : 0)) % 4], sx * Math.PI / 2, winter)
      if (i > 0) house(world, sx * distance, sz * 16, colors[(i + 2) % 4], sz > 0 ? Math.PI : 0, winter)
      const vergeShift = sx === 1 && sz === 1 ? vergeWidth(distance) : 0
      tree(world, sx * (9 + i % 2) + vergeShift, sz * (distance + 6), 0.9 + (i % 3) * 0.14, winter || i % 3 === 1, season)
      tree(world, sx * (distance + 4), sz * 9.5, 0.88, winter || i % 2 === 0, season)
      tree(world, sx * (26 + i * 3), sz * distance, 1.25, true)
      box(world, winter ? 0xc3d0c3 : 0x6a885e, sx * 8.1 + vergeShift, 0.65, sz * (distance + 0.5), 1.2, 1.35, 7)
    }
  }
  for (const {side,x,z} of streetLamps) {
    const offset = side === 1 ? vergeWidth(z) : 0
    box(world, 0x889898, side * 6.6 + offset, 3.45, z, 0.16, 6.9, 0.16)
    box(world, 0x889898, side * 5.5 + offset, 6.85, z, 2.3, 0.13, 0.14)
    box(world, 0x425057, x + offset, 6.78, z, 0.75, 0.16, 0.34)
  }
  return batchWorld(world)
}

function worksiteBarriers(scenery:T.Group, strip:typeof closedLane) {
  const bed=new T.Group()
  bed.position.set(strip.x,0,strip.z)
  bed.rotation.y=-strip.heading
  scenery.add(bed)
  box(bed,0x7d6853,0,0.036,0,strip.width,0.015,strip.length)
  box(bed,0x483e35,0,0.047,0,1.2,0.015,strip.length-3)
  for (const side of [-1,1]) {
    const z=side*(strip.length/2-0.15)
    const count=Math.ceil(strip.width/0.5), panel=strip.width/count
    for (let i=0;i<count;i++) box(bed,i%2 ? 0xf0d237 : 0xc64230,panel*(i+0.5)-strip.width/2,0.83,z,panel,0.36,0.2)
    for (const x of [0.2-strip.width/2,strip.width/2-0.2]) {
      box(bed,0x695f53,x,0.44,z,0.12,0.88,0.12)
      box(bed,0x484742,x,0.10,z,0.38,0.20,0.30)
    }
  }
}

function sharedStreetScenery(sign:SharedStreetState['sign']) {
  const scenery=new T.Group(),{map}=sharedStreet
  const {halfWidth,entryZ,exitZ,gateHalfWidth,yardEndZ}=map
  box(scenery,0x93a678,0,-.25,0,320,.4,320)
  const strip=(color:number,x:number,south:number,north:number,width:number,y=.015)=>{
    box(scenery,color,x,y,(south+north)/2,width,.04,south-north)
  }
  strip(0x56595a,0,125,entryZ,halfWidth*2)
  strip(sign==='E28'?0xa36653:0xb8a899,0,entryZ,exitZ,halfWidth*2)
  if(sign==='E26'){
    strip(0xb8a899,-19,exitZ+halfWidth,exitZ-halfWidth,38,.016)
    strip(0xa6a49b,0,exitZ,yardEndZ,gateHalfWidth*2)
    for(const side of [-1,1]) {
      box(scenery,0x5c736b,side*(gateHalfWidth+.18),.78,exitZ,.3,1.56,.36)
      box(scenery,0x8c9283,side*(gateHalfWidth+.18),.55,exitZ-4.1,.22,1.1,7.8)
    }
    house(scenery,0,yardEndZ-6,0xc28b72,0)
  } else strip(0x56595a,0,exitZ,-125,halfWidth*2)
  if(sign==='E28'){
    for(const side of [-1,1]){
      strip(0xc0b6a8,side*(halfWidth+1),105,-105,2,.075)
      for(const z of [4,-2,-8]) box(scenery,0x565e58,side*(halfWidth+.15),.47,z,.2,.86,.2)
    }
  }else{
    for(const z of [entryZ-4,9,-8]) {
      box(scenery,0x766c56,-halfWidth-1,.38,z,.58,.16,2)
      for(const offset of [-.7,.7]) box(scenery,0x474b45,-halfWidth-1,.18,z+offset,.32,.35,.15)
    }
  }
  for(const side of [-1,1]) for(const z of [-58,-34,-10,17,43,69]){
    if(sign==='E26' && side<0 && z===-34) continue
    house(scenery,side*16,z,side>0?0xc29d80:0xb2b593,side*Math.PI/2)
    tree(scenery,side*9,z+8,.8,side<0)
  }
  const ground=batchWorld(scenery)
  for(const [code,z] of [[sign,entryZ],[endSign[sign],exitZ]] as const){
    const board=postedSign(signFace(code,1.12,.8))
    board.position.set(halfWidth+.42,0,z)
    ground.add(board)
  }
  drawSpeedSigns(ground,[{x:halfWidth+.42,z:entryZ+10,limit:map.approachLimit}])
  if(sign!=='E26') drawSpeedSigns(ground,[{x:halfWidth+.42,z:exitZ-3,limit:map.approachLimit}])
  const walker=pedestrian(),rider=bicycle()
  if(sign==='E28') ground.add(rider.bike)
  else ground.add(walker.person)
  return {ground,update(s:SharedStreetState){
    if(sign==='E28'){
      rider.bike.position.set(s.actorX,.06,s.actorZ)
      for(const {leg,side} of rider.legs) leg.rotation.x=side*Math.sin(s.actorZ*2.5)*.36
    }else{
      walker.person.position.set(s.actorX,.04,s.actorZ)
      for(const {hip,shoulder,side} of walker.limbs){
        const stride=s.actorSpeed>0 ? Math.sin(s.actorX*5.8) : 0
        hip.rotation.x=side*stride*.38
        shoulder.rotation.x=-side*stride*.34
      }
    }
  }}
}

function roadworksScenery() {
  const scenery = new T.Group()
  const {map} = roadworks, {halfWidth,nearZ,farZ} = map
  box(scenery,0x93a678,0,-0.27,0,320,0.42,320)
  box(scenery,0xafa99a,0,-0.06,0,halfWidth*2+3.4,0.11,300)
  box(scenery,0x535553,0,0,0,halfWidth*2,0.06,300)
  for (let z=-145;z<=145;z+=9) {
    if (z > map.controllerZ+5 || z < map.restoreZ) box(scenery,0xe9e5d4,0,0.036,z,0.13,0.012,3)
  }
  for (const side of [-1,1]) for (let z=-124;z<137;z+=30) {
    house(scenery,side*21,z,side > 0 ? 0xc48169 : 0xb5b18a,side*Math.PI/2)
    tree(scenery,side*13,z+11,1.05,true)
  }
  worksiteBarriers(scenery,closedLane)
  const cone = new T.ConeGeometry(0.20,0.75,8)
  for (let z=nearZ-2;z>farZ+1;z-=4) {
    box(scenery,0x504840,0.23,0.095,z,0.44,0.12,0.44)
    part(scenery,cone,0xe47529,0.23,0.47,z,1,1,1)
    box(scenery,0xffedb5,0.23,0.48,z,0.21,0.09,0.21)
  }
  const ground = batchWorld(scenery)
  const warning = postedSign(signFace('A11',0.98,0.86))
  warning.position.set(halfWidth+0.6,0,map.warningZ)
  ground.add(warning)
  drawSpeedSigns(ground,[{x:halfWidth+0.6,z:map.limitZ,limit:map.workLimit},{x:halfWidth+0.6,z:map.restoreZ,limit:map.limit}])

  const {person,limbs} = pedestrian(0xf9af27,0xe38830)
  person.rotation.y = 0
  box(person,0xeeefcb,0,1.11,0,0.365,0.08,0.252)
  box(person,0xf8d943,0,1.74,0,0.28,0.12,0.27)
  const arm = limbs[0].shoulder, wave = limbs[1].shoulder
  // The sign remains upright while the controller presents it. Its face turns away on release.
  const paddle = new T.Group()
  box(paddle,0x625e50,0,0.17,0,0.045,0.4,0.045)
  const disk = signFace('C1',0.50)
  disk.position.set(0,0.54,0.03)
  paddle.add(disk)
  ground.add(person,paddle)
  return {ground,update(released:boolean,tick:number) {
    const x = controllerX(released)
    person.position.set(x,0.05,map.controllerZ)
    arm.rotation.z = released ? -0.26 : -1.35
    wave.rotation.x = released ? -1.65-0.55*Math.cos(tick*0.095) : 0
    paddle.position.set(x-(released ? 0.33 : 0.69),released ? 0.92 : 1.28,map.controllerZ+0.10)
    paddle.rotation.set(released ? 0.8 : 0,released ? Math.PI/2 : 0,0)
  }}
}

function railwayScenery() {
  const scenery = new T.Group(), {halfWidth,warningZ,crossbuckZ,deckHalfWidth} = railway.map
  box(scenery,0x899962,0,-0.23,65,620,0.4,650)
  box(scenery,0x968875,0,-0.055,65,halfWidth*2+2,0.11,480)
  box(scenery,0x505456,0,0.005,65,halfWidth*2,0.05,480)
  for (let z=-164; z<300; z+=12) {
    if (Math.abs(z) > 5) box(scenery,0xeee9d5,0,0.037,z,0.12,0.012,3)
  }
  for (const side of [-1,1]) {
    const x = side*(halfWidth+141)
    box(scenery,0x716e67,x,0.02,0,282,0.12,4.4)
    for (let at=halfWidth+0.45; at<282; at+=1.1) box(scenery,0x65594e,side*at,0.10,0,0.28,0.12,2.7)
    for (let z=-142; z<295; z+=18) {
      if (Math.abs(z) < 33) continue
      tree(scenery,side*(15+4*Math.cos(z)),z,1.3,true)
      tree(scenery,side*(28+7*Math.sin(z)),z+5,1.6,false)
    }
    house(scenery,side*45,side*62,0xa45b45,side*0.4)
    for (const lateral of [-1,1]) {
      box(scenery,0xefecdc,lateral*(halfWidth+0.45),0.52,side*36,0.13,1.04,0.14)
    }
  }
  box(scenery,0x615e59,0,0.065,0,2*halfWidth+0.2,0.13,2*deckHalfWidth)
  for (const z of [-0.762,0.762]) box(scenery,0xb7b9b5,0,0.155,z,570,0.055,0.09)
  const ground = batchWorld(scenery)
  for (const side of [-1,1]) {
    for (const [id,z,w,h] of [['A29.1',crossbuckZ,1.35,0.86],['A26',warningZ,1.05,0.92]] as const) {
      const sign = postedSign(signFace(id,w,h))
      sign.position.set(side*(halfWidth+1),0,side*z)
      sign.rotation.y = side > 0 ? 0 : Math.PI
      ground.add(sign)
    }
  }

  const model = new T.Group(), width = 2*trainBody.x
  const length = trainBody.y-0.4
  for (const center of [-trainBody.y/2-0.2,trainBody.y/2+0.2]) {
    box(model,0x3c4748,center,0.79,0,length,0.45,width-0.36)
    box(model,0xe5e8e2,center,2.32,0,length,2.64,width)
    box(model,0x37804b,center,1.51,0,length+0.015,0.65,width+0.025)
    box(model,0x596562,center,3.72,0,length-0.42,0.22,width-0.14)
    for (const side of [-1,1]) {
      for (let i=-4; i<=4; i++) box(model,0x284c5b,center+i*2.15,2.69,side*(width/2+0.01),1.68,0.82,0.035)
      for (const dx of [-8,-6.8,6.8,8]) {
        const wheel = new T.CylinderGeometry(0.47,0.47,0.25,12)
        part(model,wheel,0x323839,center+dx,0.60,side*0.77,1,1,1).rotation.x = Math.PI/2
      }
    }
  }
  for (const side of [-1,1]) {
    box(model,0x284c5b,side*trainBody.y,2.64,0,0.055,0.93,width-0.34)
    for (const lamp of [-1,1]) box(model,side > 0 ? 0xffefb4 : 0xcc5648,
      side*(trainBody.y+0.03),1.69,lamp*1.03,0.07,0.20,0.24)
  }
  const train = batchWorld(model)
  ground.add(train)
  return {ground,train}
}

function ruralGround() {
  const ground = new T.Group()
  const width = nightRoad.map.halfWidth * 2
  box(ground,0x35402f,0,-0.21,0,700,0.3,800)
  box(ground,0x7d786b,0,-0.06,0,width+2.4,0.09,720)
  box(ground,0x44494a,0,-0.025,0,width,0.05,720)
  for (let z = -348; z <= 348; z += 12) {
    box(ground,0xcac9be,0,0.009,z,0.1,0.015,3)
    for (const side of [-1,1]) {
      const offset = Math.abs(z/12 + side)%7
      tree(ground,side*(7+offset),z+side*2,0.9+offset*0.1,true)
      tree(ground,side*(18+offset),z-4,1.3,true)
    }
  }
  for (const side of [-1,1]) box(ground,0xcac9be,side*(width/2-0.1),0.009,0,0.1,0.015,720)
  const group = new T.Group()
  const scenery = batchWorld(ground)
  drawSpeedSigns(scenery,[{...nightRoad.map.sign,limit:nightRoad.map.limit}])
  const walker = pedestrian(0x45454a,0x45454a)
  walker.person.rotation.y = Math.PI
  scenery.add(walker.person)
  const oncomingLights = new T.Group()
  const lamps = new T.Group()
  const lens = new T.BoxGeometry(0.42,0.18,0.05)
  const glow = new T.MeshBasicMaterial({color:0xfff5dc,fog:false})
  const halo = document.createElement('canvas')
  halo.width = halo.height = 32
  const ctx = halo.getContext('2d')!
  const falloff = ctx.createRadialGradient(16,16,0,16,16,16)
  falloff.addColorStop(0,'rgba(255,249,217,1)')
  falloff.addColorStop(0.18,'rgba(255,244,204,0.8)')
  falloff.addColorStop(1,'rgba(255,238,189,0)')
  ctx.fillStyle = falloff
  ctx.fillRect(0,0,32,32)
  const haloShape = new T.PlaneGeometry(1.7,1.7)
  const haloMaterial = new T.MeshBasicMaterial({map:new T.CanvasTexture(halo),transparent:true,
    fog:false,depthWrite:false,blending:T.AdditiveBlending})
  for (const side of [-1,1]) {
    const bulb = new T.Mesh(lens,glow)
    bulb.position.set(side*0.62,0.76,2.24)
    const haloMesh = new T.Mesh(haloShape,haloMaterial)
    haloMesh.position.copy(bulb.position)
    haloMesh.position.z += 0.04
    lamps.add(bulb,haloMesh)
  }
  const beam = new T.SpotLight(0xffedd2,620,48,0.34,0.7)
  beam.position.set(0,0.73,2.24)
  beam.target.position.set(0,-0.5,26)
  // Compile only the meshes. The scene already supplies the spotlight.
  oncomingLights.add(lamps,beam,beam.target)
  group.add(scenery,oncomingLights)
  const wildlife = new Map<Species,ReturnType<typeof wildlifeModel>>()
  return {group,scenery,walker,oncomingLights,lamps,wildlife}
}

function turnPaint(road: typeof turnRoads[keyof typeof turnRoads]) {
  const group = new T.Group()
  const {solid,arrow} = road
  const white = 0xf6f3e5
  box(group,white,solid.x,0.022,solid.z,solid.width,0.018,solid.length)
  const outline = new T.Shape(arrow.map(p => new T.Vector2(p.x,-p.z)))
  const marking = new T.Mesh(new T.ShapeGeometry(outline),material(white))
  marking.rotation.x = -Math.PI/2
  marking.position.y = 0.031
  marking.receiveShadow = true
  group.add(marking)
  return group
}

function addRuralRoadside(scenery:T.Group,halfWidth:number,clearRight?:{fromX:number,toX:number}) {
  for (const side of [-1,1]) {
    for (let x=-445,i=0; x<=445; x+=19,i++) {
      if (side > 0 && Math.abs(x)<16) continue
      tree(scenery,x,side*(36+i%5*7),0.9+(i%3)*0.18,i%4!==0)
      if (i%6===0) house(scenery,x+3,side*76,0xd1a87c,(i%3)*0.6)
    }
    for (let x=-325; x<=325; x+=50) {
      if (Math.abs(x)<12 || (side>0 && clearRight && x>=clearRight.fromX && x<=clearRight.toX)) continue
      box(scenery,0xe5e2cd,x,0.47,side*(halfWidth+1.4),0.12,0.94,0.11)
      box(scenery,0x353c3a,x,0.69,side*(halfWidth+1.4),0.125,0.18,0.12)
    }
  }
}

function motorwayGround() {
  const scenery = new T.Group(), {map} = motorway, w = map.laneWidth
  const length = map.southZ-map.northZ, mid = (map.southZ+map.northZ)/2
  const summerVerge = new T.Group(), winterVerge = new T.Group()
  box(summerVerge,0x93a269,0,-0.3,mid,500,0.5,length+180)
  box(winterVerge,0xd1e0e5,0,-0.3,mid,500,0.5,length+180)
  function stripe(x:number,z:number,endX:number,endZ:number) {
    box(scenery,0xf5f2df,(x+endX)/2,0.017,(z+endZ)/2,0.15,0.018,Math.hypot(endX-x,endZ-z)).rotation.y=-Math.atan2(endX-x,z-endZ)
  }
  for (const b of [...carriageway,opposingRoad]) {
    const shape = new T.Shape([new T.Vector2(b.leftS,-b.south),new T.Vector2(b.rightS,-b.south),
      new T.Vector2(b.rightN,-b.north),new T.Vector2(b.leftN,-b.north)])
    const pavement = new T.Mesh(new T.ShapeGeometry(shape),material(0x454947))
    pavement.rotation.x=-Math.PI/2
    pavement.receiveShadow=true
    scenery.add(pavement)
  }
  stripe(-w,map.southZ,-w,map.northZ)
  stripe(w,map.entryEndZ,w,map.exitStartZ)
  stripe(w,map.splitZ,w,map.northZ)
  stripe(opposingRoad.leftS,map.southZ,opposingRoad.leftN,map.northZ)
  stripe(opposingRoad.rightS,map.southZ,opposingRoad.rightN,map.northZ)
  for(const b of carriageway.slice(1)) {
    stripe(b.rightS,b.south,b.rightN,b.north)
    if(b.south===map.splitZ) stripe(b.leftS,b.south,b.leftN,b.north)
  }
  const divider=-w-map.medianWidth/2
  box(scenery,0x9ca5a5,divider,0.65,mid,0.22,0.28,length)
  for(let z=map.northZ+8;z<map.southZ;z+=12) {
    stripe(0,z,0,z-4)
    stripe(-map.medianWidth-2*w,z,-map.medianWidth-2*w,z-4)
    if(z>map.entryEndZ || (z<map.exitStartZ && z>map.splitZ)) stripe(w,z,w,z-4)
    box(scenery,0x727d7b,divider,0.34,z,0.14,0.66,0.16)
    if((z-map.northZ-8)%36===0) {
      tree(scenery,19+rampShift(z)+3*Math.sin(z),z,1.3,true)
      tree(summerVerge,-25-5*Math.cos(z),z,1.1,false)
      tree(winterVerge,-25-5*Math.cos(z),z,1.1,true)
    }
  }
  const boards=[{x:8,z:map.exitBoardZ},{x:13,z:map.splitZ+30}]
  for(const {x,z} of boards) for(const offset of [-1.6,1.6]) box(scenery,0xa0aaa6,x+offset,1.8,z,0.12,3.6,0.12)
  const ground=batchWorld(scenery)
  for(const {x,z} of boards) roadLabel(ground,map.destination+' ↗',x,3.7,z+0.12,5.4,1.45)
  drawSpeedSigns(ground,[motorwayRampSign])
  const mainSigns = new Map<number,T.Group>()
  for (const {limit} of Object.values(motorway.scenarios)) {
    if (mainSigns.has(limit)) continue
    const group = new T.Group()
    drawSpeedSigns(group,[motorwayEntrySign(limit)])
    ground.add(group)
    mainSigns.set(limit,group)
  }
  const summerGround = batchWorld(summerVerge), winterGround = batchWorld(winterVerge)
  ground.add(summerGround,winterGround)
  const {variableSign} = winterMotorway
  const board = new T.Group()
  box(board,0x849294,0,1.7,0,0.12,3.4,0.12)
  box(board,0x222829,0,3.3,0,1.78,1.78,0.18)
  const faces = [winterMotorway.limit,variableSign.limit].map(limit => {
    const face = speedFace(limit,1.58)
    face.position.set(0,3.3,0.10)
    board.add(face)
    return {limit,face}
  })
  board.position.set(variableSign.x,0,variableSign.z)
  ground.add(board)
  return {ground,mainSigns,summerGround,winterGround,board,faces}
}

function overtakingGround(id:string) {
  const scenery = new T.Group(), {map} = overtaking
  const road = overtakingRoads.get(id)!
  const length = map.southZ-map.northZ, z = (map.northZ+map.southZ)/2
  box(scenery,0xa6af76,0,-0.27,z,570,0.36,length+50)
  box(scenery,0x93917e,0,-0.085,z,2*map.roadHalfWidth+1.6,0.08,length)
  const roadside = new T.Group()
  const roadsideZ = -95
  addRuralRoadside(roadside,map.roadHalfWidth,road.bay && {fromX:roadsideZ-road.bay.southZ,toX:roadsideZ-road.bay.northZ})
  roadside.rotation.y = Math.PI/2
  roadside.position.z = roadsideZ
  scenery.add(roadside)
  drawRoad(scenery,road)
  const group = batchWorld(scenery)
  if (road.bay) {
    const restArea = postedSign(signFace('G19',1.2,0.99))
    restArea.position.set(map.roadHalfWidth+0.9,0,road.bay.southZ+4)
    group.add(restArea)
    const sign = postedSign(signFace('E2',1))
    sign.position.set(map.roadHalfWidth+road.bay.width+0.6,0,road.bay.southZ-16)
    group.add(sign)
  }
  drawSpeedSigns(group,[{x:map.roadHalfWidth+1,z:overtaking.spawn.z-15,limit:map.limit}])
  return group
}

function ruralTourGround(road:ReturnType<typeof ruralRoad>, gravel:boolean) {
  const {pose:ruralPose,sectionAt:ruralSection,sections}=road
  const group=new T.Group(), length=384, width=ruralTour.map.width/2
  const chunks=new Map<number,T.Group>()
  if(gravel) {
    const warning=postedSign(signFace('A9',.98,.86))
    warning.position.set(width+1.1,0,-thawRoad.warningAt)
    group.add(warning)
  }
  for(const s of sections) {
    const sign=ruralPose(s.at,width+1.1)
    drawSpeedSigns(group,[{...sign,limit:s.limit,yaw:-sign.heading}])
  }
  let displayed=-Infinity
  function build(chunkIndex:number) {
    const scenery=new T.Group(), start=chunkIndex*length, vertices:number[]=[], colors:number[]=[]
    function ribbon(a:number,b:number,left:number,right:number,y:number,color:number) {
      const rgb=new T.Color(color)
      for(const [at,side] of [[a,left],[a,right],[b,left],[a,right],[b,right],[b,left]]) {
        const p=ruralPose(at,side)
        vertices.push(p.x,y,p.z); colors.push(rgb.r,rgb.g,rgb.b)
      }
    }
    // Concentric rings give the mud a ragged lip and a darker, shallow water surface inside it.
    if(gravel) for(const [index,patch] of thawRoad.patches.entries()) {
      if(Math.floor(patch.at/length)!==chunkIndex) continue
      const rim=thawOutline(patch)
      function vertex(i:number,scale:number,y:number,color:number) {
        const p=rim[i%rim.length], rgb=new T.Color(color)
        vertices.push(patch.side+(p.x-patch.side)*scale,y,-patch.at+(p.z+patch.at)*scale)
        colors.push(rgb.r,rgb.g,rgb.b)
      }
      for(let i=0;i<rim.length;i++) {
        const lip=1+.09*Math.sin(i*2.7), nextLip=1+.09*Math.sin((i+1)*2.7)
        const mud=i%4 ? 0x594637 : 0x695742
        vertex(i,lip,.021,mud); vertex(i,.76,.048,mud); vertex(i+1,nextLip,.021,mud)
        vertex(i+1,nextLip,.021,mud); vertex(i,.76,.048,mud); vertex(i+1,.76,.048,mud)
        vertex(i,.76,.048,mud); vertex(i,0,.022,index===0 ? 0x584b3e : 0x697671); vertex(i+1,.76,.048,mud)
      }
    }
    for(let d=start;d<start+length;d+=12) {
      const i=Math.round(d/12), village=sections[ruralSection(d)].limit<=60
      ribbon(d,d+12,-380,380,-.11,village ? 0x9ca87b : 0xabb17c)
      ribbon(d,d+12,-width-.7,width+.7,-.045,0x9b9985)
      ribbon(d,d+12,-width,width,0,gravel ? 0x8e7c63 : 0x566064)
      if(gravel) {
        // Worn wheel paths run in both directions along the unmarked gravel road.
        for(const lane of [-1,1]) for(const wheel of [-1,1]) {
          const x=lane*width/2+wheel*halfWheelTrack
          ribbon(d,d+12,x-.24,x+.24,.009,0x85745e)
        }
        for(let j=0;j<20;j++) {
          const seed=Math.imul(i*20+j+63,2654435761)>>>0
          const x=(seed%1000/1000*2-1)*(width-.14), at=d+((seed>>>12)%1000)*.011
          ribbon(at,at+.08,x-.04,x+.04,.012,j%2 ? 0x9b8b73 : 0x706456)
        }
      } else ribbon(d+1,d+4,-.055,.055,.018,0xf5eddb)
      for(const side of [-1,1]) {
        if(!gravel) ribbon(d,d+12,side*(width-.15)-.055,side*(width-.15)+.055,.02,0xf5eddb)
        if((i+side)%3===0) {
          const p=ruralPose(d,side*(15+Math.abs(i*17)%49))
          tree(scenery,p.x,p.z,.8+Math.abs(i%4)*.13,i%3!==0)
        }
        if(i%(village ? 6 : 27)===0) {
          const p=ruralPose(d+4,side*(village?25:68))
          house(scenery,p.x,p.z,i%2 ? 0xc89270 : 0xd7b888,-p.heading+side*Math.PI/2)
        }
        if(i%4===0) {
          const p=ruralPose(d,side*(width+1))
          box(scenery,0xe8e5d7,p.x,.45,p.z,.11,.9,.11)
          box(scenery,0x383c3b,p.x,.68,p.z,.116,.16,.116)
        }
      }
    }
    const chunk=batchWorld(scenery)
    const shape=new T.BufferGeometry()
    shape.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    shape.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    shape.computeVertexNormals()
    const strips=new T.Mesh(shape,roadMaterial)
    strips.receiveShadow=true
    chunk.add(strips)
    return chunk
  }
  const roadMaterial=new T.MeshStandardMaterial({vertexColors:true})
  function update(distance:number) {
    const current=Math.floor(distance/length)
    if(current===displayed) return
    displayed=current
    for(const [index,chunk] of chunks) if(Math.abs(index-current)>3) {
      group.remove(chunk)
      chunk.traverse(o=>{if(o instanceof T.Mesh && o.geometry!==carWheel) o.geometry.dispose()})
      chunks.delete(index)
    }
    for(let i=current-3;i<=current+3;i++) if(!chunks.has(i)) {
      const chunk=build(i)
      chunks.set(i,chunk);group.add(chunk)
    }
  }
  function dispose() {
    for(const chunk of chunks.values()) chunk.traverse(o=>{if(o instanceof T.Mesh && o.geometry!==carWheel) o.geometry.dispose()})
    roadMaterial.dispose()
    group.removeFromParent()
  }
  return {group,road,update,dispose}
}

function freeCycleway() {
  const group=new T.Group(), signed=new T.Group(), unsigned=new T.Group(), rider=bicycle()
  const {z,halfPath,halfRoad,ramp,height,startX,endX,marks,signs}=freeCycleCrossing
  const length=endX-startX+5
  box(signed,0x806964,(startX+endX)/2,height/2,z,length,height,2*halfPath)
  for (const side of [-1,1]) {
    const slope=box(signed,0x605e58,0,height/2-0.02,z+side*(halfPath+ramp/2),halfRoad*2,0.04,Math.hypot(ramp,height))
    slope.rotation.x=side*Math.atan2(height,ramp)
  }
  for (const mark of marks) box(signed,0xf5f2e7,mark.x,height+0.006,mark.z,mark.width,0.01,mark.length)
  for (const {x,z,direction} of signs) {
    const sign=postedSign(signFace('B7',0.75))
    sign.position.set(x,0,z)
    sign.rotation.y=direction===1 ? 0 : Math.PI
    signed.add(sign)
  }
  for (const {from,to} of unsignedPathEnds) box(unsigned,0x806964,(from+to)/2,0.015,z,to-from,0.03,2*halfPath)
  group.add(signed,unsigned)
  rider.bike.rotation.y=-Math.PI/2
  group.add(rider.bike)
  return {group,rider,signed,unsigned}
}

function plannedMarkings(route:PlannedRoute,legacyBay=false) {
  const marks=new T.Group()
  if (!legacyBay) for (const s of mappedCrossingStripes)
    box(marks,0xe9e6d9,s.x,0.012,s.z,s.width,0.018,s.length).rotation.y=-s.heading
  for (let at=5;at<route.bayStart;at+=9) {
    const p=routePoint(route,at,plannedRoadWidth/4)
    box(marks,0xc0dfc9,p.x,0.008,p.z,0.18,0.018,1.3).rotation.y=-p.heading
  }
  for (let at=route.bayStart;at<route.bayEnd;at++) {
    const p=routePoint(route,at+0.5,plannedRoadWidth/4)
    box(marks,0x52876c,p.x,0.008,p.z,plannedRoadWidth/2,0.018,1.04).rotation.y=-p.heading
  }
  if (route.through) for (const right of [0,plannedRoadWidth/2]) {
    const p=routePoint(route,route.bayStart,right)
    box(marks,0x297ccc,p.x,0.65,p.z,0.16,1.3,0.16)
    box(marks,0xedf6fc,p.x,0.95,p.z,0.17,0.15,0.17)
  }
  return batchWorld(marks)
}

export function kallioRestrictionSigns() {
  const group=new T.Group()
  for (const {x,z,heading,code} of kallioTurnBans) {
    const sign=postedSign(signFace(code,0.9))
    sign.position.set(x,0,z)
    sign.rotation.y=-heading
    group.add(sign)
  }
  return batchWorld(group)
}

export function kallioTransitScenery() {
  const group=new T.Group()
  for (const rail of kallioRails) kallioRibbon(group,rail,0.08,0x939b9a,-0.009)
  for (const stop of kallioBusStops) {
    const sign=postedSign(signFace('E6',1,0.55))
    sign.position.set(stop.point[0],0,stop.point[1])
    sign.rotation.y=Math.atan2(-stop.travel[0],-stop.travel[1])
    group.add(sign)
    for (const points of stop.sidewalk) kallioRibbon(group,points,stopSidewalkWidth,0x89877e,-0.047)
  }
  return batchWorld(group)
}

function kallioRibbon(group:T.Group,points:number[][],width:number,color:number,y:number) {
  for (let i=1;i<points.length;i++) {
    const [x,z]=points[i-1], [ex,ez]=points[i]
    box(group,color,(x+ex)/2,y,(z+ez)/2,width,0.03,Math.hypot(ex-x,ez-z)+0.4).rotation.y=-Math.atan2(ex-x,z-ez)
  }
}

function pedestrianHead(parent:T.Group,site:typeof stationSites[number],side:number) {
  const pole=new T.Group(),p=stationPoint(site.at,side*(site.halfWidth+0.48))
  pole.position.set(p.x+1.75*Math.sin(p.heading),0,p.z-1.75*Math.cos(p.heading))
  pole.rotation.y=-p.heading-side*Math.PI/2
  box(pole,0x687777,0,1.1,0,0.09,2.2,0.09)
  box(pole,0x172b2c,0,2.16,0,0.39,0.79,0.23)
  const icons=[false,true].map(walk=>{
    const material=new T.MeshBasicMaterial({toneMapped:false})
    const y=walk ? 1.98 : 2.34
    const head=new T.Mesh(new T.CircleGeometry(0.037,10),material)
    head.position.set(0,y+0.11,0.12)
    pole.add(head)
    function bar(x:number,dy:number,length:number,angle=0) {
      const limb=new T.Mesh(new T.BoxGeometry(0.033,length,0.012),material)
      limb.position.set(x,y+dy,0.122)
      limb.rotation.z=angle
      pole.add(limb)
    }
    bar(0,0.018,0.11)
    for (const sign of [-1,1]) {
      bar(sign*(walk ? 0.045 : 0.02),-0.09,0.125,walk ? sign*0.65 : 0)
      bar(sign*0.054,0,0.105,sign*(walk ? 0.95 : 0.3))
    }
    return material
  })
  parent.add(pole)
  return (walk:boolean)=>{
    icons[0].color.setHex(walk ? 0x304044 : 0xff4435)
    icons[1].color.setHex(walk ? 0x38f898 : 0x304044)
  }
}

export function stationGround() {
  const scenery=new T.Group(),white=0xf6f3e5,asphalt=0x505555
  box(scenery,0xa7a698,216,-0.13,-141,650,0.1,540)
  for (const line of [stationMap.straight,stationMap.postikatu]) kallioRibbon(scenery,line,3.5,asphalt,-0.025)
  for (const line of stationMap.tram) {
    kallioRibbon(scenery,line,3,0x787970,-0.055)
    for (const side of [-1,1]) {
      const rail=line.map(([x,z],i)=>{
        const a=line[Math.max(0,i-1)],b=line[Math.min(i+1,line.length-1)]
        const h=Math.atan2(b[0]-a[0],a[1]-b[1])
        return [x+side*0.5*Math.cos(h),z+side*0.5*Math.sin(h)]
      })
      kallioRibbon(scenery,rail,0.08,0xb7bdbe,-0.03)
    }
  }
  function mark(at:number,right:number,width:number,length:number,color=white) {
    const p=stationPoint(at,right)
    box(scenery,color,p.x,0.012,p.z,width,0.014,length).rotation.y=-p.heading
  }
  // Share the two edge vertices between adjoining strips, including the
  // approach taper and the tight bend on Stationsplatsen.
  const end=stationFinish+15
  function edge(at:number,side:number,offset:number) {
    const p=stationPoint(at),a=stationPoint(at-1.6),b=stationPoint(at+1.6)
    const h=Math.atan2(b.x-a.x,a.z-b.z),r=side*(1.75+stationLane(at)+offset)
    return new T.Vector2(p.x+r*Math.cos(h),-p.z-r*Math.sin(h))
  }
  function strip(from:number,to:number,left:number,right:number,margin:number,inset:number,color:number,y:number) {
    const n=Math.ceil((to-from)*2)
    const stations=Array.from({length:n+1},(_,i)=>from+(to-from)*i/n)
    const border=[...stations.map(d=>edge(d,left,margin)),...stations.reverse().map(d=>edge(d,right,inset))]
    const geo=new T.ShapeGeometry(new T.Shape(border)).rotateX(-Math.PI/2)
    part(scenery,geo,color,0,y,0,1,1,1)
  }
  strip(0,end,-1,1,3,3,0x939698,-0.035)
  strip(0,end,-1,1,0,0,asphalt,0)
  for (const side of [-1,1]) {
    const sections=side===1 ? [[0,end]] : [[0,stationFork-2],[stationFork+19,end]]
    for (const [a,b] of sections) {
      strip(a,b,side,side,-0.17,-0.07,0xdedbc8,0.01)
      strip(a,b,side,side,0,0.22,0xc8c3b4,0.018)
    }
  }
  // Illustrative pavement furniture. Leave each light and crossing unobstructed.
  for (const at of [32,56,81,105,184,210]) {
    const p=stationPoint(at,-(3+stationLane(at)))
    box(scenery,0x526266,p.x,3.35,p.z,0.14,6.7,0.14)
    const arm=stationPoint(at,-(1.7+stationLane(at)))
    box(scenery,0x526266,arm.x,6.65,arm.z,2.7,0.16,0.16).rotation.y=-arm.heading
    const lamp=stationPoint(at,-(0.6+stationLane(at)))
    box(scenery,0x273c44,lamp.x,6.56,lamp.z,0.95,0.17,0.42).rotation.y=-arm.heading
  }
  for (const at of [34,48,78,94,115,142,192,209]) {
    const p=stationPoint(at,5.6+stationLane(at))
    box(scenery,0x717b66,p.x,0.12,p.z,2.4,0.28,2.4).rotation.y=-p.heading
    tree(scenery,p.x,p.z,0.85,false)
  }
  for (let at=22;at<stationFork-2;at+=6) mark(at,0,0.12,2.4)
  for (let at=28;at<stationFinish;at+=8) {
    if ([86,109,...stationZebras,...stationLights.map(l=>l.at)].every(d=>Math.abs(at-d)>3))
      mark(at,stationLane(at),0.17,1.2,0xa4dcc9)
  }
  for (const at of stationZebras) {
    const count=at<stationFork ? 8 : 4
    for (let i=0;i<count;i++) mark(at,(i-(count-1)/2)*0.84,0.42,3)
  }
  for (const at of [86,109]) for (const side of [-1,1]) {
    const p=stationPoint(at,side*1.75)
    const points=side<0 ? [[-0.1,2],[-0.1,-0.5],[-0.65,-0.5],[0,-2],[0.65,-0.5],[0.1,-0.5],[0.1,2]] :
      [[-0.4,2],[-0.4,-1],[0.34,-1],[0.34,-1.62],[1.13,-0.9],[0.34,-0.18],[0.34,-0.8],[-0.18,-0.8],[-0.18,2]]
    const outline=new T.Shape(points.map(([x,z])=>new T.Vector2(x,-z)))
    const geo=new T.ShapeGeometry(outline).rotateX(-Math.PI/2)
    part(scenery,geo,white,p.x,0.025,p.z,1,1,1).rotation.y=-p.heading
  }
  for (const side of [-1,1]) {
    const p=stationPoint(stationFinish,side*1.75)
    box(scenery,0x166bd2,p.x,0.7,p.z,0.18,1.4,0.18)
    box(scenery,white,p.x,1.1,p.z,0.19,0.2,0.19)
  }
  const ring=(points:number[][])=>points.map(([x,z])=>new T.Vector2(x,-z))
  for (const [i,b] of stationMap.buildings.entries()) for (const outer of b.outer) {
    const shape=new T.Shape(ring(outer))
    for (const inner of b.inner) shape.holes.push(new T.Path(ring(inner)))
    const geometry=new T.ExtrudeGeometry(shape,{depth:b.height,bevelEnabled:false}).rotateX(-Math.PI/2)
    part(scenery,geometry,[0xd2c7af,0xbdac97,0xb5b7ad,0xb48874][i%4],0,0,0,1,1,1)
    for (let j=1;j<outer.length;j++) {
      const [x,z]=outer[j-1],dx=outer[j][0]-x,dz=outer[j][1]-z
      const count=Math.floor(Math.hypot(dx,dz)/3.6)
      for (let k=0;k<count;k++) {
        const f=(k+0.5)/count
        if (Math.hypot(x+dx*f-220,z+dz*f+148)>135) continue
        for (let y=2;y<b.height-1;y+=3.2)
          box(scenery,y===2 ? 0x395059 : 0x637b80,x+dx*f,y,z+dz*f,y===2 ? 2.8 : 1.65,y===2 ? 2.7 : 1.7,0.14).rotation.y=-Math.atan2(dz,dx)
      }
    }
  }
  const heads=stationLights.map(({at})=>{
    const half=1.75+stationLane(at)
    mark(at,0,2*half-0.2,0.4)
    const p=stationPoint(at+0.5,half+0.55)
    box(scenery,0x6f8085,p.x,1.52,p.z,0.1,3.04,0.1)
    box(scenery,0x142629,p.x,3.15,p.z,0.5,1.25,0.29).rotation.y=-p.heading
    return p
  })
  const group=batchWorld(scenery)
  const lenses=heads.map(p=>[0xff3529,0xffc526,0x24ee83].map((color,i)=>{
    const light=new T.Mesh(new T.CircleGeometry(0.16,20),new T.MeshBasicMaterial({toneMapped:false}))
    light.position.set(p.x-0.15*Math.sin(p.heading),3.15+(1-i)*0.37,p.z+0.15*Math.cos(p.heading))
    light.rotation.y=-p.heading
    group.add(light)
    return {light,color}
  }))
  const walkSignals=new T.Group()
  group.add(walkSignals)
  const pairs=stationSites.map(site=>[-1,1].map(side=>pedestrianHead(walkSignals,site,side)))
  return {group,update(tick:number,pedestrians?:readonly StationPedestrian[]) {
    walkSignals.visible=!!pedestrians
    pedestrians?.forEach((actor,i)=>{
      const phase=crossingPhase(actor,tick)
      for (const setWalk of pairs[i]) setWalk(phase.walk)
    })
    lenses.forEach((head,index)=>{
      const phase=stationPhase(index,tick,pedestrians)
      const lit=[phase==='red' || phase==='red-amber',phase==='amber' || phase==='red-amber',phase==='green']
      head.forEach(({light,color},i)=>light.material.color.setHex(lit[i] ? color : 0x283336))
    })
  }}
}

export function kallioGround(planned=false) {
  const group = new T.Group()
  for (const {x,z,yaw} of kallioRoadsideSigns(planned)) {
    const sign=postedSign(signFace('E1',0.72))
    sign.position.set(x,0,z)
    sign.rotation.y=yaw
    group.add(sign)
  }
  box(group,0x9ca881,0,-0.23,0,500,0.36,500)
  // Keep the shared asphalt between the grass and the carriageway, including at the crossing.
  const pathCap=new T.CylinderGeometry(1,1,1,16)
  for (const {points} of kallioSharedPaths) {
    kallioRibbon(group,points,sharedPathWidth,0x78766c,-0.048)
    for (const [x,z] of points.slice(1,-1))
      part(group,pathCap,0x78766c,x,-0.049,z,sharedPathWidth/2,0.03,sharedPathWidth/2)
  }
  if (planned) {
    // Joined strips and round ends form the same road surface used by the tyre/body checks.
    const cap=new T.CylinderGeometry(1,1,1,24)
    for (const {point:[x,z]} of plannedJunctions)
      part(group,cap,0x535756,x,-0.022,z,plannedJunctionRadius,0.03,plannedJunctionRadius)
    const junctions=new Set<string>()
    for (const s of networkSegments) {
      box(group,0x535756,s.x+s.dx*s.length/2,-0.02,s.z+s.dz*s.length/2,plannedRoadWidth,0.03,s.length).rotation.y=-s.heading
      for (const u of [0,s.length]) {
        const x=s.x+s.dx*u,z=s.z+s.dz*u,key=x.toFixed(3)+'/'+z.toFixed(3)
        if (junctions.has(key)) continue
        junctions.add(key)
        part(group,cap,0x535756,x,-0.021,z,plannedRoadWidth/2,0.03,plannedRoadWidth/2)
      }
    }
  } else {
    for (const street of [kallioBlock.centerline,...kallioBlock.streets]) kallioRibbon(group,street,approachWidth,0x535756,-0.02)
    for (const stripe of approachCrossingStripes)
      box(group,0xe9e6d9,stripe.x,0.008,stripe.z,stripe.width,0.018,stripe.length).rotation.y=-stripe.heading
    const bay = Array.from({length:stopZone.end-stopZone.start+1},(_,i)=>approachPoint(stopZone.start+i,approachWidth/4))
    kallioRibbon(group,bay.map(p=>[p.x,p.z]),approachWidth/2,0x52876c,0.006)
  }
  for (const [i,strip] of (planned ? [] : approachKerbs).entries()) {
    box(group,0xc0baaa,strip.x,0.07,strip.z,strip.width,0.14,strip.length).rotation.y=-strip.heading
    const side=i%2 ? 1 : -1
    box(group,0xb6b1a3,strip.x+side*Math.cos(strip.heading),0.045,strip.z+side*Math.sin(strip.heading),2,0.09,strip.length+0.15).rotation.y=-strip.heading
  }
  const ring = (coords:number[][]) => coords.map(([x,z])=>new T.Vector2(x,-z))
  function walls(shape:T.Shape,base:number,height:number,color:number) {
    const geometry = new T.ExtrudeGeometry(shape,{depth:height-base,bevelEnabled:false})
    geometry.rotateX(-Math.PI/2)
    part(group,geometry,color,0,base,0,1,1,1)
  }
  for (const building of planned ? [...kallioBlock.buildings,...networkBuildings] : kallioBlock.buildings) {
    for (const outer of building.outer) {
      const shape = new T.Shape(ring(outer))
      // The pinned block contains only single-outer footprints (including any courtyard rings).
      for (const inner of building.inner) shape.holes.push(new T.Path(ring(inner)))
      const church = building.id==='w20013689'
      walls(shape,0,building.height,church ? 0xa59c8f : 0xc3b49d)
      // Recess-coloured window strips supply scale. Facade details are illustrative.
      for (let i=1;i<outer.length;i++) {
        const [x,z]=outer[i-1], [ex,ez]=outer[i]
        const dx=ex-x, dz=ez-z, count=Math.floor(Math.hypot(dx,dz)/(church ? 4.5 : 3.4))
        for (let col=0;col<count;col++) {
          const fraction=(col+0.5)/count
          for (let y=church ? 6 : 2;y<building.height-1;y+=church ? 8 : 3.2)
            box(group,church ? 0x56574f : 0x5c7375,x+dx*fraction,y,z+dz*fraction,church ? 1.4 : 1.6,church ? 3.7 : 1.55,0.18).rotation.y=-Math.atan2(dz,dx)
        }
      }
    }
  }
  for (const p of kallioBlock.parts) {
    const eave=p.height-p.roofHeight
    walls(new T.Shape(ring(p.ring)),p.base,eave,0xaca393)
    if (!p.roofHeight) continue
    const outline=p.ring.slice(0,-1)
    const cx=outline.reduce((sum,v)=>sum+v[0],0)/outline.length
    const cz=outline.reduce((sum,v)=>sum+v[1],0)/outline.length
    // Keep the ridge of the gabled nave along its longest wall.
    const axes=outline.map(([x,z],i)=>new T.Vector2(p.ring[i+1][0]-x,p.ring[i+1][1]-z))
    const axis=axes.reduce((longest,v)=>v.lengthSq()>longest.lengthSq() ? v : longest).normalize()
    const positions:number[]=[]
    const clockwise=T.ShapeUtils.isClockWise(ring(outline))
    for (let i=0;i<outline.length;i++) {
      const [x,z]=outline[i], [ex,ez]=p.ring[i+1]
      const peak=(px:number,pz:number)=>{
        const along=p.roof==='gabled' ? (px-cx)*axis.x+(pz-cz)*axis.y : 0
        return [cx+axis.x*along,p.height,cz+axis.y*along]
      }
      const a=[x,eave,z], b=[ex,eave,ez]
      const tri=(a:number[],b:number[],c:number[])=>positions.push(...a,...(clockwise ? c : b),...(clockwise ? b : c))
      if (p.roof==='dome') {
        const mid=(px:number,pz:number)=>[cx+(px-cx)*0.7,eave+p.roofHeight*0.71,cz+(pz-cz)*0.7]
        const c=mid(x,z), d=mid(ex,ez)
        tri(a,b,c); tri(c,b,d); tri(c,d,[cx,p.height,cz])
      } else {
        const c=peak(x,z), d=peak(ex,ez)
        tri(a,b,c)
        if (p.roof==='gabled') tri(c,b,d)
      }
    }
    const roof=new T.BufferGeometry()
    roof.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    roof.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(positions.length/3*2),2))
    roof.computeVertexNormals()
    part(group,roof,0x88a195,0,0,0,1,1,1)
  }
  return batchWorld(group)
}

export function freeDrivingGround() {
  const ground = new T.Group()
  box(ground,0xa6af76,0,-0.27,0,290,0.36,290)
  drawRoad(ground,freeRoad)
  for(const kerb of freeRoad.kerbs) {
    // Cover the slab face by 3 mm to avoid coplanar flicker at road level.
    box(ground,0x93958e,kerb.x,.05,kerb.z,kerb.width+.006,.13,kerb.length).rotation.y=-kerb.heading
  }
  for (const x of [-45,45]) for (const z of [-45,45]) {
    house(ground,x-17,z-19,0xc3ac8e,0)
    house(ground,x+16,z+19,0xc18e76,Math.PI)
    tree(ground,x+19,z-20,1.3,false)
    tree(ground,x-14,z+17,1.1,true)
  }
  ground.add(freeNeighbourhood(),freeLandmarks(tree))
  ground.add(freeStreetSigns())
  drawSpeedSigns(ground,freeRoad.signs)
  return batchWorld(ground)
}

function signpostedGround(state: Extract<Session,{world:"signposted"}>) {
  const signpostedRoad=signedRoadFor(state)
  const scenery=new T.Group()
  box(scenery,0xa6af76,0,-0.27,-45,670,0.36,625)
  drawRoad(scenery,signpostedRoad)
  for(const side of [-1,1]) for(let z=-250,i=0;z<170;z+=19,i++){
    if (signpostedRoad.boards.some(b=>Math.abs(b.incoming.to.z-z)<18)) continue
    if (state.detour && side>0 && z>-156 && z<62) continue
    tree(scenery,side*(36+i%5*7),z,0.95+(i%3)*0.15,i%3!==0)
    if(i%5===0) house(scenery,side*76,z+3,0xdaaa87,side*0.52)
  }
  for(const b of signpostedRoad.boards) for(const offset of [-1.9,1.9]) {
    box(scenery,0x939b95,b.x-b.incoming.dz*offset+b.incoming.dx*0.09,1.38,b.z+b.incoming.dx*offset+b.incoming.dz*0.09,0.13,2.76,0.13)
  }
  const closure=signpostedRoad.closure
  if (closure) {
    worksiteBarriers(scenery,closure)
    // The stream crosses Järvitie and the open bridge on the parallel village road.
    box(scenery,0x557c7e,0,-0.067,closure.z,650,0.02,6)
    for (const segment of signpostedRoad.segments) {
      if (segment.dx!==0 || (segment.from.z-closure.z)*(segment.to.z-closure.z)>=0) continue
      for (const side of [-1,1]) {
        const x=segment.from.x+side*(segment.street.width/2+0.12)
        box(scenery,0x777e76,x,0.7,closure.z,0.16,0.18,10)
        for (const dz of [-4,0,4]) box(scenery,0x666d66,x,0.40,closure.z+dz,0.16,0.80,0.16)
      }
    }
    for (const x of [83,96,109]) for (const z of [-55,-36,-17,13,65]) tree(scenery,x,z,0.8,false)
    house(scenery,104,57,0xac6f57,0.1)
  }
  const ground=batchWorld(scenery)
  if (closure) {
    for (const side of [-1,1]) {
      const sign=postedSign(signFace('C1',0.75))
      const p=bodyPoint(closure,side*(closure.width/2+0.65),side*closure.length/2)
      sign.position.set(p.x,0,p.z)
      sign.rotation.y=-closure.heading+(side<0 ? Math.PI : 0)
      ground.add(sign)
    }
  }
  for(const b of signpostedRoad.boards) ground.add(destinationBoard(b,state.detour ? state.destination : undefined))
  const approach=signpostedRoad.boards[0].incoming
  drawSpeedSigns(ground,[{x:approach.street.width/2+1,z:95,limit:approach.street.limit}])
  if (state.detour) {
    for (const board of signpostedRoad.boards) {
      const {lane}=board.choices.find(c=>c.destinations.includes(state.destination))!
      const side=lane.street.width/2+1
      drawSpeedSigns(ground,[{x:lane.from.x+lane.dx*16-lane.dz*side,z:lane.from.z+lane.dz*16+lane.dx*side,
        limit:lane.street.limit,yaw:-Math.atan2(lane.dx,-lane.dz)}])
    }
  }
  return ground
}

function ruralJunctionGround() {
  const scenery = new T.Group()
  const {map} = ruralEntry
  box(scenery,0xa6af76,0,-0.27,0,2*map.mainReach+50,0.36,570)
  box(scenery,0x93917e,0,-0.085,0,2*map.mainReach,0.08,2*map.mainHalfWidth+1.6)
  drawRoad(scenery,ruralEntryRoad)
  for (const polygon of ruralEntryRoad.yieldPaint) {
    const triangle = new T.Shape(polygon.map(p=>new T.Vector2(p.x,-p.z)))
    const paint = new T.Mesh(new T.ShapeGeometry(triangle),material(0xf6f3e5))
    paint.rotation.x = -Math.PI/2
    paint.position.y = 0.031
    scenery.add(paint)
  }
  addRuralRoadside(scenery,map.mainHalfWidth)
  const group = batchWorld(scenery)
  const {yieldSign,speedSigns} = ruralEntryRoad
  const sign = postedSign(signFace('B5',0.96,0.84))
  sign.position.set(yieldSign.x,0,yieldSign.z)
  group.add(sign)
  drawSpeedSigns(group,speedSigns)
  return group
}

function priorityRoadGround() {
  const scenery = new T.Group()
  box(scenery,0x92a775,0,-0.34,0,360,0.5,360)
  drawRoad(scenery,priorityRoad)
  for (const side of [-1,1]) for (let z = -117, i = 0; z < 115; z += 17, i++) {
    if (priorityRoad.approaches.some(a => Math.abs(a.player.to.z-z) < 14)) continue
    house(scenery,side*16,z,[0xc28065,0xe6cc99,0x9caeaa][i%3],side*Math.PI/2)
    tree(scenery,side*11,z+5,1,i%3 === 0)
  }
  const group = batchWorld(scenery)
  for (const {code,x,z,yaw} of priorityRoad.signs) {
    const sign = postedSign(code === 'B5' ? signFace(code,0.96,0.84) : signFace(code,0.94),2.52)
    sign.position.set(x,0,z)
    sign.rotation.y = yaw
    group.add(sign)
  }
  return group
}

function crossingFurniture(paint: typeof examCrosswalk, parkedVan?: typeof crossingRoad.screened.van, covered = false) {
  const group = new T.Group()
  if (!covered) for (const stripe of paint.stripes) {
    box(group, 0xf6f3e5, stripe.x, 0.043, stripe.z, stripe.width, 0.024, stripe.length)
  }
  for (const {x,z,direction} of paint.signs) {
    const sign = postedSign(signFace('E1',0.72))
    sign.position.set(x,0,z)
    if (direction < 0) sign.rotation.y = Math.PI
    group.add(sign)
  }
  if (parkedVan) {
    const van = car(0x407b9c,'estate')
    van.scale.set(parkedVan.width / 1.8, 1, parkedVan.length / 4.4)
    const cargo = parkedVan.cargo
    box(group, 0x407b9c, cargo.x, 1.45, cargo.z, cargo.width, 1.55, cargo.length)
    for (const side of [-1, 1]) box(van, 0xdb5142, side * 0.76, 0.98, 2.14, 0.18, 0.45, 0.1)
    van.position.set(parkedVan.x, 0, parkedVan.z)
    group.add(van)
  }
  return group
}

function pedestrian(coat?: number, sleeve?: number) {
  const model = personModel(coat, sleeve)
  groundShade(model.person, 0.75, 0.6)
  model.person.rotation.y = Math.PI / 2
  return model
}

function drawSpeedSigns(group: T.Group, signs: ReadonlyArray<{x:number,z:number,limit:number,yaw?:number}>) {
  for (const {x,z,limit,yaw=0} of signs) {
    const sign = postedSign(speedFace(limit,0.82))
    sign.position.set(x,0,z)
    sign.rotation.y = yaw
    group.add(sign)
  }
}

function schoolGround() {
  const ground = new T.Group()
  const schoolSide = schoolRoad.pavement.x + schoolRoad.pavement.width/2
  box(ground, 0x94ab78, 0, -0.34, 0, 320, 0.5, 320)
  drawRoad(ground, schoolRoad)
  for (const side of [-1, 1]) {
    for (let z = -76; z < 90; z += 19) {
      if (side > 0 && Math.abs(z) < 30) continue
      house(ground, side * 16, z, 0xd7c9a7, side * Math.PI / 2)
      tree(ground, side * 9, z - 7, 1.05, false)
    }
  }
  const gate = schoolZone.map.gateZ
  box(ground, 0xbc7256, 18, 3, gate, 13, 6, 29)
  box(ground, 0x516367, 18, 6.1, gate, 13.5, 0.3, 29.5)
  for (let i = -3; i <= 3; i++) {
    for (const y of [1.65, 4.35]) box(ground, 0x7fabb6, 11.46, y, gate + 3.8 * i, 0.12, 1.5, 2.4)
  }
  box(ground, 0x39716c, 11.4, 1.2, gate, 0.3, 2.4, 2.3)
  box(ground, 0xe1b24f, 10.9, 2.75, gate, 1.8, 0.2, 3.4)
  for (const side of [-1, 1]) {
    const z = gate + side * 10
    for (const y of [0.55, 1]) box(ground, 0x62735c, schoolSide + 0.5, y, z, 0.12, 0.11, 16)
    for (let offset = -8; offset <= 8; offset += 2) box(ground, 0x62735c, schoolSide + 0.5, 0.55, z + offset, 0.13, 1.1, 0.14)
  }

  const scenery = batchWorld(ground)
  roadLabel(scenery, 'KOULU', 14, 4.35, gate + 14.55, 4.8, 1.5)
  const childrenWarning = postedSign(signFace('A17',0.9,0.79))
  childrenWarning.position.set(schoolSide+0.55,0,schoolRoad.lanes[1].from.z+7)
  scenery.add(childrenWarning)
  drawSpeedSigns(scenery, schoolRoad.signs)
  const children: ReturnType<typeof pedestrian>[] = []
  function childAt(index: number) {
    if (children[index]) return children[index]
    const coat = index % 2 ? 0x458fa2 : 0xe8a33a
    const child = pedestrian(coat, coat)
    child.person.scale.setScalar(index ? 0.76 : 0.8)
    box(child.person, index ? 0xb95445 : 0x384f83, 0, 1.15, 0.18, 0.32, 0.37, 0.18)
    scenery.add(child.person)
    children.push(child)
    return child
  }
  return { scenery, children, childAt }
}

export function narrowStreetGround() {
  const world = new T.Group()
  box(world, 0x92a775, 0, -0.34, 0, 360, 0.5, 360)
  drawRoad(world, narrowRoad)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 10; i++) {
      const z = -84 + 18 * i + (side > 0 ? 4 : 0)
      house(world, side * 13, z, [0xe6cc99, 0xc28065, 0x9caeaa][i % 3], side * Math.PI / 2)
      box(world, 0xbcb8a8, side * 6.8, 0.04, z + 1, 3.8, 0.1, 2.4)
      tree(world, side * 7.4, z + 7, 0.9 + 0.12 * (i % 2), i % 3 === 0)
      box(world, 0x6a885e, side * 5.8, 0.52, z - 4.5, 0.9, 1.1, 5)
    }
  }
  narrowRoad.parked.forEach(({x,z}, i) => {
    const parked = car([0xa65e4e, 0xdcd2ba, 0x658071][i % 3],trafficBody(i+1))
    parked.position.set(x, 0, z)
    world.add(parked)
  })
  const scenery = batchWorld(world)
  drawSpeedSigns(scenery, narrowRoad.signs)
  const pairs = new Map<string,T.Group>()
  for (const [id,meeting] of narrowRoad.meetings) {
    const pair = new T.Group()
    for (const {code,x,z,yaw} of [meeting.player,meeting.oncoming]) {
      const sign = postedSign(signFace(code,0.82))
      sign.position.set(x,0,z)
      sign.rotation.y = yaw
      pair.add(sign)
    }
    scenery.add(pair)
    pairs.set(id,pair)
  }
  return {scenery,showSigns(id:string) {
    for (const [scenario,pair] of pairs) pair.visible = scenario === id
  }}
}

function roundaboutGround(dual:boolean) {
  const {map,network}=dual ? twoLaneRoundabout : {map:roundabout.map,network:roundaboutNetwork}
  const world = new T.Group()
  box(world, 0x92a775, 0,-0.34,0,360,0.5,360)
  const asphalt = 0x555f60
  const cylinder = (r: number) => new T.CylinderGeometry(r,r,1,80)
  part(world,cylinder(map.outerRadius),asphalt,0,-0.045,0,1,0.1,1)
  part(world,cylinder(map.islandRadius),0xbeb9a6,0,0.08,0,1,0.16,1)
  part(world,cylinder(map.islandRadius-0.25),0x92a775,0,0.15,0,1,0.08,1)
  tree(world,-1,0,0.85,false)
  drawRoad(world, network)
  for (const branch of network.arms) {
    const arm = new T.Group()
    arm.rotation.y = branch.index*Math.PI/2
    world.add(arm)
    const shape = new T.Shape()
    branch.throat.forEach((p,i) => {
      if (i) shape.lineTo(p.x,-p.z)
      else shape.moveTo(p.x,-p.z)
    })
    shape.closePath()
    const road = new T.Mesh(new T.ShapeGeometry(shape),material(asphalt))
    road.rotation.x = -Math.PI/2
    road.receiveShadow = true
    world.add(road)
    for (let j=0; j<5; j++) {
      house(arm,14,24+j*16,[0xe6cc99,0x9caeaa,0xc28065][j%3],Math.PI/2)
      tree(arm,-9,24+j*14,0.9+j%2*0.2,j%2===0)
    }
  }
  if(dual) {
    const radius=twoLaneRoundabout.divider
    for(let i=0;i<32;i++) {
      const angle=i*2*Math.PI/32
      const dash=box(world,0xf6f3e7,radius*Math.sin(angle),.025,radius*Math.cos(angle),1.6,.02,.12)
      dash.rotation.y=angle
    }
  }
  const ground = batchWorld(world)
  ground.add(roundaboutSigns(network,map))
  drawSpeedSigns(ground, network.signs)
  return ground
}

type CourseLayout = 'steering' | 'shifting' | 'bays' | 'reverseCorner' | 'threePoint' | BrakingSurface

function courseMarkings(layout: CourseLayout, track = practiceTrack()) {
  const world = new T.Group()
  const zones: [typeof course.stopBay, number][] = layout === 'steering' ? [[course.steeringBay, 0xf3be46]] :
    layout === 'reverseCorner' ? [[course.reverseCorner.bay, 0x71b9e8]] :
    layout === 'threePoint' ? [[course.threePoint.bay, 0xf3be46]] :
    layout === 'shifting' ? [[course.shiftBay, 0xf3be46]] : layout === 'bays' ? [[course.stopBay, 0xf3be46], [course.reverseBay, 0x71b9e8]] : []
  if (isBrakingSurface(layout) || layout === 'reverseCorner' || layout === 'threePoint') {
    const markColor = layout === 'reverseCorner' ? 0xf3be46 : layout === 'snow' || layout === 'ice' ? 0x3c5965 : 0xe7e6d5
    for (const mark of track.marks) box(world, markColor, mark.x, 0.02, mark.z, mark.width, 0.03, mark.length)
  }
  if (layout === 'threePoint') {
    // The lane arrows face opposite ways, including in the mirrors.
    for (const direction of [-1,1]) {
      const x = -direction * course.threePoint.width / 4
      const z = direction > 0 ? course.threePoint.bay.z - course.threePoint.bay.length / 2 - 1.8 : 10
      box(world,0xe7e6d5,x,0.015,z,0.22,0.02,2.4)
      for (const side of [-1,1]) {
        box(world,0xe7e6d5,x+side*0.32,0.017,z+direction*0.82,0.22,0.02,1.15).rotation.y=-direction*side*0.65
      }
    }
  }
  for (const [zone, color] of zones) {
    for (const side of [-1, 1]) {
      box(world, color, zone.x + side * zone.width / 2, 0.018, zone.z, 0.16, 0.028, zone.length)
      box(world, color, zone.x, 0.02, zone.z + side * zone.length / 2, zone.width, 0.03, 0.16)
    }
    box(world, color, zone.x, 0.024, zone.z, 1.4, 0.035, 0.15)
  }
  const cone = new T.ConeGeometry(0.24, 0.65, 10)
  for (const [x, z] of layout === 'steering' ? gateCones : track.cones) {
    box(world, 0x353934, x, 0.04, z, 0.48, 0.08, 0.48)
    part(world, cone, 0xe17a32, x, 0.37, z, 1, 1, 1)
    part(world, new T.CylinderGeometry(0.115, 0.15, 0.09, 10), 0xfff0ce, x, 0.34, z, 1, 1, 1)
  }
  return world
}

function ruttedPavement(world: T.Group) {
  function band(left: typeof cornerInner, right: typeof cornerInner, leftY: number, rightY: number, color: number) {
    const positions: number[] = [], indices: number[] = []
    left.forEach((p,i) => {
      positions.push(p.x,leftY,p.z, right[i].x,rightY,right[i].z)
      const n = i*2
      if (i < left.length-1) indices.push(n,n+2,n+1, n+1,n+2,n+3)
    })
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(positions,3))
    geometry.setIndex(indices)
    geometry.computeVertexNormals()
    part(world,geometry,color,0,0,0,1,1,1)
  }

  let previous = cornerInner
  for (const rut of cornerRuts) {
    band(previous,rut.innerLip,0,0,brakingSurfaces.snow.color)
    band(rut.innerLip,rut.innerFloor,0,-ruts.depth,0xaabdc1)
    band(rut.innerFloor,rut.outerFloor,-ruts.depth,-ruts.depth,0x829fae)
    band(rut.outerFloor,rut.outerLip,-ruts.depth,0,0xaabdc1)
    previous = rut.outerLip
  }
  band(previous,cornerOuter,0,0,brakingSurfaces.snow.color)
}

function cornerGround(surface: BrakingSurface, rutted: boolean) {
  const world = new T.Group()
  const winter = surface === 'snow' || surface === 'ice'
  box(world, winter ? 0xe4e9e9 : 0x92a775, 0, -0.3 - (rutted ? ruts.depth : 0), 0, 360, 0.5, 360)
  if (rutted) ruttedPavement(world)
  else {
    const shape = new T.Shape(cornerPavement.map(p => new T.Vector2(p.x, -p.z)))
    part(world, new T.ShapeGeometry(shape), brakingSurfaces[surface].color, 0, 0, 0, 1, 1, 1).rotation.x = -Math.PI / 2
  }
  for (const mark of [...cornerEdges, cornerFinish]) {
    const color = mark === cornerFinish ? 0xe6a923 : winter ? 0x3c5965 : 0xf2eed9
    box(world, color, mark.x, 0.016, mark.z, mark.width, 0.028, mark.length).rotation.y = -mark.heading
  }
  for (let i = -4; i <= 4; i++) tree(world, -28 - Math.abs(i % 3), 8 * i, 1.2, winter || i % 2 === 0)
  house(world, 13, -31, 0xab8063, 0)
  return batchWorld(world)
}

function practiceGround(layout: CourseLayout, track: ReturnType<typeof practiceTrack>, grade: number) {
  const world = new T.Group()
  const winter = layout === 'ice' || layout === 'snow'
  const asphalt = isBrakingSurface(layout) ? brakingSurfaces[layout].color : brakingSurfaces.dry.color
  box(world, winter ? 0xe4e9e9 : 0x92a775, 0, -0.33, 0, 360, 0.5, 360)
  box(world, asphalt, 0, -0.05, 0, course.width, 0.1, track.length)
  if (layout === 'snow') wornTracks(world, { x: 0, z: 0, width: course.width, length: track.length, heading: 0 })
  world.add(courseMarkings(layout, track))
  for (const s of [-1, 1]) {
    box(world, 0xb9c4bb, s * (course.width / 2 + 0.1), 0.45, 0, 0.2, 0.7, track.length)
    box(world, 0xb9c4bb, 0, 0.45, s * (track.length / 2 + 0.1), course.width, 0.7, 0.2)
  }
  const landscape = new T.Group()
  // The track follows the grade. Buildings and trees stay upright at their local elevation.
  world.matrix.makeShear(0, 0, 0, 0, 0, -grade)
  world.matrixAutoUpdate = false
  landscape.add(world)
  function atElevation(z: number) {
    const group = new T.Group()
    group.position.y = -grade * z
    landscape.add(group)
    return group
  }
  for (const side of [-1, 1]) {
    for (let i = -4; i <= 4; i++) tree(atElevation(i * 7), side * (20 + Math.abs(i % 3)), i * 7, 1.1 + (i % 3) * 0.1, winter || i % 2 === 0)
    const z = side * (track.length / 2 + 11)
    house(atElevation(z), side * 10, z, 0xac8972, 0)
  }
  return batchWorld(landscape)
}

function batchWorld(world: T.Group) {
  world.updateMatrixWorld(true)
  // Batches are split by material and by whether the parts cast shadows, so flat paint stays shadowless.
  const batches = new Map<T.Material, Map<boolean, T.BufferGeometry[]>>()
  // Hidden parts such as inactive lights on parked cars would otherwise
  // become permanently visible after merging their geometry.
  world.traverseVisible(item => {
    if (!(item instanceof T.Mesh)) return
    const shape = item.geometry.index ? item.geometry.toNonIndexed() : item.geometry.clone()
    shape.applyMatrix4(item.matrixWorld)
    // Keep overlapping road markings in their original material order.
    // Bake building and tree colours into the transformed copy only.
    const palette = item.castShadow ? batchPaint.get(item.material) : undefined
    if (palette) paintVertices(shape,item.material.color)
    const mat = palette ?? item.material
    if (!batches.has(mat)) batches.set(mat, new Map())
    const byShadow = batches.get(mat)!
    if (!byShadow.has(item.castShadow)) byShadow.set(item.castShadow, [])
    byShadow.get(item.castShadow)!.push(shape)
  })
  const scenery = new T.Group()
  for (const [mat, byShadow] of batches) for (const [castShadow, shapes] of byShadow) {
    const mesh = new T.Mesh(mergeGeometries(shapes), mat)
    mesh.castShadow = castShadow
    mesh.receiveShadow = true
    scenery.add(mesh)
    shapes.forEach(shape => shape.dispose())
  }
  return scenery
}

export function createStreet(canvas: HTMLCanvasElement, lowQuality: () => boolean, highQuality: () => boolean = () => false, benchmark?:MirrorRendered) {
  let headTurn: number | undefined, headTurnAt = 0
  // Multisampling is fixed when the context is created, so a low setting at start-up turns it off for the session.
  const renderer = new T.WebGLRenderer({ canvas, antialias: !lowQuality(), powerPreference: 'low-power' })
  const frameCopy = webglFrame(canvas)
  renderer.shadowMap.enabled = !lowQuality()
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.type = T.PCFShadowMap
  // Filmic tone mapping keeps headlight and fog-light pools from clipping to flat white.
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.1
  const scene = new T.Scene()
  const sun = new T.DirectionalLight()
  const sweepGpu = createGpuSweep(scene)
  // A lost WebGL context can come back; without preventDefault the browser never restores it.
  canvas.addEventListener('webglcontextlost', event => event.preventDefault())
  let fogLights: ReturnType<typeof createFogLights> | undefined
  let lowSun: ReturnType<typeof createLowSun> | undefined
  let snow: ReturnType<typeof createSnowfall> | undefined
  let mistedWindows: ReturnType<typeof createMistedWindows> | undefined
  let shower: ReturnType<typeof createRain> | undefined
  let wetStreet: T.Group | undefined
  let tracks: ReturnType<typeof createTyreTracks> | undefined
  let spray: ReturnType<typeof createSpray> | undefined
  let bloom: ReturnType<typeof createBloom> | undefined
  const lightStreet = createStreetLighting(scene,sun)
  const horizon = createHorizon(scene)
  const streetFog = scene.fog
  const sunOffset = new T.Vector3(-35, 60, -26), sunDirection = new T.Vector3()
  sun.position.set(-35, 60, -26)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -52, right: 52, top: 52, bottom: -52, far: 155 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.bias = -0.0004
  // Offsets along the surface normal remove acne on slanted roofs and window slabs (one shadow texel is about 5 cm).
  sun.shadow.normalBias = 0.04
  // A few texels of filtering soften shadow edges like a real sun's penumbra (B-88).
  sun.shadow.radius = 3
  const street = makeWorld(junctionNetwork)
  const turnMarkings = new Map<keyof typeof turnRoads,T.Group>()
  let rural: ReturnType<typeof ruralGround> | undefined
  const overtakingScenes = new Map<string,T.Group>()
  let tourGround:ReturnType<typeof ruralTourGround> | undefined
  let freeGround:T.Group | undefined
  let kallioScene:T.Group | undefined
  let kamppi:ReturnType<typeof stationGround>|undefined
  // The rest of the imported Kamppi district surrounds the station drive once it has loaded (B-68, B-83).
  let kamppiDistrict:ReturnType<typeof import('./city-district').createCityDistrict>|undefined
  let kamppiDistrictLoading=false
  // The Helsinki area drives. Only the current route's scenery and its area's district are kept.
  let cityDrive:{id:string,area:string,scenery:ReturnType<typeof cityDriveScenery>,traffic:ReturnType<typeof cityTrafficScene>,district?:ReturnType<typeof import('./city-district').createCityDistrict>}|undefined
  const cityWalkers:ReturnType<typeof pedestrian>[]=[]
  function openCityDrive(id:string) {
    if (cityDrive) {
      cityDrive.traffic.dispose()
      cityDrive.scenery.dispose()
      cityDrive.district?.dispose()
      for (const {person} of cityWalkers.splice(0)) person.removeFromParent()
    }
    const route=cityRoute(id),opened:NonNullable<typeof cityDrive>={id,area:route.area,scenery:cityDriveScenery(route),traffic:cityTrafficScene(route,cityTraffic(id),car)}
    opened.scenery.group.add(opened.traffic.group)
    scene.add(opened.scenery.group)
    void Promise.all([import('./area-list'),import('./city-district'),import('../content/city-tiles')])
      .then(async([{areas},{createCityDistrict},{withDetails,withParts}])=>{
        const [network,landscape,details,parts]=await areas.find(a=>a.id===route.area)!.load()
        if (cityDrive!==opened) return
        type Map=import('./city-district').DistrictMap
        const map=withParts(withDetails({...network.default as object,...landscape.default as object} as Map,
          details.default as Parameters<typeof withDetails>[1]),parts.default as Parameters<typeof withParts>[1]) as Map
        // Trees mapped at the kerb would stand in the lane once the streets have their full width.
        const lanes=[...route.surfaces.map(({half,points})=>({margin:half+0.6,points})),
          ...cityTraffic(id).actors.map(a=>({margin:2,points:a.path.map(([x,z]):[number,number]=>[x,z])}))]
        const onStreet=(x:number,z:number)=>lanes.some(({margin,points})=>nearLine(points,x,z,margin))
        map.trees=map.trees?.filter(({point:[x,z]})=>!onStreet(x,z))
        const district=createCityDistrict(map,{radius:280,onStreet})
        // The district draws its streets 5 cm up. Lower them to the level that cars drive on.
        district.group.position.y=-0.05
        opened.scenery.group.add(district.group)
        opened.district=district
      }).catch(()=>{ /* The route can be driven without the surrounding district. */ })
    return opened
  }
  let kallioTransit:T.Group | undefined
  let kallioRestrictions:T.Group | undefined
  let kallioRider:ReturnType<typeof bicycle>|undefined
  let kallioNetwork:T.Group | undefined, routePaint:T.Group | undefined, paintedRoute:PlannedRoute | undefined
  let freeSpeedSigns:T.Group | undefined
  let freeStopSigns:T.Group | undefined
  let freeCycle:ReturnType<typeof freeCycleway> | undefined
  let freeCrosswalk:T.Group | undefined
  const signedGrounds=new Map<ReturnType<typeof signedRoadFor>,T.Group>()
  let motorwayScene: ReturnType<typeof motorwayGround> | undefined
  let ruralJunction: T.Group | undefined
  let priorityGround: T.Group | undefined
  const winterGrounds = new Map<WinterJunction,T.Group>()
  let curbStreet: T.Group | undefined
  const parkingScenes = new Map<string,T.Group>()
  let busStopWorld: ReturnType<typeof busStopScene> | undefined
  type StationLayout = 'zipper'|'bus'|'ambulance'|'standard'
  const stationLayout = (state: {zipper?:unknown,busLane?:true,rearAmbulance?:unknown}): StationLayout => state.zipper ? 'zipper' : state.busLane ? 'bus' : state.rearAmbulance ? 'ambulance' : 'standard'
  const sharedScenes=new Map<SharedStreetState['sign'],ReturnType<typeof sharedStreetScenery>>()
  let worksWorld:ReturnType<typeof roadworksScenery> | undefined
  let railwayWorld:ReturnType<typeof railwayScenery> | undefined
  const stationStreets = new Map<StationLayout,T.Group>()
  const practiceLayouts = new Map<string, T.Group>()
  const roundGrounds=new Map<boolean,T.Group>()
  let narrowGround: ReturnType<typeof narrowStreetGround> | undefined
  let school: ReturnType<typeof schoolGround> | undefined
  let cycleway: ReturnType<typeof createCycleway> | undefined
  let examRoad: ReturnType<typeof examScenery> | undefined
  const pupils: ReturnType<typeof pedestrian>[] = []
  const walkers: ReturnType<typeof pedestrian>[] = []
  const routeWalkers:ReturnType<typeof pedestrian>[]=[]
  const stationWalkers:ReturnType<typeof pedestrian>[]=[]
  function placePedestrian(parent:T.Group,pool: typeof pupils, index: number, x: number, z: number, rotation: number, stride: number) {
    let model = pool[index]
    const child = pool === pupils
    if (!model) {
      const coat = index % 2 ? 0x458fa2 : 0xe8a33a
      model = child ? pedestrian(coat, coat) : pedestrian()
      if (child) model.person.scale.setScalar(0.78)
      pool[index] = model
      parent.add(model.person)
    }
    model.person.visible = true
    model.person.position.set(x, child ? 0.09 : 0, z)
    model.person.rotation.y = rotation
    for (const { hip, shoulder, side } of model.limbs) {
      hip.rotation.x = side * stride * 0.38
      shoulder.rotation.x = -side * stride * 0.34
    }
  }
  const crossingWorlds = new Map<string, T.Group>()
  const { person, limbs } = pedestrian()
  function walkStride(stride:number) {
    for (const { hip, shoulder, side } of limbs) {
      hip.rotation.x = side * stride * 0.38
      shoulder.rotation.x = -side * stride * 0.34
    }
  }
  scene.add(person)
  scene.add(sun, sun.target, street)
  let exitModels:ReturnType<typeof parkedExitModels>|undefined
  const player = car(0xdf9a36,'hatchback')
  const cabin = cabinFrame(0xdf9a36)
  cabin.visible = false
  scene.add(cabin)
  const other = car(0x407b9c,trafficBody(0))
  const districtModels=new Map<string,ReturnType<typeof car>>()
  const queueModels:ReturnType<typeof car>[]=[]
  const trafficModels = [other]
  function showCar(i: number, x: number, z: number, rotation: number) {
    while (trafficModels.length <= i) {
      const model = car([0x407b9c, 0xa95d4c, 0x698068, 0xe9dbbc][trafficModels.length % 4],trafficBody(trafficModels.length))
      trafficModels.push(model)
      scene.add(model)
    }
    const model = trafficModels[i]
    model.visible = true
    model.rotation.y = rotation
    // Speed from the last tick's position, for the spray behind passing cars in rain (B-87).
    const last = model.userData.at as { x: number, z: number, tick: number } | undefined
    if (!last || frameTick !== last.tick) {
      const ticks = last ? frameTick - last.tick : 0
      model.userData.speed = ticks > 0 && ticks < 10 ? Math.hypot(x - last!.x, z - last!.z) * 60 / ticks : 0
      model.userData.at = { x, z, tick: frameTick }
    }
    model.position.set(x, 0, z)
  }
  let frameTick = 0
  let ambulance: ReturnType<typeof ambulanceModel> | undefined
  function showAmbulance(x:number,z:number,rotation:number,tick:number) {
    if (!ambulance) { ambulance = ambulanceModel(); scene.add(ambulance.group) }
    ambulance.group.visible = true
    ambulance.group.position.set(x,0,z)
    ambulance.group.rotation.y = rotation
    ambulance.flash(tick)
  }
  let tramway: ReturnType<typeof tramScene> | undefined
  const signs = new Map<string, T.Group>()
  const signals = new Map<'circle' | 'arrow', ReturnType<typeof signalJunction>>()
  scene.add(player, other)
  const camera = new T.PerspectiveCamera(67, 1, 0.1, 350)
  const mirrors = createMirrors(renderer, scene, lowQuality,benchmark)
  let width = 0
  let height = 0
  // Reading clientWidth every frame forces a layout after the HUD updates; watch the size instead.
  const canvasSize = { width: Math.max(canvas.clientWidth, 1), height: Math.max(canvas.clientHeight, 1) }
  new ResizeObserver(([entry]) => {
    canvasSize.width = Math.max(Math.round(entry.contentRect.width), 1)
    canvasSize.height = Math.max(Math.round(entry.contentRect.height), 1)
  }).observe(canvas)
  return (state: Session, view: View, playback: 'live' | 'playing' | 'paused' = 'live', version = 7, headPose?: HeadPose, language: LessonLanguage = 'fi', bodyPitch = 0) => {
    const replay = playback !== 'live'
    // A selected frame may be drawn only once. Finish visual transitions on that draw.
    const still = playback === 'paused'
    frameTick = state.tick
    if (!fogLights && (state.frontFog || state.rearFog)) fogLights = createFogLights(scene)
    fogLights?.(state, view !== 'driver')
    const glass = state.world === 'crossing' ? state.glass : undefined
    if (glass && !mistedWindows) mistedWindows = createMistedWindows(scene)
    mistedWindows?.update(glass,state,view === 'driver')
    if (state.world === 'overtaking' && state.distraction?.engagedAt != null && state.distraction.returnedAt === null)
      headPose = state.distraction.kind === 'phone' ? {yaw:0,pitch:-43} : {yaw:76,pitch:-5}
    const rain = 'rain' in state ? state.rain : undefined
    if (rain && !shower) shower = createRain(scene)
    shower?.update(rain,state,state.tick,view === 'driver')
    const time = rain ? 'rain' : state.world === 'night-road' ? (state.animal ? 'dusk' : 'night') : state.world === 'crossing' ? crossingEnvironment(state) : 'day'
    other.brakes.visible = state.world === 'kallio' ? !!state.oncoming?.braking :
      state.world === 'free-drive' ? !!state.neighbour?.braking : state.world === 'overtaking' && !!state.hardBrake && state.lead.braking
    other.left.visible = state.world === 'free-drive' && !!state.neighbour?.signalling && Math.floor(state.tick/20)%2===0
    const longSight = state.world === 'railway' || state.world === 'motorway' || state.world === 'rural-tour' || state.world === 'overtaking' || state.world === 'signposted'
    camera.far = longSight ? 1200 : 350
    horizon(longSight && view === 'driver', state.x, state.z)
    lightStreet(time === 'slush' ? 'day' : time === 'leaves' ? 'dusk' : time,state,state.world === 'night-road' ? state.highBeam : undefined, longSight, view === 'driver')
    // In the overhead replay, camera altitude alone should not obscure the road layout. Zero density
    // instead of removing the fog keeps every shader as it is: no recompiling when the view switches.
    if (view === 'above' && streetFog instanceof T.FogExp2) streetFog.density = 0
    const low = lowQuality(), high = !low && highQuality()
    // The device test uses a 16:9 canvas and a fixed 720p buffer at any zoom.
    // Three floors both pixel dimensions, so allow for floating point roundoff.
    if (benchmark && (canvasSize.width<=1 || canvasSize.height<=1)) {
      // Starting another test can unhide the canvas before ResizeObserver fires.
      canvasSize.width=canvas.clientWidth
      canvasSize.height=canvas.clientHeight
    }
    const ratio = benchmark ? 1280.0001/canvasSize.width : low ? 0.75 : Math.min(window.devicePixelRatio || 1, high ? 2 : 1.5)
    renderer.shadowMap.enabled = !low
    // "Tarkka" doubles the shadow resolution and softens edges less (B-96).
    const shadowSize = high ? 4096 : 2048
    if (sun.shadow.mapSize.x !== shadowSize) {
      sun.shadow.mapSize.set(shadowSize, shadowSize)
      sun.shadow.map?.dispose()
      sun.shadow.map = null
      sun.shadow.radius = high ? 4 : 3
    }
    if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio)
    if (canvasSize.width !== width || canvasSize.height !== height) {
      width = canvasSize.width
      height = canvasSize.height
      renderer.setSize(width, height, false)
      camera.aspect = width / height
    }
    if (time === 'snowfall' && !snow) {
      snow = createSnowfall()
      scene.add(snow.flakes)
    }
    if (snow) {
      snow.flakes.visible = time === 'snowfall'
      if (snow.flakes.visible) snow.update(state.x,state.z,state.tick)
    }
    const onPriorityRoute = state.world === 'street' && junctions[state.junction].control === 'priority-road'
    const winter = state.world === 'street' ? junctionWinter(state.junction) : undefined
    if (winter && !winterGrounds.has(winter)) {
      const ground = makeWorld(junctionNetwork,0,'snow',winter.bank)
      winterGrounds.set(winter,ground)
      scene.add(ground)
    }
    for (const [setting, ground] of winterGrounds) ground.visible = setting === winter
    const wetJunction = state.world === 'street' && !!rain
    if (wetJunction && !wetStreet) {
      wetStreet = makeWorld(junctionNetwork,0,'wet')
      scene.add(wetStreet)
    }
    if (wetStreet) wetStreet.visible = wetJunction
    street.visible = state.world === 'street' && !onPriorityRoute && !winter && !wetJunction || state.world === 'cycle-turn' || state.world === 'left-turn'
    if (onPriorityRoute && !priorityGround) {
      priorityGround = priorityRoadGround()
      scene.add(priorityGround)
    }
    if (priorityGround) priorityGround.visible = onPriorityRoute
    if (version >= 7 && (state.world === 'left-turn' || state.world === 'cycle-turn') && !turnMarkings.has(state.world)) {
      const paint = turnPaint(turnRoads[state.world])
      turnMarkings.set(state.world,paint)
      scene.add(paint)
    }
    for (const [world,paint] of turnMarkings) paint.visible = version >= 7 && state.world === world
    if (examRoad) examRoad.group.visible = state.world === 'exam-road'
    if (time === 'low-sun' && !lowSun) lowSun = createLowSun(scene)
    if (lowSun) lowSun.sun.visible = time === 'low-sun'
    if (time === 'low-sun' && lowSun) {
      sun.target.position.set(state.x,0,state.z)
      sun.position.copy(sun.target.position).addScaledVector(lowSunDirection,80)
      const eye = driverEye(state)
      lowSun.positionAt(eye.x,eye.z)
    } else if (state.world === 'motorway' || state.world === 'exam-road' || state.world === 'rural-tour' || state.world === 'rural-entry' || state.world === 'overtaking' || state.world === 'city-drive' || state.world === 'kamppi' || state.world === 'kallio' || state.world === 'free-drive' || state.world === 'signposted') {
      // In the driver's view the shadowed box reaches farther down the road than behind the car (B-88).
      const ahead = view === 'driver' ? 18 : 0
      sun.target.position.set(state.x + ahead * Math.sin(state.heading), 0, state.z - ahead * Math.cos(state.heading))
      sun.position.copy(sun.target.position).add(sunOffset)
    } else {
      sun.target.position.set(0, 0, 0)
      sun.position.set(-35, 60, -26)
    }
    if (rural) rural.group.visible = state.world === 'night-road'
    for(const [dual,ground] of roundGrounds) ground.visible=state.world==='roundabout' && dual===!!state.dual
    if (narrowGround) narrowGround.scenery.visible = state.world === 'narrow-street'
    if (school) school.scenery.visible = state.world === 'school'
    if (ambulance) ambulance.group.visible = false
    if (tramway) tramway.group.visible = state.world === 'street' && !!state.tram
    if (cycleway) cycleway.group.visible = state.world === 'cycle-turn'
    person.visible = state.world === 'crossing' || (state.world === 'free-drive' || state.world === 'kallio') && !!state.walker
    let crossingGround: T.Group | undefined
    for (const ground of crossingWorlds.values()) ground.visible = false
    for (const model of trafficModels) model.visible = false
    for (const sign of signs.values()) sign.visible = false
    const arrow = state.world === 'left-turn' && state.signalOffsetSeconds !== undefined
    const lights = arrow ? protectedTurnLights(state.tick, state.signalOffsetSeconds!) :
      state.world === 'street' && lightsAt(state.junction, state.tick)
    const head = arrow ? 'arrow' : 'circle'
    for (const [kind, model] of signals) model.group.visible = !!lights && kind === head
    if (lights) {
      let model = signals.get(head)
      if (!model) {
        model = signalJunction(junctionNetwork.player.street.width / 2, lineZ, arrow)
        scene.add(model.group)
        signals.set(head, model)
      }
      model.update(lights)
    }
    if (state.world === 'exam-road') {
      if (!examRoad) {
        examRoad = examScenery(() => crossingFurniture(examCrosswalk), () => batchWorld(courseMarkings('bays')))
        scene.add(examRoad.group)
      }
      examRoad.update(state.distance)
      for (const model of pupils) model.person.visible = false
      for (const model of walkers) model.person.visible = false
      const gate = roadPose(route.schoolGate)
      childrenAt(state.schoolTicks, examVariants[state.variant].traffic.children).forEach(({x, z, stride}, i) => {
        const position = bodyPoint(gate, x, z)
        placePedestrian(examRoad!.group,pupils, i, position.x, position.z, Math.PI / 2 - gate.heading, stride)
      })
      let visibleWalkers = 0
      for (const walker of state.walkers) {
        if (Math.abs(walker.at - state.distance) >= 150) continue
        const point = roadPose(walker.at, walker.x)
        placePedestrian(examRoad.group,walkers, visibleWalkers++, point.x, point.z, Math.PI / 2 - point.heading, Math.sin((walker.startX - walker.x) * 5.8))
      }
      visibleOncoming(state).forEach((point, i) => showCar(i, point.x, point.z, Math.PI - point.heading))
    } else if (state.world === 'night-road') {
      if (!rural) {
        rural = ruralGround()
        scene.add(rural.group)
      }
      const {oncoming,walker} = state.meetingTraffic ?? nightRoad.traffic
      rural.walker.person.visible = rural.oncomingLights.visible = !state.animal
      if (state.animal) {
        const {species} = state.animal
        let model = rural.wildlife.get(species)
        if (!model) {
          model = wildlifeModel(species)
          rural.wildlife.set(species,model)
          rural.group.add(model.group)
        }
        model.update(state.animal,state.tick)
      } else showCar(0,oncoming.x,state.oncomingZ,Math.PI)
      for (const [species,model] of rural.wildlife) model.group.visible = species === state.animal?.species
      rural.oncomingLights.position.set(oncoming.x,0,state.oncomingZ)
      rural.walker.person.position.set(walker.x,0,state.walkerZ)
      const stride = Math.sin((state.walkerZ - walker.z)*5.8)
      for (const {hip,shoulder,side} of rural.walker.limbs) {
        hip.rotation.x = side*stride*0.38
        shoulder.rotation.x = -side*stride*0.34
      }
    } else if (state.world === 'street') {
      for (const [i, actor] of state.traffic.entries()) {
        if (actor.ambulance) {
          showAmbulance(actor.x,actor.z,-actor.direction*Math.PI/2,state.tick)
        } else showCar(actor.slot ?? i, actor.x, actor.z, -actor.direction * Math.PI / 2)
      }
      if (state.tram) {
        if (!tramway) { tramway = tramScene(); scene.add(tramway.group) }
        const {x, arrivedAt, dwellTicks} = state.tram
        tramway.position(x, arrivedAt !== null && state.tick < arrivedAt + dwellTicks)
      }
      if (state.turner) showCar(state.traffic.length, state.turner.x, state.turner.z, -state.turner.heading)
      const { control, obstructed } = junctions[state.junction]
      if (control === 'B5' || control === 'B6') {
        let sign = signs.get(state.junction)
        if (!sign) {
          const width = junctionNetwork.player.street.width/2
          sign = junctionSign(control, obstructed, width + 0.55, width, lineZ, !!winter)
          sign.position.x = junctionNetwork.player.to.x
          signs.set(state.junction, sign)
          scene.add(sign)
        }
        sign.visible = true
      }
    } else if (state.world === 'school') {
      if (!school) {
        school = schoolGround()
        scene.add(school.scenery)
      }
      const ground = school
      const positions = childrenAt(state.walkingTicks, state.children)
      ground.children.forEach(({ person }, i) => { person.visible = i < positions.length })
      positions.forEach(({ x, z, stride }, i) => {
        const { person, limbs } = ground.childAt(i)
        person.position.set(x, 0.12, z)
        for (const { hip, shoulder, side } of limbs) {
          hip.rotation.x = side * stride * 0.38
          shoulder.rotation.x = -side * stride * 0.34
        }
      })
    } else if (state.world === 'narrow-street') {
      if (!narrowGround) {
        narrowGround = narrowStreetGround()
        scene.add(narrowGround.scenery)
      }
      narrowGround.showSigns(state.scenarioId)
      showCar(0, state.oncomingX, state.oncomingZ, Math.PI)
    } else if (state.world === 'roundabout') {
      const dual=!!state.dual
      if (!roundGrounds.has(dual)) {
        const ground=roundaboutGround(dual)
        roundGrounds.set(dual,ground)
        scene.add(ground)
      }
      const actor = circulatingPose(state.trafficDistance,state.scenarioId)
      showCar(0,actor.x,actor.z,-actor.heading)
    } else if (state.world === 'left-turn') {
      state.traffic.forEach((actor, i) => showCar(i, leftTurn.map.laneX, actor.z, Math.PI))
    } else if (state.world === 'cycle-turn') {
      if (!cycleway) {
        cycleway = createCycleway()
        scene.add(cycleway.group)
      }
      cycleway.position(state.cyclistZ, state.riderKind)
    } else if (state.world === 'crossing') {
      const variant = crossings.scenarios[state.crossing]
      const layoutKey = (variant.stoppedVan ? 'screened-' : 'open-') + (state.season ?? state.surface ?? 'dry')
      let ground = crossingWorlds.get(layoutKey)
      if (!ground) {
        const layout = variant.stoppedVan ? crossingRoad.screened : crossingRoad.open
        ground = makeWorld(layout, variant.stoppedVan ? crossingRoad.adjacentLane.width : 0, state.surface, undefined, state.season)
        ground.add(crossingFurniture(layout, layout.van, state.surface === 'snow'))
        crossingWorlds.set(layoutKey, ground)
        scene.add(ground)
      }
      crossingGround = ground
      ground.visible = true
      person.rotation.y = Math.PI / 2
      const child = state.runStartedAt !== undefined
      person.scale.setScalar(child ? 0.76 : 1)
      person.position.set(state.walkerX, 0, crossingRoad.centerZ)
      const stride = child && state.walkerX === crossingRoad.endX ? 0
        : Math.sin((crossingRoad.startX(variant, state.authored?.pavementOffset) - state.walkerX) * 5.8) * (child ? 1.5 : 1)
      walkStride(stride)
    } else if (state.world === 'rural-tour') {
      const road=ruralRoad(state)
      if(tourGround?.road!==road) {
        tourGround?.dispose()
        tourGround=ruralTourGround(road,!!state.thaw)
        scene.add(tourGround.group)
      }
      tourGround.update(state.distance)
      ruralTraffic(state,530).forEach((a,i)=>showCar(i,a.x,a.z,-a.heading))
    } else if (state.world === 'free-drive') {
      if (!freeGround) {
        freeGround = freeDrivingGround()
        scene.add(freeGround)
      }
      if (state.cyclist) {
        if (!freeCycle) {
          freeCycle=freeCycleway()
          freeGround.add(freeCycle.group)
        }
        freeCycle.unsigned.visible=!!state.cyclist.entry
        freeCycle.signed.visible=!state.cyclist.entry
        freeCycle.rider.bike.position.set(state.cyclist.x,state.cyclist.entry ? 0 : freeCycleCrossing.height,freeCycleCrossing.z)
        for (const {leg,side} of freeCycle.rider.legs) leg.rotation.x=side*Math.sin(state.cyclist.x*2.5)*0.36
      }
      if (freeCycle) freeCycle.group.visible=!!state.cyclist
      if (state.walker) {
        if (!freeCrosswalk) {
          freeCrosswalk=crossingFurniture(freeCrossingPaint)
          freeGround.add(freeCrosswalk)
        }
        person.scale.setScalar(1)
        person.rotation.y=Math.PI/2
        person.position.set(state.walker.x,0,freeCrossing.z)
        walkStride(state.walker.blocked || state.walker.x===freeCrossing.endX ? 0 : Math.sin((freeCrossing.startX-state.walker.x)*5.8))
      }
      if (freeCrosswalk) freeCrosswalk.visible=!!state.walker
      if (state.speedLimit!==undefined && !freeSpeedSigns) {
        freeSpeedSigns=new T.Group()
        drawSpeedSigns(freeSpeedSigns,freeLimitSigns)
        freeGround.add(freeSpeedSigns)
      }
      if (freeSpeedSigns) freeSpeedSigns.visible=state.speedLimit!==undefined
      if (state.stop && !freeStopSigns) {
        freeStopSigns=new T.Group()
        for (const [lane,control] of freeStops) {
          const sign=junctionSign('B6',false,control.signX,lane.width,control.setback)
          sign.position.set(lane.to.x,0,lane.to.z)
          sign.rotation.y=-Math.atan2(lane.dx,-lane.dz)
          freeStopSigns.add(sign)
        }
        freeGround.add(freeStopSigns)
      }
      if (freeStopSigns) freeStopSigns.visible=!!state.stop
      if (state.neighbour) showCar(0,state.neighbour.x,state.neighbour.z,-state.neighbour.heading)
      for (const model of districtModels.values()) model.visible=false
      for (const actor of state.districtTraffic?.cars ?? []) {
        const district=actor.district!
        let model=districtModels.get(district)
        if (!model) {
          model=district==='market' ? car(0xa95d4c,'estate') : car(0x698068,'suv')
          freeGround.add(model)
          districtModels.set(district,model)
        }
        model.visible=true
        model.position.set(actor.x,0,actor.z)
        model.rotation.y=-actor.heading
        model.brakes.visible=actor.braking
        model.left.visible=actor.signalling && Math.floor(state.tick/20)%2===0
      }
    } else if (state.world==='city-drive') {
      if (cityDrive?.id!==state.scenarioId) cityDrive=openCityDrive(state.scenarioId)
      const {scenery,traffic,district}=cityDrive,route=cityRoute(state.scenarioId)
      scenery.update(state.tick)
      traffic.update(state.traffic,state.tick,low)
      canvas.dataset.districtTiles=String(district?.update(state.x,state.z,low).shown ?? 0)
      for (const [i,{crossing,walker}] of state.walkers.entries()) {
        const p=cityWalkerPoint(route,crossing,walker.x),end=crossingOf(route,crossing).half+0.8
        const stride=!walker.started || walker.blocked || walker.x===-end ? 0 : Math.sin((end-walker.x)*5.8)
        placePedestrian(scenery.group,cityWalkers,i,p.x,p.z,walkerSide(route,crossing)*Math.PI/2-p.heading,stride)
      }
    } else if (state.world==='kamppi') {
      if (!kamppi) { kamppi=stationGround(); scene.add(kamppi.group) }
      kamppi.update(state.tick,state.pedestrians)
      if (!kamppiDistrictLoading) {
        kamppiDistrictLoading=true
        void Promise.all([import('../../data/osm/kamppi-v1.json'),import('../../data/osm/kamppi-landscape-v1.json'),import('../../data/osm/kamppi-details-v1.json'),import('../../data/osm/kamppi-parts-v1.json'),import('./city-district'),import('../content/city-tiles')])
          .then(([data,landscape,details,parts,{createCityDistrict},{clearCorridor,withDetails,withParts}])=>{
          // The drive models its own corridor streets and nearby buildings; the district adds the rest.
          const roads=new Set([29690379,4247504,33971193,27265277,28684237])
          const buildings=new Set(stationMap.buildings.map(b=>b.id))
          const map=data.default as unknown as import('./city-district').DistrictMap
          // Trees and lawns come from the landscape extract, footpaths, benches and roofs from the details
          // extract, all kept off the drive's own streets; low graphics leaves the trees and benches out.
          const corridor=map.roads.filter(r=>roads.has(r.id)).map(r=>r.nodes.map(id=>map.nodes[id]))
          // Building parts replace the outlines they cover; parts of the drive's own buildings stay out with them.
          const detailed=withParts(withDetails({...map,...landscape.default as Partial<typeof map>},details.default),parts.default)
          const green=clearCorridor(detailed as typeof map,corridor,9)
          const district=createCityDistrict(green,{radius:320,exclude:{roads,buildings},streetY:-0.07})
          // The first stop line's neighbourhood includes the tile that
          // enters view 11 m after departure. Build it with the district.
          const first=stationPoint(stationLights[0].at)
          district.update(first.x,first.z,lowQuality())
          kamppi!.group.add(district.group)
          kamppiDistrict=district
        }).catch(()=>{ /* The drive works without the surrounding district. */ })
      }
      const tiles=kamppiDistrict?.update(state.x,state.z,low)
      canvas.dataset.districtTiles=String(tiles?.shown ?? 0)
      for (const {person} of stationWalkers) person.visible=false
      for (const [i,{site,walker}] of (state.pedestrians ?? []).entries()) {
        const p=stationWalkerPoint(site,walker.x)
        const stride=walker.blocked || walker.x===site.endX ? 0 : Math.sin((site.startX-walker.x)*5.8)
        placePedestrian(kamppi.group,stationWalkers,i,p.x,p.z,(site.fromLeft ? -1 : 1)*Math.PI/2-p.heading,stride)
      }
      for (const model of queueModels) model.visible=false
      state.traffic?.forEach((actor,i)=>{
        if (!queueModels[i]) {
          const model=car(i===0 ? 0x8e4940 : 0x397491,trafficBody(i+1))
          kamppi!.group.add(model)
          queueModels.push(model)
        }
        const model=queueModels[i]
        model.visible=true
        model.position.set(actor.x,0,actor.z)
        model.rotation.y=-actor.heading
        model.brakes.visible=actor.braking
        model.right.visible=actor.signalling && Math.floor(state.tick/20)%2===0
      })
    } else if (state.world === 'kallio') {
      if (state.oncoming) showCar(0,state.oncoming.x,state.oncoming.z,-state.oncoming.heading)
      if (state.walker) {
        const {x,z}=kallioWalkerPoint(state.walker.x)
        person.scale.setScalar(1)
        person.rotation.y=Math.PI/2-crossingHeading
        person.position.set(x,0,z)
        walkStride(state.walker.blocked || state.walker.x===kallioWalker.endX ? 0 : Math.sin((kallioWalker.startX-state.walker.x)*5.8))
      }
      if (state.route) {
        if (!kallioNetwork) { kallioNetwork=kallioGround(true); scene.add(kallioNetwork) }
        if (state.reserveTransitSpace && !kallioTransit) { kallioTransit=kallioTransitScenery(); kallioNetwork.add(kallioTransit) }
        if (kallioTransit) kallioTransit.visible=!!state.reserveTransitSpace
        if (state.enforceTurnBans && !kallioRestrictions) { kallioRestrictions=kallioRestrictionSigns(); kallioNetwork.add(kallioRestrictions) }
        if (kallioRestrictions) kallioRestrictions.visible=!!state.enforceTurnBans
        if (state.cyclist) {
          if (!kallioRider) { kallioRider=bicycle(); kallioNetwork.add(kallioRider.bike) }
          const {x,z,heading}=kallioRiderPose(state.cyclist.at)
          kallioRider.bike.position.set(x,0,z)
          kallioRider.bike.rotation.y=-heading
          for (const {leg,side} of kallioRider.legs) leg.rotation.x=side*0.52*Math.sin(state.cyclist.at*2.7)
        }
        if (kallioRider) kallioRider.bike.visible=!!state.cyclist
        const actors=state.pedestrians ?? []
        for (const [i,{site,walker}] of actors.entries()) {
          const p=kallioWalkerPoint(walker.x,site)
          const stride=walker.blocked || walker.x===kallioWalker.endX ? 0 : Math.sin((kallioWalker.startX-walker.x)*5.8)
          placePedestrian(kallioNetwork,routeWalkers,i,p.x,p.z,Math.PI/2-site.heading,stride)
        }
        for (let i=actors.length;i<routeWalkers.length;i++) routeWalkers[i].person.visible=false
        const route=recordedKallioRoute(state)
        if (route!==paintedRoute) {
          if (routePaint) {
            kallioNetwork.remove(routePaint)
            routePaint.traverse(o=>{if(o instanceof T.Mesh) o.geometry.dispose()})
          }
          routePaint=plannedMarkings(route,state.legacyBay); kallioNetwork.add(routePaint); paintedRoute=route
        }
      } else if (!kallioScene) { kallioScene=kallioGround(); scene.add(kallioScene) }
    } else if (state.world === 'signposted') {
      const road=signedRoadFor(state)
      if (!signedGrounds.has(road)) {
        const ground=signpostedGround(state)
        signedGrounds.set(road,ground)
        scene.add(ground)
      }
    } else if (state.world === 'overtaking') {
      if (!overtakingScenes.has(state.scenarioId)) {
        const ground = overtakingGround(state.scenarioId)
        scene.add(ground)
        overtakingScenes.set(state.scenarioId,ground)
      }
      showCar(0,overtaking.spawn.x,state.lead.z,0)
      state.oncoming.forEach((car,i)=>showCar(i+1,-overtaking.spawn.x,car.z,Math.PI))
    } else if (state.world === 'motorway') {
      if (!motorwayScene) {motorwayScene=motorwayGround();scene.add(motorwayScene.ground)}
      const boardLimit = motorwayBoardLimit(state)
      motorwayScene.winterGround.visible = state.scenarioId === winterMotorway.id
      motorwayScene.summerGround.visible = !motorwayScene.winterGround.visible
      motorwayScene.board.visible = boardLimit !== null
      for (const {limit,face} of motorwayScene.faces) face.visible = limit === boardLimit
      for (const [limit,sign] of motorwayScene.mainSigns) sign.visible = limit === state.mainLimit
      state.traffic.forEach((car,i)=>showCar(i,car.x,car.z,car.direction===1 ? Math.PI : 0))
    } else if (state.world === 'rural-entry') {
      if (!ruralJunction) {
        ruralJunction = ruralJunctionGround()
        scene.add(ruralJunction)
      }
      state.traffic.forEach((car,i) => showCar(i,car.x,car.z,-car.direction*Math.PI/2))
    } else if (state.world === 'parking') {
      const road = parkingRoads.get(state.scenarioId)!
      if (!parkingScenes.has(state.scenarioId)) {
        const ground = new T.Group()
        box(ground,0x93a67c,0,-0.34,0,320,0.5,320)
        drawRoad(ground,road)
        for (const z of [-35,-15,6,26,47]) {
          if (road.junction && Math.abs(z-road.junction.z) < road.junction.width/2+6) continue
          house(ground,-14,z,0xd4ae8a,Math.PI/2)
          tree(ground,-8,z+4,0.95,false)
        }
        // Keep shopfronts and their columns beyond the widest parking apron.
        const shopX = road.outerEdge+7
        // A row of shop buildings along Kauppakatu: varied heights, awnings and upper-floor windows.
        const blocks = [
          {z:-52,length:24,height:7.6,wall:0xc9b8a0,awning:0x4f7a5a},
          {z:-26,length:25,height:6.2,wall:0xb8836a,awning:0x8a4b3d},
          {z:0,length:25,height:4.8,wall:0xd8be99,awning:0xac684d},
          {z:26,length:25,height:9.2,wall:0xa9b3ae,awning:0x3f5d7a},
          {z:52,length:24,height:6.8,wall:0xd6c7a1,awning:0x7a6a3c},
        ]
        for (const {z:blockZ,length,height,wall,awning} of blocks) {
          box(ground,wall,shopX,height/2,blockZ,8,height,length)
          box(ground,0x4c5f60,shopX,height+0.1,blockZ,8.4,0.25,length+0.5)
          for (let z = blockZ-length/2+3; z < blockZ+length/2-1; z += 4.5) {
            box(ground,0x557886,shopX-4.03,1.8,z,0.1,2.7,3.8)
            box(ground,awning,shopX-4.35,3.4,z,0.8,0.17,4.2)
            for (let y = 5.2; y < height-0.6; y += 2.6) box(ground,0x6d8792,shopX-4.03,y,z,0.1,1.3,1.6)
          }
        }
        // Street lamps just in front of the shops, clear of the parking aprons.
        for (const z of [-58,-38,-18,18,38,58]) {
          box(ground,0x3d4448,shopX-5,2.2,z,0.12,4.4,0.12)
          box(ground,0xf0e3b0,shopX-5.3,4.4,z,0.7,0.12,0.3)
        }
        if (road.signedCurb) {
          const {noStoppingZ,noParkingZ,parkingPlaceZ} = road.signedCurb
          for (const [code,z] of [['C37',noStoppingZ],['C38',noParkingZ],['E2',parkingPlaceZ]] as const) {
            const sign = postedSign(signFace(code,0.8))
            if (code === 'E2' && state.disc) {
              const plate = signFace('H19.2',0.8,0.334)
              plate.position.set(0,1.96,0.055)
              sign.add(plate)
            }
            sign.position.set(road.outerEdge+0.55,0,z)
            ground.add(sign)
          }
        } else if (road.junction) {
          const guide = new T.Group()
          guide.name = 'junction-clearance'
          for (const direction of [-1,1]) {
            const edge = road.junction.z + direction*road.junction.width/2
            box(guide,0xffba44,0,0.055,edge,2*road.outerEdge,0.016,0.14)
            for (let x = -road.outerEdge+0.35; x < road.outerEdge; x += 1) {
              box(guide,0x71ece1,x,0.055,edge+direction*road.junction.clearance,0.6,0.016,0.14)
            }
          }
          ground.add(guide)
        } else if (road.crosswalk) {
          for (const {x,z,direction} of road.crosswalk.signs) {
            const sign = postedSign(signFace('E1',0.72))
            sign.position.set(x,0,z)
            if (direction < 0) sign.rotation.y = Math.PI
            ground.add(sign)
          }
        } else {
          const {target} = road
          box(ground,0x537d8d,target.x,0.008,target.z,target.width,0.012,target.length).rotation.y = -target.heading
          const sign = postedSign(signFace('E2',0.8))
          sign.position.set(road.outerEdge+0.55,0,-5.5)
          ground.add(sign)
        }
        parkingScenes.set(state.scenarioId,ground)
        scene.add(ground)
      }
      if (road.junction) parkingScenes.get(state.scenarioId)!.getObjectByName('junction-clearance')!.visible = replay
      road.parked.forEach((car,i) => showCar(i,car.x,car.z,-car.heading))
    } else if(state.world==='shared-street') {
      let world=sharedScenes.get(state.sign)
      if(!world){
        world=sharedStreetScenery(state.sign)
        sharedScenes.set(state.sign,world)
        scene.add(world.ground)
      }
      world.update(state)
    } else if (state.world === 'roadworks') {
      if (!worksWorld) {
        worksWorld = roadworksScenery()
        scene.add(worksWorld.ground)
      }
      worksWorld.update(state.released,state.tick)
      showCar(0,-roadworks.map.halfWidth/2,state.oncomingZ,Math.PI)
    } else if (state.world === 'railway') {
      if (!railwayWorld) {
        railwayWorld = railwayScenery()
        scene.add(railwayWorld.ground)
      }
      railwayWorld.train.visible = !!state.train
      if (state.train) {
        railwayWorld.train.position.x = state.train.x
        railwayWorld.train.rotation.y = state.train.direction > 0 ? 0 : Math.PI
      }
    } else if (state.world === 'bus-stop') {
      if (!busStopWorld) {
        busStopWorld = busStopScene()
        scene.add(busStopWorld.ground)
      }
      const {bus} = busStopWorld
      bus.group.position.set(state.busX,0,state.busZ)
      bus.group.rotation.y = -state.busHeading
      const flashing = state.tick % 40 < 20
      bus.indicators[0].visible = flashing && (state.phase === 'indicating' || state.phase === 'leaving')
      bus.indicators[1].visible = flashing && state.phase === 'arriving'
    } else if (state.world === 'lane-change') {
      const signed = !!state.busLane
      const layout = stationLayout(state)
      if (!stationStreets.has(layout)) {
        const {startZ,endZ} = busLaneSection, {laneWidth} = laneChange.map
        const markings = signed ? laneChangeRoad.markings.filter(m => m.x <= 0 || m.z > startZ || m.z < endZ)
          .map(m => m.x === 0 && m.z < startZ && m.z > endZ ? {...m,width:0.25} : m) : laneChangeRoad.markings
        const stationStreet = makeWorld(state.zipper ? laneChangeRoad.zipper : {...laneChangeRoad,markings})
        const oneWay = postedSign(signFace('E14.1',0.6,1.2))
        oneWay.position.set(laneWidth+0.65,0,laneChange.spawn.z-20)
        stationStreet.add(oneWay)
        if (state.zipper) {
          const sign = postedSign(signFace('E30',0.8,1.2))
          sign.position.set(laneWidth+0.65,0,zipperTaper.signZ)
          stationStreet.add(sign)
        }
        if (signed) {
          for (const [id,z] of [['E9.1',startZ],['E10.1',endZ]] as const) {
            const poleX = laneWidth+0.5, signX = laneWidth/2
            box(stationStreet,0x849294,poleX,2.85,z,0.14,5.7,0.14)
            box(stationStreet,0x849294,(poleX+signX)/2,5.6,z,poleX-signX,0.14,0.14)
            const sign = signFace(id,1.1)
            sign.position.set(signX,5.55,z+0.10)
            stationStreet.add(sign)
          }
          for (let z=startZ-4; z>endZ+3; z-=24)
            roadLabel(stationStreet,'BUS',laneWidth/2,0.035,z,2.3,4,null).rotation.x = -Math.PI/2
        }
        const finishZ = laneChangeFinish(state)
        for (const side of [-1,1]) box(stationStreet,0x378465,side*(state.zipper && side > 0 ? 0.45 : laneWidth+0.45),0.7,finishZ,0.2,1.4,0.2)
        drawSpeedSigns(stationStreet,[{x:laneChange.map.laneWidth+0.6,z:state.zipper ? laneChange.spawn.z+6 : laneChange.spawn.z-12,limit:laneChange.map.limit}])
        stationStreets.set(layout,stationStreet)
        scene.add(stationStreet)
      }
      showCar(0,state.trafficX,state.trafficZ,0)
      if (state.rearAmbulance) showAmbulance(state.rearAmbulance.x,state.rearAmbulance.z,0,state.tick)
      if (state.zipper) showCar(1,state.trafficX,state.zipper.followerZ,0)
    } else if (state.world === 'departure') {
      if (!curbStreet) {
        curbStreet = makeWorld(departureRoad)
        scene.add(curbStreet)
      }
      other.rotation.y = 0
      other.visible = true
      other.position.set(state.trafficX, 0, state.trafficZ)
    }
    const reversingCorner = state.world === 'course' && state.variant === 'reverseCorner'
    const threePoint = state.world === 'course' && state.drill === 'threePoint'
    const layout = threePoint ? 'threePoint' : reversingCorner ? 'reverseCorner' : state.world === 'course' ? state.surface ?? (state.drill === 'steering' || state.drill === 'shifting' ? state.drill : 'bays') : null
    const avoidance = state.world === 'course' && state.drill === 'avoidance'
    const track = threePoint ? threePointTrack : reversingCorner ? reverseTrack : practiceTrack(state.world === 'course' ? state.braking?.entryKmh : undefined, avoidance, layout === 'shifting')
    const cornering = state.world === 'course' && state.drill === 'corner'
    const rutted = state.world === 'course' && !!state.cornerRun?.ruts
    const grade = state.world === 'course' ? state.manual?.hill?.grade ?? 0 : 0
    const layoutKey = layout + '-' + track.length + '-' + grade + (rutted ? '-ruts' : cornering ? '-corner' : avoidance ? '-avoidance' : '')
    if (layout && !practiceLayouts.has(layoutKey)) {
      const ground = cornering && isBrakingSurface(layout) ? cornerGround(layout, rutted) : practiceGround(layout, track, grade)
      practiceLayouts.set(layoutKey, ground)
      scene.add(ground)
    }
    for (const [key, ground] of practiceLayouts) ground.visible = key === layoutKey
    if (curbStreet) curbStreet.visible = state.world === 'departure'
    for (const [id,ground] of parkingScenes) ground.visible = state.world === 'parking' && state.scenarioId === id
    for (const [id,ground] of overtakingScenes) ground.visible = state.world === 'overtaking' && state.scenarioId === id
    if(tourGround) tourGround.group.visible=state.world==='rural-tour'
    if (freeGround) freeGround.visible = state.world === 'free-drive'
    if (kamppi) {
      kamppi.group.visible=state.world==='kamppi'
    }
    if (cityDrive) cityDrive.scenery.group.visible=state.world==='city-drive'
    if (state.world!=='kamppi' && state.world!=='city-drive' && canvas.dataset.districtTiles!==undefined) delete canvas.dataset.districtTiles
    if (kallioScene) kallioScene.visible = state.world === 'kallio' && !state.route
    if (kallioNetwork) kallioNetwork.visible = state.world === 'kallio' && !!state.route
    for (const [road,ground] of signedGrounds) ground.visible=state.world==='signposted' && signedRoadFor(state)===road
    if (motorwayScene) motorwayScene.ground.visible = state.world === 'motorway'
    if (ruralJunction) ruralJunction.visible = state.world === 'rural-entry'
    for(const [sign,world] of sharedScenes) world.ground.visible=state.world==='shared-street' && state.sign===sign
    if (worksWorld) worksWorld.ground.visible = state.world === 'roadworks'
    if (railwayWorld) railwayWorld.ground.visible = state.world === 'railway'
    if (busStopWorld) busStopWorld.ground.visible = state.world === 'bus-stop'
    for (const [layout,ground] of stationStreets) ground.visible = state.world === 'lane-change' && stationLayout(state) === layout
    updateLearnerLights(player,state)
    const currentExit=exitFrame(state)
    if(currentExit){
      if(!exitModels){exitModels=parkedExitModels();scene.add(exitModels.group)}
      exitModels.group.position.set(state.x,0,state.z)
      exitModels.group.rotation.y=-state.heading
      exitModels.update(currentExit.z,currentExit.exit.openedAt!==null,currentExit.exit.leftAt!==null)
    }
    if(exitModels) exitModels.group.visible=!!currentExit
    const tableHeight=state.world==='free-drive' && state.cyclist && !state.cyclist.entry && Math.abs(state.x)<=freeCycleCrossing.halfRoad ? cycleTableHeight(state.z) : 0
    player.position.set(state.x,tableHeight-grade*state.z,state.z)
    player.rotation.x = Math.atan(grade)
    player.rotation.y = -state.heading
    player.visible = view !== 'driver'
    camera.up.set(0, 1, 0)
    if (view === 'driver') {
      camera.fov = comfort.fov
      const eye = driverEye(state)
      const seat = state.world === 'course' ? state.cabin.seat : null
      const eyeHeight = seat === 'seat-low' ? 1.23 : seat === 'seat-high' ? 1.53 : 1.38
      camera.position.set(eye.x, eyeHeight + tableHeight - grade * eye.z, eye.z)
      const turn = headPose ? headPose.yaw / 180 : {
        forward: 0, up: 0, down: 0, left: -0.42, right: 0.42, 'shoulder-left': -0.77, 'shoulder-right': 0.77,
        'mirror-left': 0, 'mirror-center': 0, 'mirror-right': 0,
      }[state.gaze]
      const now = performance.now()
      headTurn = easeTurn(headTurn, turn, now - headTurnAt, still || !!headPose || comfort.reducedMotion)
      headTurnAt = now
      const yaw = state.heading + Math.PI * headTurn
      const pitch = comfort.reducedMotion ? 0 : bodyPitch
      const rise = (headPose ? Math.tan(headPose.pitch * Math.PI / 180 - Math.atan(0.07)) : -0.07) + pitch
      camera.lookAt(camera.position.x + Math.sin(yaw), camera.position.y + rise + grade * Math.cos(yaw), camera.position.z - Math.cos(yaw))
      // The car's own frame moves with the body, not with the driver's head.
      cabin.visible = true
      cabin.position.copy(camera.position)
      cabin.rotation.set(Math.atan(grade) + pitch, -state.heading, 0, 'YXZ')
    } else if (view === 'above') {
      camera.fov = 51
      camera.up.set(0, 0, -1)
      // Leave room for the first brake marker behind the car at the school sign.
      const centerZ = state.world === 'school' ? state.z - (replay ? 4 : 7) : state.world === 'narrow-street' ? 1 : state.world === 'crossing' ? 24 : state.world === 'departure' ? 30 : 4
      const focus = aboveFocus[state.world]
      const framing=replay && state.world==='course' ? courseBayFraming(state,canvasSize.width,canvasSize.height,camera.fov) :
        replay && state.world==='parking' ? parkingBayFraming(state,canvasSize.width,canvasSize.height,camera.fov) :
        replay && state.world==='roundabout' ? roundaboutFraming(state,canvasSize.width,canvasSize.height,camera.fov) :
        replay && state.world==='cycle-turn' ? cycleTurnFraming(state,canvasSize.width,canvasSize.height,camera.fov) :
        replay && state.world==='left-turn' ? leftTurnFraming(state,canvasSize.width,canvasSize.height,camera.fov) :
        replay && state.world==='narrow-street' ? narrowStreetFraming(state,canvasSize.width,canvasSize.height,camera.fov) :
        replay && state.world==='kamppi' ? stationFraming(state,camera.aspect,camera.fov) :
        replay && state.world==='kallio' ? kallioFraming(state,camera.aspect,camera.fov) :
        replay && state.world==='crossing' ? {
          x:state.x,z:(state.z+crossingRoad.centerZ)/2,
          height:Math.max(25,Math.abs(state.z-crossingRoad.centerZ)+16,24/camera.aspect)/(2*Math.tan(camera.fov*Math.PI/360)),
        } : undefined
      const point = framing ?? (typeof focus === 'function' ? focus(state) : focus === 'car' || onPriorityRoute || track.length > course.length ? state : { x: 3, z: centerZ })
      // Keep both cars legible throughout a pass without a sudden zoom at minimum clearance.
      // Fit the full night sighting range with room behind the learner's car.
      // Keep the framing stable when switching beams or scrubbing the replay.
      const nightReplay=replay && state.world==='night-road'
      const cycleReplay=replay && state.world==='free-drive' && cyclePractice(state.scenarioId)
      const height=nightReplay ? Math.max((nightRoad.triggers.highSight+20)/(2*Math.tan(camera.fov*Math.PI/360)),30/camera.aspect) :
        cycleReplay ? Math.max(50,48/camera.aspect) :
        replay && state.world==='rural-tour' && state.thaw ? Math.max(27,22/camera.aspect) :
        currentExit ? Math.max(14,17/camera.aspect) :
        framing ? framing.height :
        reversingCorner ? Math.max(29,29/camera.aspect) :
        threePoint ? Math.max(28,16/camera.aspect) :
        state.world==='parking' ? Math.max(23,28/camera.aspect) :
        Math.max(state.world==='narrow-street' ? 80 : 70,76/camera.aspect)
      const z=threePoint ? 5 : reversingCorner ? -3 : cycleReplay ? freeCycleCrossing.z+3 : nightReplay ? state.z-nightRoad.triggers.highSight/2+3 : point.z
      const x=threePoint ? 0 : reversingCorner ? 3 : cycleReplay ? 1 : point.x
      camera.position.set(x,height,z)
      camera.lookAt(x, 0, z)
    } else {
      camera.fov = 44
      const distance = Math.max(1, 1.45 / camera.aspect)
      const centerZ = state.world === 'shared-street' || state.world === 'roadworks' || state.world === 'railway' || state.world === 'motorway' || state.world === 'lane-change' || state.world === 'bus-stop' || state.world === 'overtaking' || state.world === 'city-drive' || state.world === 'kamppi' || state.world === 'kallio' || state.world === 'free-drive' || state.world === 'signposted' || state.world === 'rural-tour' ? state.z-6 : state.world === 'night-road' ? state.z-20 : state.world === 'crossing' ? 24 : state.world === 'departure' ? 34 : 7
      const centerX = state.world === 'motorway' || state.world === 'city-drive' || state.world === 'kamppi' || state.world === 'kallio' || state.world === 'free-drive' || state.world === 'signposted' || state.world === 'rural-tour' ? state.x : cornering ? -5 : 6
      camera.position.set(centerX + 30 * distance, 34 * distance, centerZ + 37 * distance)
      camera.lookAt(centerX, 0.6, centerZ)
    }
    camera.updateProjectionMatrix()
    lightStreet.sky.sun(sunDirection.subVectors(sun.position, sun.target.position), sun.color)
    lightStreet.sky.update(renderer, low)
    setWetness(time === 'rain' ? 1 : 0)
    setWind(state.tick / 60)
    // Darker tyre tracks in packed snow, and spray behind moving cars in rain on standard graphics (B-87).
    const snowGround = layout === 'snow' && !rutted ? layoutKey : winter ? 'winter' : undefined
    if (snowGround && !tracks) tracks = createTyreTracks(scene)
    const movers: Mover[] = [{ x: state.x, z: state.z, heading: state.heading, speed: 'speed' in state ? state.speed : 0 }]
    if (snowGround || rain) for (const model of trafficModels) if (model.visible)
      movers.push({ x: model.position.x, z: model.position.z, heading: -model.rotation.y, speed: model.userData.speed ?? 0 })
    tracks?.update(snowGround, movers, state.tick, -grade * state.z)
    if (rain && !low && !spray) spray = createSpray(scene)
    spray?.update(rain && !low ? movers : undefined, state.tick, canvasSize.height * ratio)
    renderer.shadowMap.needsUpdate = true
    // "Tarkka" adds bloom and a per-weather grade through an offscreen frame (B-92).
    if (high && !bloom) bloom = createBloom(renderer)
    if (high && bloom) bloom.scene(scene, camera)
    else renderer.render(scene, camera)
    // Main view cost, read by the browser perf gate (B-81) before the mirrors add theirs.
    canvas.dataset.calls = String(renderer.info.render.calls)
    canvas.dataset.triangles = String(renderer.info.render.triangles)
    if (high && bloom) bloom.finish(gradeFor(time))
    sweepGpu()
    if (lowSun?.sun.visible && view === 'driver' && crossingGround) lowSun.drawGlare(renderer,camera,crossingGround,person,still)
    if (shower) shower.glass.visible = false
    if (mistedWindows) mistedWindows.panes.visible = false
    cabin.visible = false
    if (view !== 'above') {
      if ((state.world === 'rural-tour' || state.world === 'exam-road') && other.visible) mirrors.prepare(other)
      if (state.world === 'night-road' && !state.animal && rural) {
        mirrors.prepare(other, 'night')
        mirrors.prepare(rural.scenery, 'night')
        mirrors.prepare(rural.lamps, 'night')
      }
      // The first street sign and crossing enter the mirrors before the oncoming car.
      if (state.world === 'exam-road' && examRoad) mirrors.prepare(examRoad.group)
      if (state.world === 'school' && school) mirrors.prepare(school.scenery)
      // The unbatched bay markings first appear behind the car after launch.
      const practice = layout && practiceLayouts.get(layoutKey)
      if (practice) mirrors.prepare(practice)
    }
    if (view === 'driver') mirrors.draw(state, replay, headPose, grade, language, tableHeight)
    else mirrors.hide()
    // The mirror overlay is the final colour pass. Copying sooner leaves the
    // forward view visible inside the mirror frames on Windows WebKit.
    frameCopy?.present()
    if (view === 'above') return camera
  }
}
